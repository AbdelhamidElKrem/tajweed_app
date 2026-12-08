import { BookOpen, LogOut, PenTool, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const ROLE_LABELS = {
  admin: 'المسؤول',
  teacher: 'الأستاذ',
  student: 'طالب'
};

export default function Navbar({ onOpenWhiteboard }) {
  const { user, profile, role, isStaff, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white border-b-2 border-gold-400/50 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-800/80 border border-gold-400/60 flex items-center justify-center text-gold-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold text-gold-400 leading-tight">
              منصة تعليم التجويد وتصحيح التلاوة
            </h1>
            <p className="text-[11px] text-emerald-100/80">
              برواية ورش عن نافع من طريق الأزرق
            </p>
          </div>
        </div>

        {user && (
          <div className="flex items-center gap-2 sm:gap-3">
            {onOpenWhiteboard && (
              <button
                type="button"
                onClick={onOpenWhiteboard}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 text-xs font-extrabold shadow-sm transition"
                title={
                  isStaff
                    ? 'فتح السبورة البيضاء التفاعلية'
                    : 'استعراض سبورات الشرح المنشورة'
                }
              >
                <PenTool className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">
                  {isStaff ? 'السبورة البيضاء' : 'سبورات الشرح'}
                </span>
              </button>
            )}
            <div className="hidden sm:flex items-center gap-2 bg-emerald-950/70 border border-gold-400/30 rounded-xl px-3 py-1.5 text-xs">
              {role === 'student' ? (
                <User className="w-4 h-4 text-gold-400" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-gold-400" />
              )}
              <span className="font-bold text-cream-50">
                {profile?.full_name || user.email}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-gold-400/20 text-gold-300 font-bold">
                {ROLE_LABELS[role] || 'طالب'}
              </span>
            </div>

            <button
              onClick={signOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-900/60 hover:bg-rose-800 border border-rose-400/30 text-xs font-bold transition"
              title="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
              <span>خروج</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
