import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  BookOpenCheck,
  Globe,
  Lock,
  Mail,
  UserPlus
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import PublicCurriculumView from '../components/PublicCurriculumView';

function translateAuthError(msg) {
  const m = String(msg || '').toLowerCase();
  if (m.includes('email not confirmed')) {
    return 'البريد الإلكتروني غير مؤكَّد بعد — راجع بريدك أو فعّل الحساب من لوحة Supabase.';
  }
  if (m.includes('invalid login credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  }
  if (m.includes('user already registered')) {
    return 'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول مباشرة.';
  }
  if (m.includes('password should be at least')) {
    return 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.';
  }
  return msg || 'حدث خطأ أثناء المصادقة.';
}

export default function AuthPage() {
  const { signIn, signUp, resetPassword, isSupabaseConfigured } = useAuth();
  const [pageView, setPageView] = useState('auth'); // 'auth' | 'public_lessons'
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot'
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else if (mode === 'forgot') {
        await resetPassword(email);
        setMessage('تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني بنجاح.');
        setMode('login');
      } else {
        await signUp({ email, password, fullName });
        setMessage('تم إنشاء الحساب بنجاح! راجع بريدك الإلكتروني لتأكيد الحساب ثم سجّل الدخول.');
        setMode('login');
      }
    } catch (err) {
      setError(translateAuthError(err.message));
    } finally {
      setSubmitting(false);
    }
  }

  if (pageView === 'public_lessons') {
    return (
      <div className="min-h-[calc(100vh-4rem)] pb-10">
        <div className="bg-white border-b border-cream-300 sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPageView('auth');
                  setMode('login');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-emerald-950 border border-cream-300 text-xs font-extrabold transition"
              >
                تسجيل الدخول / حساب جديد
              </button>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-800 text-white text-xs font-extrabold">
                <Globe className="w-3.5 h-3.5 text-gold-300" />
                <span>الدروس التمهيدية للعموم</span>
              </span>
            </div>
            <span className="text-[11px] font-bold text-gray-500">
              رواية ورش عن نافع من طريق الأزرق
            </span>
          </div>
        </div>

        <PublicCurriculumView
          onRequestAuth={(targetMode) => {
            setMode(targetMode || 'signup');
            setPageView('auth');
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center p-4 gap-5">
      <div className="flex flex-wrap items-center justify-center gap-1.5 bg-white p-1.5 rounded-2xl border border-cream-300 shadow-sm max-w-full">
        <button
          type="button"
          onClick={() => setPageView('auth')}
          className="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-extrabold shadow-sm"
        >
          بوابة الدخول والتسجيل
        </button>
        <button
          type="button"
          onClick={() => setPageView('public_lessons')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-emerald-950 hover:bg-cream-100 text-xs font-extrabold transition"
        >
          <BookOpen className="w-4 h-4 text-gold-600" />
          <span>الدروس التمهيدية للعموم (للزوار)</span>
        </button>
      </div>

      <div className="w-full max-w-md bg-white rounded-3xl border-2 border-emerald-800/30 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-950 text-gold-400 flex items-center justify-center border-2 border-gold-400/60 shadow">
            <BookOpenCheck className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-emerald-950">
            {mode === 'login'
              ? 'تسجيل الدخول إلى المنصة'
              : mode === 'forgot'
                ? 'استعادة كلمة المرور'
                : 'إنشاء حساب طالب جديد'}
          </h2>
          <p className="text-xs text-gray-600">
            منصة تعليم التجويد وتصحيح التلاوة برواية ورش عن نافع
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="bg-amber-50 border border-amber-400 text-amber-950 rounded-2xl p-3.5 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-bold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>إعداد Supabase مطلوب للاتصال بقاعدة البيانات</span>
            </div>
            <p className="text-amber-800 leading-relaxed">
              انسخ ملف <code className="bg-amber-100 px-1 rounded">.env.example</code> إلى{' '}
              <code className="bg-amber-100 px-1 rounded">.env</code> وأضف قيم{' '}
              <code className="bg-amber-100 px-1 rounded">VITE_SUPABASE_URL</code> و{' '}
              <code className="bg-amber-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code>.
            </p>
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-300 text-rose-800 rounded-xl p-3 text-xs font-medium">
            {error}
          </div>
        )}

        {message && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl p-3 text-xs font-medium">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                الاسم الكامل
              </label>
              <div className="relative">
                <UserPlus className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: عبد الله الإدريسي"
                  className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-cream-300 bg-cream-50/50 text-sm focus:outline-none focus:border-emerald-800"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">
              البريد الإلكتروني
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-cream-300 bg-cream-50/50 text-sm text-left focus:outline-none focus:border-emerald-800"
              />
            </div>
          </div>

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-gray-700">
                  كلمة المرور
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setMessage('');
                    }}
                    className="text-[11px] font-bold text-emerald-800 hover:underline"
                  >
                    نسيت كلمة المرور؟
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute right-3 top-3" />
                <input
                  type="password"
                  required
                  minLength={6}
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-cream-300 bg-cream-50/50 text-sm text-left focus:outline-none focus:border-emerald-800"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !isSupabaseConfigured}
            className="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white font-bold text-sm shadow transition"
          >
            {submitting
              ? 'جارٍ المعالجة...'
              : mode === 'login'
                ? 'دخول إلى المنصة'
                : mode === 'forgot'
                  ? 'إرسال رابط الاستعادة عبر البريد'
                  : 'إنشاء الحساب'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-cream-200">
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'signup' : 'login');
              setError('');
              setMessage('');
            }}
            className="text-xs font-bold text-emerald-800 hover:text-emerald-950 transition"
          >
            {mode === 'login'
              ? 'طالب جديد؟ أنشئ حسابك من هنا'
              : 'لديك حساب بالفعل؟ سجّل الدخول'}
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setPageView('public_lessons')}
        className="w-full max-w-md bg-gradient-to-l from-amber-50 via-cream-50 to-white hover:from-amber-100 border-2 border-gold-400/70 rounded-2xl p-4 shadow-sm text-right flex items-center justify-between gap-3 transition"
      >
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-emerald-950 flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-emerald-800" />
            <span>جديد في المنصة؟ ابدأ التعلم قبل التسجيل</span>
          </div>
          <p className="text-[11px] text-gray-600">
            تصفح مسار «الدروس التمهيدية للعموم» ودرس مبادئ التجويد العشرة ومراتب القراءة مجاناً.
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-emerald-800 text-white text-xs font-extrabold shrink-0">
          تصفح الآن
        </span>
      </button>
    </div>
  );
}
