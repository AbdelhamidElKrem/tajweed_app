import { useState } from 'react';
import Navbar from './components/Navbar';
import FloatingMushafDrawer from './components/FloatingMushafDrawer';
import WhiteboardModal from './components/WhiteboardModal';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';

function AppShell() {
  const { user, loading, isStaff } = useAuth();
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
        onOpenWhiteboard={() =>
          isStaff ? setIsWhiteboardOpen(true) : setStudentTab('whiteboards')
        }
      />
      {user ? (
        <DashboardPage
          isMushafOpen={isMushafOpen}
          onOpenMushaf={() => setIsMushafOpen(true)}
          activeStudentId={activeStudentId}
          onSelectActiveStudent={setActiveStudentId}
          studentTab={studentTab}
          onChangeStudentTab={setStudentTab}
        />
      ) : (
        <AuthPage />
      )}
      <FloatingMushafDrawer
        isOpen={isMushafOpen}
        onOpenChange={setIsMushafOpen}
        activeStudentId={activeStudentId}
        onSelectActiveStudent={setActiveStudentId}
      />
      {user && (
        <WhiteboardModal
          isOpen={isWhiteboardOpen}
          onOpenChange={setIsWhiteboardOpen}
          isMushafOpen={isMushafOpen}
        />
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
