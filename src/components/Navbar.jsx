import { BookOpen, LogOut, MonitorPlay, MonitorX, PenTool, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import SessionPacingTimer from './SessionPacingTimer';

const ROLE_LABELS = {
  admin: 'المسؤول',
  teacher: 'الأستاذ',
  student: 'طالب'
};

export default function Navbar({
  onOpenWhiteboard,
  isScreenShareMode = false,
  onToggleScreenShare,
  sessionTimer
}) {
  const { user, profile, role, isStaff, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-950 text-white border-b-2 border-gold-400/50 shadow-md print:hidden">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-emerald-800/80 border border-gold-400/60 flex items-center justify-center text-gold-400 shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-base font-extrabold text-gold-400 leading-tight truncate">
              منصة تعليم التجويد وتصحيح التلاوة
            </h1>
            <p className="text-[10px] sm:text-[11px] text-emerald-100/80 truncate">
              {isScreenShareMode
                ? 'وضع الشرح الحي (شاشة نظيفة لمشاركة Google Meet)'
                : 'برواية ورش عن نافع من طريق الأزرق'}
            </p>
          </div>
        </div>

        {user && (
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {isStaff && !isScreenShareMode && sessionTimer && (
              <SessionPacingTimer timer={sessionTimer} compact={true} />
            )}

            {isStaff && onToggleScreenShare && (
              <button
                type="button"
                onClick={onToggleScreenShare}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-extrabold border shadow-sm transition ${
                  isScreenShareMode
                    ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-300'
                    : 'bg-emerald-800/90 hover:bg-emerald-700 text-gold-300 border-gold-400/50'
                }`}
                title="تفعيل أو إنهاء وضع الشرح النظيف لمشاركة الشاشة (Alt+M)"
              >
                {isScreenShareMode ? (
                  <>
                    <MonitorX className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">إنهاء وضع الشرح</span>
                  </>
                ) : (
                  <>
                    <MonitorPlay className="w-4 h-4 shrink-0" />
                    <span className="hidden md:inline">وضع الشرح (مشاركة الشاشة)</span>
                    <span className="hidden lg:inline px-1.5 py-0.5 rounded bg-emerald-950/70 text-[10px] text-gold-200 border border-gold-400/30">
                      Alt+M
                    </span>
                  </>
                )}
              </button>
            )}

            {onOpenWhiteboard && !isScreenShareMode && (
              <button
                type="button"
                onClick={onOpenWhiteboard}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-gold-400 hover:bg-gold-500 text-emerald-950 text-xs font-extrabold shadow-sm transition"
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

            {!isScreenShareMode && (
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
            )}

            {!isScreenShareMode && (
              <button
                onClick={signOut}
                className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-rose-900/60 hover:bg-rose-800 border border-rose-400/30 text-xs font-bold transition"
                title="تسجيل الخروج"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
