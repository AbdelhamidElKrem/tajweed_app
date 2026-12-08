import { useEffect, useState } from 'react';
import { BookOpen, Layers, Lock, LogOut, MonitorX, PenTool, RefreshCw, Sparkles } from 'lucide-react';
import Navbar from './components/Navbar';
import FloatingMushafDrawer from './components/FloatingMushafDrawer';
import WhiteboardModal from './components/WhiteboardModal';
import TeacherAlertsModal from './components/TeacherAlertsModal';
import TeacherTadabburModal from './components/TeacherTadabburModal';
import SessionPacingTimer from './components/SessionPacingTimer';
import { WhatsappTeacherButton } from './components/PendingActivationCard';
import { useSessionTimer } from './hooks/useSessionTimer';
import { DEFAULT_HALQA_SETTINGS } from './utils/pacingAndReminderHelper';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';

function SuspendedAccountScreen() {
  const { profile, signOut, refreshProfile } = useAuth();
  const [checking, setChecking] = useState(false);

  async function handleRecheck() {
    setChecking(true);
    await refreshProfile();
    setChecking(false);
  }

  return (
    <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
      <div className="bg-white rounded-3xl border-2 border-rose-300 shadow-lg max-w-md w-full p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-700 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">
            حساب موقوف مؤقتاً • {profile?.full_name || 'طالب العلم'}
          </span>
          <h2 className="text-lg font-extrabold text-emerald-950 leading-relaxed">
            تم إيقاف حسابك مؤقتاً من طرف أستاذ الحلقة. يرجى التواصل مع أستاذك لإعادة التفعيل
          </h2>
          <p className="text-xs text-gray-500 leading-relaxed">
            سجلاتك ودرجاتك وتقدمك محفوظة بأمان، وسيُفتح حسابك فور قيام الأستاذ بإعادة تفعيله.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleRecheck}
            disabled={checking}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-extrabold shadow transition disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'جارٍ التحقق...' : 'إعادة التحقق من التفعيل'}</span>
          </button>

          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-rose-800 border border-cream-300 text-xs font-extrabold transition"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>

          <WhatsappTeacherButton studentName={profile?.full_name || ''} />
        </div>
      </div>
    </main>
  );
}

