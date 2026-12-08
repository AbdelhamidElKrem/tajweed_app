-- ============================================================================
-- منصة تعليم التجويد وتصحيح التلاوة برواية ورش عن نافع (من طريق الأزرق)
-- Supabase PostgreSQL Schema + RLS + Triggers + Realtime
-- ============================================================================

-- تفعيل امتداد UUID إذا لم يكن مفعلاً
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. إنشاء الجداول الأساسية (مع حل الاعتماد الدائري بين profiles و halqat)
-- ============================================================================

-- 1.1 جدول المستخدمين والأدوار (يُنشأ أولاً بدون FK نحو halqat لتجنب الاعتماد الدائري)
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name text NOT NULL DEFAULT '',
    role text NOT NULL DEFAULT 'student' CHECK (role IN ('admin', 'teacher', 'student')),
    halqa_id uuid, -- سيتم ربطه بجدول halqat عبر ALTER TABLE بعد إنشائه
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.2 جدول الحلقات / الأفواج
CREATE TABLE IF NOT EXISTS public.halqat (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    teacher_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- حل الاعتماد الدائري: إضافة المفتاح الأجنبي من profiles.halqa_id إلى halqat.id
ALTER TABLE public.profiles
    DROP CONSTRAINT IF EXISTS profiles_halqa_id_fkey;

ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_halqa_id_fkey
    FOREIGN KEY (halqa_id) REFERENCES public.halqat(id) ON DELETE SET NULL;

-- 1.3 جدول الدروس التفاعلية (يخزن القوالب الستة بصيغة JSONB مرنة)
CREATE TABLE IF NOT EXISTS public.lessons (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    description text DEFAULT '',
    order_index int NOT NULL DEFAULT 0,
    blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
    is_published boolean NOT NULL DEFAULT false,
    created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 1.4 جدول تقدم الطلاب وحل التمارين
CREATE TABLE IF NOT EXISTS public.student_progress (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
    is_completed boolean NOT NULL DEFAULT false,
    quiz_score int CHECK (quiz_score IS NULL OR (quiz_score >= 0 AND quiz_score <= 100)),
    completed_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (student_id, lesson_id)
);

-- 1.5 جدول تصحيحات التلاوة الحية (مواضع التلوين كلمة-بكلمة في المصحف لكل طالب)
CREATE TABLE IF NOT EXISTS public.student_corrections (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    surah_number int NOT NULL CHECK (surah_number >= 1 AND surah_number <= 114),
    ayah_number int NOT NULL CHECK (ayah_number >= 1),
    word_indices jsonb NOT NULL DEFAULT '[]'::jsonb, -- مصفوفة أرقام الكلمات داخل الآية مثل [2, 3]
    rule_category text NOT NULL, -- غنة، قلقلة، إمالة، نقل حركة، مخرج حرف، وقف
    highlight_color text NOT NULL DEFAULT '#EAB308',
    teacher_note text DEFAULT '',
    is_resolved boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    resolved_at timestamptz
);

-- ============================================================================
-- 2. الفهارس (Indexes) لتحسين سرعة الاستعلامات
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_halqa_id ON public.profiles(halqa_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_halqat_teacher_id ON public.halqat(teacher_id);
CREATE INDEX IF NOT EXISTS idx_lessons_order_index ON public.lessons(order_index);
CREATE INDEX IF NOT EXISTS idx_student_progress_student ON public.student_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_lesson ON public.student_progress(lesson_id);
CREATE INDEX IF NOT EXISTS idx_corrections_student_surah ON public.student_corrections(student_id, surah_number, ayah_number);
CREATE INDEX IF NOT EXISTS idx_corrections_teacher ON public.student_corrections(teacher_id);
CREATE INDEX IF NOT EXISTS idx_corrections_active ON public.student_corrections(student_id, is_resolved);

-- ============================================================================
-- 3. الدوال المساعدة والـ Triggers
-- ============================================================================

-- 3.1 دالة SECURITY DEFINER لجلب دور المستخدم الحالي دون التسبب في تكرار لا نهائي في RLS
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- 3.2 دالة التحقق مما إذا كان المستخدم الحالي أستاذاً أو مسؤولاً
CREATE OR REPLACE FUNCTION public.is_teacher_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('teacher', 'admin')
    );
$$;

-- 3.3 Trigger لإنشاء البروفايل تلقائياً عند تسجيل مستخدم جديد في auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    user_full_name text;
    user_role text;
BEGIN
    user_full_name := COALESCE(
        NEW.raw_user_meta_data->>'full_name',
        split_part(NEW.email, '@', 1),
        'مستخدم جديد'
    );

    -- السماح بتعيين 'student' فقط افتراضياً عند التسجيل الذاتي لأسباب أمنية
    user_role := 'student';

    INSERT INTO public.profiles (id, full_name, role)
    VALUES (NEW.id, user_full_name, user_role)
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 4. تفعيل وسياسات الحماية (Row Level Security - RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.halqat ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_corrections ENABLE ROW LEVEL SECURITY;

-- --- سياسات جدول profiles ---
DROP POLICY IF EXISTS "profiles_select_own_or_staff" ON public.profiles;
CREATE POLICY "profiles_select_own_or_staff"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (
        id = auth.uid()
        OR public.is_teacher_or_admin()
    );

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (
        id = auth.uid()
        OR public.current_user_role() = 'admin'
        OR public.current_user_role() = 'teacher'
    )
    WITH CHECK (
        -- لا يستطيع الطالب ترقية دوره بنفسه
        (id = auth.uid() AND role = public.current_user_role())
        OR public.current_user_role() IN ('admin', 'teacher')
    );

-- --- سياسات جدول halqat ---
DROP POLICY IF EXISTS "halqat_select_authenticated" ON public.halqat;
CREATE POLICY "halqat_select_authenticated"
    ON public.halqat FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "halqat_manage_staff" ON public.halqat;
CREATE POLICY "halqat_manage_staff"
    ON public.halqat FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- --- سياسات جدول lessons ---
DROP POLICY IF EXISTS "lessons_select_published_or_staff" ON public.lessons;
CREATE POLICY "lessons_select_published_or_staff"
    ON public.lessons FOR SELECT
    TO authenticated
    USING (
        is_published = true
        OR public.is_teacher_or_admin()
    );

DROP POLICY IF EXISTS "lessons_manage_staff" ON public.lessons;
CREATE POLICY "lessons_manage_staff"
    ON public.lessons FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- --- سياسات جدول student_progress ---
DROP POLICY IF EXISTS "progress_select_own_or_staff" ON public.student_progress;
CREATE POLICY "progress_select_own_or_staff"
    ON public.student_progress FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    );

DROP POLICY IF EXISTS "progress_insert_own" ON public.student_progress;
CREATE POLICY "progress_insert_own"
    ON public.student_progress FOR INSERT
    TO authenticated
    WITH CHECK (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    );

DROP POLICY IF EXISTS "progress_update_own_or_staff" ON public.student_progress;
CREATE POLICY "progress_update_own_or_staff"
    ON public.student_progress FOR UPDATE
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    )
    WITH CHECK (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    );

-- --- سياسات جدول student_corrections ---
DROP POLICY IF EXISTS "corrections_select_own_or_staff" ON public.student_corrections;
CREATE POLICY "corrections_select_own_or_staff"
    ON public.student_corrections FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    );

