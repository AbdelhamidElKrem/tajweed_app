import { useState } from 'react';
import { Lock, LogOut, RefreshCw } from 'lucide-react';
import Navbar from './components/Navbar';
import FloatingMushafDrawer from './components/FloatingMushafDrawer';
import WhiteboardModal from './components/WhiteboardModal';
import TeacherAlertsModal from './components/TeacherAlertsModal';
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-emerald-900 font-bold text-sm">
        جارٍ تحميل المنصة...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        onOpenWhiteboard={
          user && !isSuspended
            ? () =>
                isStaff
                  ? setIsWhiteboardOpen(true)
                  : setStudentTab('whiteboards')
            : undefined
        }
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
        />
      )}

      {user && !isSuspended && (
        <>
          <FloatingMushafDrawer
            isOpen={isMushafOpen}
            onOpenChange={setIsMushafOpen}
            activeStudentId={activeStudentId}
            onSelectActiveStudent={setActiveStudentId}
          />
          <WhiteboardModal
            isOpen={isWhiteboardOpen}
            onOpenChange={setIsWhiteboardOpen}
            isMushafOpen={isMushafOpen}
          />
          <TeacherAlertsModal />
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