function AppShell() {
  const { user, loading, isStaff, isSuspended } = useAuth();
  const [isMushafOpen, setIsMushafOpen] = useState(false);
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [activeStudentId, setActiveStudentId] = useState('');
  const [studentTab, setStudentTab] = useState('lessons');
  const [teacherTab, setTeacherTab] = useState('live');
  const [isScreenShareMode, setIsScreenShareMode] = useState(false);
  const [halqaSettings, setHalqaSettings] = useState(DEFAULT_HALQA_SETTINGS);
  const [isTadabburOpen, setIsTadabburOpen] = useState(false);
  const [tadabburHalqaId, setTadabburHalqaId] = useState('all');

  const sessionTimer = useSessionTimer(halqaSettings);

  // اختصار لوحة المفاتيح Alt+M لتبديل وضع الشرح النظيف لمشاركة الشاشة
  useEffect(() => {
    if (!user || !isStaff || isSuspended) return undefined;
    function handleShortcut(e) {
      if (
        e.altKey &&
        (e.code === 'KeyM' || e.key === 'm' || e.key === 'M')
      ) {
        e.preventDefault();
        setIsScreenShareMode((prev) => !prev);
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [user, isStaff, isSuspended]);

  // إبعاد أي تبويب إداري حساس عند تفعيل وضع مشاركة الشاشة
  useEffect(() => {
    if (isStaff && isScreenShareMode) {
      if (['attendance', 'analytics', 'users'].includes(teacherTab)) {
        setTeacherTab('builder');
      }
    }
  }, [isStaff, isScreenShareMode, teacherTab]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-emerald-900 font-bold text-sm">
        جارٍ تحميل المنصة...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <Navbar
        onOpenWhiteboard={
          user && !isSuspended
            ? () =>
                isStaff
                  ? setIsWhiteboardOpen(true)
                  : setStudentTab('whiteboards')
            : undefined
        }
        isScreenShareMode={isStaff && isScreenShareMode}
        onToggleScreenShare={
          user && isStaff && !isSuspended
            ? () => setIsScreenShareMode((v) => !v)
            : undefined
        }
        sessionTimer={sessionTimer}
      />

      {!user ? (
        <AuthPage />
      ) : isSuspended ? (
        <SuspendedAccountScreen />
      ) : (
        <DashboardPage
          isMushafOpen={isMushafOpen}
          onOpenMushaf={() => setIsMushafOpen(true)}
          activeStudentId={activeStudentId}
          onSelectActiveStudent={setActiveStudentId}
          studentTab={studentTab}
          onChangeStudentTab={setStudentTab}
          teacherTab={teacherTab}
          onChangeTeacherTab={setTeacherTab}
          isScreenShareMode={isStaff && isScreenShareMode}
          onHalqaSettingsChange={setHalqaSettings}
          onOpenTadabbur={(hId) => {
            setTadabburHalqaId(hId || 'all');
            setIsTadabburOpen(true);
          }}
        />
      )}

      {user && !isSuspended && (
        <>
          <FloatingMushafDrawer
            isOpen={isMushafOpen}
            onOpenChange={setIsMushafOpen}
            activeStudentId={activeStudentId}
            onSelectActiveStudent={setActiveStudentId}
            isScreenShareMode={isStaff && isScreenShareMode}
            hideFloatingButton={isStaff && isScreenShareMode}
          />
          <WhiteboardModal
            isOpen={isWhiteboardOpen}
            onOpenChange={setIsWhiteboardOpen}
            isMushafOpen={isMushafOpen}
            hideFloatingButton={isStaff && isScreenShareMode}
          />
          <TeacherAlertsModal />
          {isStaff && (
            <TeacherTadabburModal
              isOpen={isTadabburOpen}
              onClose={() => setIsTadabburOpen(false)}
              initialHalqaId={tadabburHalqaId}
            />
          )}

          {isStaff && isScreenShareMode && (
            <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[75] max-w-[97vw] print:hidden">
              <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 px-3 py-2 rounded-2xl bg-emerald-950/95 text-white border-2 border-gold-400 shadow-2xl backdrop-blur-md">
                <SessionPacingTimer
                  timer={sessionTimer}
                  compact={false}
                  popoverUp={true}
                />

                <button
                  type="button"
                  onClick={() => {
                    setIsMushafOpen(false);
                    setIsWhiteboardOpen(false);
                    setTeacherTab('builder');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                    !isMushafOpen && !isWhiteboardOpen && teacherTab === 'builder'
                      ? 'bg-gold-400 text-emerald-950 shadow'
                      : 'bg-emerald-900/80 hover:bg-emerald-800 text-cream-50'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>الدرس الحالي</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsWhiteboardOpen(false);
                    setIsMushafOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                    isMushafOpen && !isWhiteboardOpen
                      ? 'bg-gold-400 text-emerald-950 shadow'
                      : 'bg-emerald-900/80 hover:bg-emerald-800 text-cream-50'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>المصحف</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMushafOpen(false);
                    setIsWhiteboardOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                    isWhiteboardOpen
                      ? 'bg-gold-400 text-emerald-950 shadow'
                      : 'bg-emerald-900/80 hover:bg-emerald-800 text-cream-50'
                  }`}
                >
                  <PenTool className="w-3.5 h-3.5" />
                  <span>السبورة البيضاء</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTadabburHalqaId('all');
                    setIsTadabburOpen(true);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition ${
                    isTadabburOpen
                      ? 'bg-gold-400 text-emerald-950 shadow'
                      : 'bg-amber-500/20 hover:bg-amber-500/35 text-gold-300 border border-gold-400/50'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>آية استوقفتني ✨</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsScreenShareMode(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold transition"
                  title="إنهاء وضع الشرح (Alt+M)"
                >
                  <MonitorX className="w-3.5 h-3.5" />
                  <span>إنهاء وضع الشرح</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