DROP POLICY IF EXISTS "corrections_insert_staff" ON public.student_corrections;
CREATE POLICY "corrections_insert_staff"
    ON public.student_corrections FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_teacher_or_admin()
        AND teacher_id = auth.uid()
    );

DROP POLICY IF EXISTS "corrections_update_staff" ON public.student_corrections;
CREATE POLICY "corrections_update_staff"
    ON public.student_corrections FOR UPDATE
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

DROP POLICY IF EXISTS "corrections_delete_staff" ON public.student_corrections;
CREATE POLICY "corrections_delete_staff"
    ON public.student_corrections FOR DELETE
    TO authenticated
    USING (public.is_teacher_or_admin());

-- ============================================================================
-- 5. تفعيل البث اللحظي (Supabase Realtime) على جدول student_corrections
-- ============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = 'student_corrections'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.student_corrections;
    END IF;
END $$;

-- ============================================================================
-- 6. جدول التعليقات المنبثقة فوق الآيات (ayah_notes)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.ayah_notes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    surah_number int NOT NULL CHECK (surah_number >= 1 AND surah_number <= 114),
    ayah_number int NOT NULL CHECK (ayah_number >= 1),
    note_text text NOT NULL,
    is_public_to_students boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ayah_notes_surah_ayah
    ON public.ayah_notes(surah_number, ayah_number);

ALTER TABLE public.ayah_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ayah_notes_select_public_or_staff" ON public.ayah_notes;
CREATE POLICY "ayah_notes_select_public_or_staff"
    ON public.ayah_notes FOR SELECT
    TO authenticated
    USING (
        is_public_to_students = true
        OR public.is_teacher_or_admin()
    );

DROP POLICY IF EXISTS "ayah_notes_manage_staff" ON public.ayah_notes;
CREATE POLICY "ayah_notes_manage_staff"
    ON public.ayah_notes FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (
        public.is_teacher_or_admin()
        AND teacher_id = auth.uid()
    );

-- ============================================================================
-- 7. جدول وسوم قواعد التجويد الديناميكية (tajweed_tags)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tajweed_tags (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
    lesson_id uuid REFERENCES public.lessons(id) ON DELETE SET NULL,
    label text NOT NULL,
    short_label text NOT NULL,
    category_group text DEFAULT 'عام',
    color text NOT NULL DEFAULT '#065F46',
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tajweed_tags_lesson
    ON public.tajweed_tags(lesson_id);

ALTER TABLE public.tajweed_tags ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "tajweed_tags_select_authenticated" ON public.tajweed_tags;
CREATE POLICY "tajweed_tags_select_authenticated"
    ON public.tajweed_tags FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "tajweed_tags_manage_staff" ON public.tajweed_tags;
CREATE POLICY "tajweed_tags_manage_staff"
    ON public.tajweed_tags FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- ============================================================================
-- 8. جدول السبورة البيضاء وسجل الشروحات (whiteboards)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.whiteboards (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    halqa_id uuid REFERENCES public.halqat(id) ON DELETE SET NULL,
    title text NOT NULL DEFAULT 'سبورة شرح جديدة',
    board_data jsonb NOT NULL DEFAULT '{}'::jsonb,
    is_published boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_whiteboards_teacher_updated
    ON public.whiteboards(teacher_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_whiteboards_halqa_published
    ON public.whiteboards(halqa_id, is_published);

ALTER TABLE public.whiteboards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "whiteboards_select_student_or_owner" ON public.whiteboards;
CREATE POLICY "whiteboards_select_student_or_owner"
    ON public.whiteboards FOR SELECT
    TO authenticated
    USING (
        public.current_user_role() = 'admin'
        OR (public.is_teacher_or_admin() AND teacher_id = auth.uid())
        OR (
            is_published = true
            AND (
                halqa_id IS NULL
                OR halqa_id = (
                    SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()
                )
            )
        )
    );

DROP POLICY IF EXISTS "whiteboards_manage_own_staff" ON public.whiteboards;
CREATE POLICY "whiteboards_manage_own_staff"
    ON public.whiteboards FOR ALL
    TO authenticated
    USING (
        public.current_user_role() = 'admin'
        OR (public.is_teacher_or_admin() AND teacher_id = auth.uid())
    )
    WITH CHECK (
        public.current_user_role() = 'admin'
        OR (public.is_teacher_or_admin() AND teacher_id = auth.uid())
    );

-- ============================================================================
-- 9. نظام تتبع الحضور والغياب (تحضير الأستاذ السريع عبر Google Meet)
-- ============================================================================

-- 9.1 جدول حصص الحلقات
CREATE TABLE IF NOT EXISTS public.halqa_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    halqa_id uuid NOT NULL REFERENCES public.halqat(id) ON DELETE CASCADE,
    teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title text NOT NULL DEFAULT 'حصة تلاوة وتجويد',
    session_date date NOT NULL DEFAULT CURRENT_DATE,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_halqa_sessions_halqa_date
    ON public.halqa_sessions(halqa_id, session_date DESC);

-- 9.2 جدول سجل حضور الطلاب في كل حصة
CREATE TABLE IF NOT EXISTS public.session_attendance (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id uuid NOT NULL REFERENCES public.halqa_sessions(id) ON DELETE CASCADE,
    student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status text NOT NULL DEFAULT 'present' CHECK (status IN ('present', 'late', 'excused', 'absent')),
    note text DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (session_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_session_attendance_student
    ON public.session_attendance(student_id);

CREATE INDEX IF NOT EXISTS idx_session_attendance_session
    ON public.session_attendance(session_id);

ALTER TABLE public.halqa_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.session_attendance ENABLE ROW LEVEL SECURITY;

-- سياسات جدول halqa_sessions (بدون أي اعتماد دائري مع session_attendance)
DROP POLICY IF EXISTS "halqa_sessions_select_halqa_or_staff" ON public.halqa_sessions;
CREATE POLICY "halqa_sessions_select_halqa_or_staff"
    ON public.halqa_sessions FOR SELECT
    TO authenticated
    USING (
        public.is_teacher_or_admin()
        OR halqa_id = (
            SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "halqa_sessions_manage_staff" ON public.halqa_sessions;
CREATE POLICY "halqa_sessions_manage_staff"
    ON public.halqa_sessions FOR ALL
    TO authenticated
    USING (
        public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND (
                teacher_id = auth.uid()
                OR EXISTS (
                    SELECT 1 FROM public.halqat h
                    WHERE h.id = halqa_sessions.halqa_id
                      AND (h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
                )
            )
        )
    )
    WITH CHECK (
        public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND (
                teacher_id = auth.uid()
                OR EXISTS (
                    SELECT 1 FROM public.halqat h
                    WHERE h.id = halqa_sessions.halqa_id
                      AND (h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
                )
            )
        )
    );

-- سياسات جدول session_attendance
DROP POLICY IF EXISTS "session_attendance_select_own_or_staff" ON public.session_attendance;
CREATE POLICY "session_attendance_select_own_or_staff"
    ON public.session_attendance FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND EXISTS (
                SELECT 1
                FROM public.halqa_sessions hs
                LEFT JOIN public.halqat h ON h.id = hs.halqa_id
                WHERE hs.id = session_attendance.session_id
                  AND (hs.teacher_id = auth.uid() OR h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
            )
        )
    );

DROP POLICY IF EXISTS "session_attendance_manage_staff" ON public.session_attendance;
CREATE POLICY "session_attendance_manage_staff"
    ON public.session_attendance FOR ALL
    TO authenticated
    USING (
        public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND EXISTS (
                SELECT 1
                FROM public.halqa_sessions hs
                LEFT JOIN public.halqat h ON h.id = hs.halqa_id
                WHERE hs.id = session_attendance.session_id
                  AND (hs.teacher_id = auth.uid() OR h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
            )
        )
    )
    WITH CHECK (
        public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND EXISTS (
                SELECT 1
                FROM public.halqa_sessions hs
                LEFT JOIN public.halqat h ON h.id = hs.halqa_id
                WHERE hs.id = session_attendance.session_id
                  AND (hs.teacher_id = auth.uid() OR h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
            )
        )
    );

-- ============================================================================
-- 10. نظام رسائل الأستاذ، الإنذارات المنبثقة، وإدارة حسابات الطلاب
-- ============================================================================

-- 10.1 إضافة عمود التجميد المؤقت لحسابات الطلاب وحمايته من التعديل الذاتي
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.current_user_is_suspended()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT COALESCE((SELECT is_suspended FROM public.profiles WHERE id = auth.uid()), false);
$$;

DROP POLICY IF EXISTS "profiles_update_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_own_or_admin"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING (
        id = auth.uid()
        OR public.current_user_role() = 'admin'
        OR public.current_user_role() = 'teacher'
    )
    WITH CHECK (
        (
            id = auth.uid()
            AND role = public.current_user_role()
            AND is_suspended = public.current_user_is_suspended()
        )
        OR public.current_user_role() IN ('admin', 'teacher')
    );

-- 10.2 جدول رسائل الأستاذ والإنذارات المنبثقة (student_messages)
CREATE TABLE IF NOT EXISTS public.student_messages (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type text NOT NULL DEFAULT 'motivation' CHECK (type IN ('motivation', 'reminder', 'warning')),
    title text NOT NULL DEFAULT 'رسالة خاصة من أستاذك',
    body text NOT NULL,
    is_auto boolean NOT NULL DEFAULT false,
    is_read boolean NOT NULL DEFAULT false,
    read_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_messages_student_unread
    ON public.student_messages(student_id, is_read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_student_messages_teacher
    ON public.student_messages(teacher_id, created_at DESC);

ALTER TABLE public.student_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_messages_select_own_or_staff" ON public.student_messages;
CREATE POLICY "student_messages_select_own_or_staff"
    ON public.student_messages FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    );

DROP POLICY IF EXISTS "student_messages_insert_staff" ON public.student_messages;
CREATE POLICY "student_messages_insert_staff"
    ON public.student_messages FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_teacher_or_admin()
        AND teacher_id = auth.uid()
    );

DROP POLICY IF EXISTS "student_messages_update_read_or_staff" ON public.student_messages;
CREATE POLICY "student_messages_update_read_or_staff"
    ON public.student_messages FOR UPDATE
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    )
    WITH CHECK (
        public.is_teacher_or_admin()
        OR (student_id = auth.uid() AND is_read = true)
    );

DROP POLICY IF EXISTS "student_messages_delete_staff" ON public.student_messages;
CREATE POLICY "student_messages_delete_staff"
    ON public.student_messages FOR DELETE
    TO authenticated
    USING (public.is_teacher_or_admin());

-- 10.3 دالة آمنة لحذف حساب طالب نهائياً (تحقق أن المستدعي teacher أو admin)
CREATE OR REPLACE FUNCTION public.delete_student_account(target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    target_role text;
BEGIN
    IF NOT public.is_teacher_or_admin() THEN
        RAISE EXCEPTION 'غير مصرح لك بحذف حسابات الطلاب';
    END IF;

    IF target_user_id = auth.uid() THEN
        RAISE EXCEPTION 'لا يمكنك حذف حسابك الشخصي عبر هذه الدالة';
    END IF;

    SELECT role INTO target_role
    FROM public.profiles
    WHERE id = target_user_id;

    IF target_role IS NULL THEN
        RAISE EXCEPTION 'حساب الطالب غير موجود';
    END IF;

    IF target_role <> 'student' THEN
        RAISE EXCEPTION 'لا يمكن حذف حساب أستاذ أو مسؤول عبر هذه الدالة';
    END IF;

    DELETE FROM auth.users WHERE id = target_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_student_account(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_student_account(uuid) TO authenticated;

-- ============================================================================
-- 11. المسارات التعليمية (course_tracks)، صلاحيات الظهور، وتتبع فقرات كل فوج
-- ============================================================================

-- 11.1 جدول المسارات / التجميعات التعليمية (course_tracks)
CREATE TABLE IF NOT EXISTS public.course_tracks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    teacher_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    title text NOT NULL,
    description text DEFAULT '',
    icon text DEFAULT 'BookOpen',
    visibility text NOT NULL DEFAULT 'halqa_only' CHECK (visibility IN ('public', 'halqa_only')),
    sort_order int NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_tracks_sort
    ON public.course_tracks(sort_order ASC, created_at ASC);

ALTER TABLE public.course_tracks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "course_tracks_select_public_or_enrolled" ON public.course_tracks;
CREATE POLICY "course_tracks_select_public_or_enrolled"
    ON public.course_tracks FOR SELECT
    TO anon, authenticated
    USING (
        visibility = 'public'
        OR (
            auth.role() = 'authenticated'
            AND (
                public.is_teacher_or_admin()
                OR (SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()) IS NOT NULL
            )
        )
    );

DROP POLICY IF EXISTS "course_tracks_manage_staff" ON public.course_tracks;
CREATE POLICY "course_tracks_manage_staff"
    ON public.course_tracks FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- 11.2 ربط الدروس بالمسارات وتخصيص الظهور للعموم أو لأفواج محددة
ALTER TABLE public.lessons
    ADD COLUMN IF NOT EXISTS track_id uuid REFERENCES public.course_tracks(id) ON DELETE SET NULL;

ALTER TABLE public.lessons
    ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'halqa_only'
        CHECK (visibility IN ('public', 'halqa_only'));

ALTER TABLE public.lessons
    ADD COLUMN IF NOT EXISTS target_halqa_ids uuid[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_lessons_track_order
    ON public.lessons(track_id, order_index ASC);

DROP POLICY IF EXISTS "lessons_select_published_or_staff" ON public.lessons;
CREATE POLICY "lessons_select_published_or_staff"
    ON public.lessons FOR SELECT
    TO anon, authenticated
    USING (
        (auth.role() = 'authenticated' AND public.is_teacher_or_admin())
        OR (
            is_published = true
            AND (
                visibility = 'public'
                OR EXISTS (
                    SELECT 1 FROM public.course_tracks ct
                    WHERE ct.id = lessons.track_id AND ct.visibility = 'public'
                )
                OR (
                    auth.role() = 'authenticated'
                    AND (SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()) IS NOT NULL
                    AND (
                        COALESCE(array_length(target_halqa_ids, 1), 0) = 0
                        OR (SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()) = ANY(target_halqa_ids)
                    )
                )
            )
        )
    );

-- 11.3 جدول تتبع الفقرات المشروحة لكل فوج (halqa_lesson_progress)
CREATE TABLE IF NOT EXISTS public.halqa_lesson_progress (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    halqa_id uuid NOT NULL REFERENCES public.halqat(id) ON DELETE CASCADE,
    lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
    completed_section_ids text[] NOT NULL DEFAULT '{}',
    last_taught_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (halqa_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_halqa_lesson_progress_halqa
    ON public.halqa_lesson_progress(halqa_id, lesson_id);

ALTER TABLE public.halqa_lesson_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "halqa_lesson_progress_select_halqa_or_staff" ON public.halqa_lesson_progress;
CREATE POLICY "halqa_lesson_progress_select_halqa_or_staff"
    ON public.halqa_lesson_progress FOR SELECT
    TO authenticated
    USING (
        public.is_teacher_or_admin()
        OR halqa_id = (
            SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "halqa_lesson_progress_manage_staff" ON public.halqa_lesson_progress;
CREATE POLICY "halqa_lesson_progress_manage_staff"
    ON public.halqa_lesson_progress FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- ============================================================================
-- 12. جسر Google Meet وجدول الفوج، متابعة تحضير الواجب، وإعدادات المنصة (PWA / WhatsApp)
-- ============================================================================

-- 12.1 أعمدة جدول الحصص والبث والواجب على جدول halqat
ALTER TABLE public.halqat
    ADD COLUMN IF NOT EXISTS meet_url text NOT NULL DEFAULT '';

ALTER TABLE public.halqat
    ADD COLUMN IF NOT EXISTS schedule_text text NOT NULL DEFAULT '';

ALTER TABLE public.halqat
    ADD COLUMN IF NOT EXISTS is_session_live boolean NOT NULL DEFAULT false;

ALTER TABLE public.halqat
    ADD COLUMN IF NOT EXISTS next_homework text NOT NULL DEFAULT '';

-- 12.2 جدول متابعة تحضير الطلاب للواجب (homework_checks)
CREATE TABLE IF NOT EXISTS public.homework_checks (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    halqa_id uuid NOT NULL REFERENCES public.halqat(id) ON DELETE CASCADE,
    student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    homework_snapshot text NOT NULL DEFAULT '',
    completed_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (halqa_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_homework_checks_halqa
    ON public.homework_checks(halqa_id, student_id);

ALTER TABLE public.homework_checks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "homework_checks_select_own_or_staff" ON public.homework_checks;
CREATE POLICY "homework_checks_select_own_or_staff"
    ON public.homework_checks FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    );

DROP POLICY IF EXISTS "homework_checks_insert_own_or_staff" ON public.homework_checks;
CREATE POLICY "homework_checks_insert_own_or_staff"
    ON public.homework_checks FOR INSERT
    TO authenticated
    WITH CHECK (
        public.is_teacher_or_admin()
        OR (
            student_id = auth.uid()
            AND halqa_id = (
                SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()
            )
        )
    );

DROP POLICY IF EXISTS "homework_checks_update_own_or_staff" ON public.homework_checks;
CREATE POLICY "homework_checks_update_own_or_staff"
    ON public.homework_checks FOR UPDATE
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    )
    WITH CHECK (
        public.is_teacher_or_admin()
        OR (
            student_id = auth.uid()
            AND halqa_id = (
                SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()
            )
        )
    );

DROP POLICY IF EXISTS "homework_checks_delete_own_or_staff" ON public.homework_checks;
CREATE POLICY "homework_checks_delete_own_or_staff"
    ON public.homework_checks FOR DELETE
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.is_teacher_or_admin()
    );

-- 12.3 جدول الإعدادات العامة للمنصة (رسالة الترحيب ورابط الواتساب)
CREATE TABLE IF NOT EXISTS public.platform_settings (
    id text PRIMARY KEY DEFAULT 'default',
    teacher_whatsapp text NOT NULL DEFAULT '',
    welcome_pending_text text NOT NULL DEFAULT '',
    updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (id, teacher_whatsapp, welcome_pending_text)
VALUES (
    'default',
    '',
    'مرحباً بك في منصة تعليم التجويد وتصحيح التلاوة برواية ورش عن نافع! حسابك الآن بانتظار المراجعة وتعيينك في الفوج المناسب من طرف الأستاذ، ويمكنك خلال هذه الأثناء تصفح الدروس التمهيدية المفتوحة للعموم.'
)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "platform_settings_select_all" ON public.platform_settings;
CREATE POLICY "platform_settings_select_all"
    ON public.platform_settings FOR SELECT
    TO anon, authenticated
    USING (true);

DROP POLICY IF EXISTS "platform_settings_manage_staff" ON public.platform_settings;
CREATE POLICY "platform_settings_manage_staff"
    ON public.platform_settings FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- ============================================================================
-- 13. إعدادات إيقاع الفوج الاختيارية، مواعيد التذكير، وركن «آية استوقفتني»
-- ============================================================================

-- 13.1 أعمدة اختيارية على جدول halqat (دون تكرار meet_url أو schedule_text أو is_session_live أو next_homework)
ALTER TABLE public.halqat
    ADD COLUMN IF NOT EXISTS settings jsonb NOT NULL DEFAULT '{"enable_tadabbur_corner": false, "session_duration_minutes": 60, "opening_minutes": 5, "closing_minutes": 5}'::jsonb;

ALTER TABLE public.halqat
    ADD COLUMN IF NOT EXISTS schedule_day text NOT NULL DEFAULT '';

ALTER TABLE public.halqat
    ADD COLUMN IF NOT EXISTS schedule_time text NOT NULL DEFAULT '';

-- 13.2 جدول ركن التدبر والمشاركة الصفية «آية استوقفتني» (student_tadabbur)
CREATE TABLE IF NOT EXISTS public.student_tadabbur (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    halqa_id uuid NOT NULL REFERENCES public.halqat(id) ON DELETE CASCADE,
    student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    surah_number int NOT NULL CHECK (surah_number >= 1 AND surah_number <= 114),
    ayah_number int NOT NULL CHECK (ayah_number >= 1),
    ayah_text text NOT NULL,
    reflection_text text NOT NULL DEFAULT '',
    is_shared_with_halqa boolean NOT NULL DEFAULT true,
    is_presented boolean NOT NULL DEFAULT false,
    presented_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_student_tadabbur_halqa_active
    ON public.student_tadabbur(halqa_id, is_presented, created_at DESC);

ALTER TABLE public.student_tadabbur ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "student_tadabbur_select_halqa_or_teacher" ON public.student_tadabbur;
CREATE POLICY "student_tadabbur_select_halqa_or_teacher"
    ON public.student_tadabbur FOR SELECT
    TO authenticated
    USING (
        student_id = auth.uid()
        OR (
            is_shared_with_halqa = true
            AND halqa_id = (
                SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()
            )
        )
        OR public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND EXISTS (
                SELECT 1 FROM public.halqat h
                WHERE h.id = student_tadabbur.halqa_id
                  AND (h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
            )
        )
    );

DROP POLICY IF EXISTS "student_tadabbur_insert_own_or_teacher" ON public.student_tadabbur;
CREATE POLICY "student_tadabbur_insert_own_or_teacher"
    ON public.student_tadabbur FOR INSERT
    TO authenticated
    WITH CHECK (
        (
            student_id = auth.uid()
            AND halqa_id = (
                SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()
            )
        )
        OR public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND EXISTS (
                SELECT 1 FROM public.halqat h
                WHERE h.id = student_tadabbur.halqa_id
                  AND (h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
            )
        )
    );

DROP POLICY IF EXISTS "student_tadabbur_update_own_or_teacher" ON public.student_tadabbur;
CREATE POLICY "student_tadabbur_update_own_or_teacher"
    ON public.student_tadabbur FOR UPDATE
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND EXISTS (
                SELECT 1 FROM public.halqat h
                WHERE h.id = student_tadabbur.halqa_id
                  AND (h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
            )
        )
    )
    WITH CHECK (
        (
            student_id = auth.uid()
            AND halqa_id = (
                SELECT p.halqa_id FROM public.profiles p WHERE p.id = auth.uid()
            )
        )
        OR public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND EXISTS (
                SELECT 1 FROM public.halqat h
                WHERE h.id = student_tadabbur.halqa_id
                  AND (h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
            )
        )
    );

DROP POLICY IF EXISTS "student_tadabbur_delete_own_or_teacher" ON public.student_tadabbur;
CREATE POLICY "student_tadabbur_delete_own_or_teacher"
    ON public.student_tadabbur FOR DELETE
    TO authenticated
    USING (
        student_id = auth.uid()
        OR public.current_user_role() = 'admin'
        OR (
            public.is_teacher_or_admin()
            AND EXISTS (
                SELECT 1 FROM public.halqat h
                WHERE h.id = student_tadabbur.halqa_id
                  AND (h.teacher_id = auth.uid() OR h.teacher_id IS NULL)
            )
        )
    );
