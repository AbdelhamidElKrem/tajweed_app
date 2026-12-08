import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Highlighter,
  Layers,
  PenTool,
  UserCog
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import TeacherLiveClassroom from '../components/TeacherLiveClassroom';
import AttendancePanel from '../components/AttendancePanel';
import StudentCorrectionsView from '../components/StudentCorrectionsView';
import LessonBuilder from '../components/LessonBuilder';
import StudentLessonsView from '../components/StudentLessonsView';
import StudentAttendanceCard from '../components/StudentAttendanceCard';
import TeacherAnalyticsPanel from '../components/TeacherAnalyticsPanel';
import UsersManagementPanel from '../components/UsersManagementPanel';
import StudentWhiteboardsView from '../components/StudentWhiteboardsView';

export default function DashboardPage({
  isMushafOpen = false,
  onOpenMushaf,
  activeStudentId = '',
  onSelectActiveStudent,
  studentTab: controlledStudentTab,
  onChangeStudentTab
}) {
  const { profile, isStaff } = useAuth();

  const [teacherTab, setTeacherTab] = useState('live'); // 'live' | 'attendance' | 'builder' | 'analytics'
  const [attendanceTarget, setAttendanceTarget] = useState(null);
  const [internalStudentTab, setInternalStudentTab] = useState('lessons'); // 'lessons' | 'corrections' | 'whiteboards'
  const studentTab = controlledStudentTab ?? internalStudentTab;
  const setStudentTab = onChangeStudentTab || setInternalStudentTab;

  const teacherTabs = [
    { id: 'live', label: 'الحصة الحية والتصحيح', icon: Highlighter },
    { id: 'attendance', label: 'سجل الحضور والغياب', icon: ClipboardCheck },
    { id: 'builder', label: 'استوديو بناء الدروس', icon: Layers },
    { id: 'analytics', label: 'رادار المتابعة والإحصائيات', icon: BarChart3 },
    { id: 'users', label: 'إدارة الطلاب والرسائل', icon: UserCog }
  ];

  const studentTabs = [
    { id: 'lessons', label: 'المسار التعليمي والدروس', icon: Layers },
    { id: 'corrections', label: 'تصحيح التلاوة (مصحفي)', icon: BookOpen },
    { id: 'whiteboards', label: 'سبورات الشرح', icon: PenTool }
  ];

  const activeTabs = isStaff ? teacherTabs : studentTabs;
  const currentTab = isStaff ? teacherTab : studentTab;
  const setTab = isStaff ? setTeacherTab : setStudentTab;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <section className="bg-white rounded-3xl border-2 border-emerald-800/30 p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">
            {isStaff ? 'بوابة الأستاذ والمسؤول' : 'فضاء الطالب'}
          </span>
          <h2 className="text-xl font-extrabold text-emerald-950">
            أهلاً بك، {profile?.full_name || 'طالب العلم'}
          </h2>
          <p className="text-xs text-gray-600">
            {isStaff
              ? 'أدِر الحصة الحية، ركّب الدروس التفاعلية بالقوالب المعتمدة، وتابع تقدم طلاب أفواجك.'
              : 'ادرس الدروس التفاعلية برواية ورش وراجع مواضع تصحيح التلاوة من أستاذك.'}
          </p>
        </div>

        <nav className="flex flex-wrap gap-2 bg-cream-100 p-1.5 rounded-2xl border border-cream-300">
          {activeTabs.map((tab) => {
            const Icon = tab.icon;
            const active = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                  active
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'text-emerald-950 hover:bg-white/70'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </section>

      {isStaff ? (
        <>
          {teacherTab === 'live' && <TeacherLiveClassroom />}
          {teacherTab === 'attendance' && (
            <AttendancePanel initialTarget={attendanceTarget} />
          )}
          {teacherTab === 'builder' && (
            <LessonBuilder
              isMushafOpen={isMushafOpen}
              onOpenMushaf={onOpenMushaf}
              activeStudentId={activeStudentId}
              onSelectActiveStudent={onSelectActiveStudent}
            />
          )}
          {teacherTab === 'analytics' && (
            <TeacherAnalyticsPanel
              onEditSession={(halqaId, sessionId) => {
                setAttendanceTarget({ halqaId, sessionId, ts: Date.now() });
                setTeacherTab('attendance');
              }}
            />
          )}
          {teacherTab === 'users' && <UsersManagementPanel />}
        </>
      ) : (
        <>
          <StudentAttendanceCard />
          {studentTab === 'lessons' && <StudentLessonsView />}
          {studentTab === 'corrections' && <StudentCorrectionsView />}
          {studentTab === 'whiteboards' && <StudentWhiteboardsView />}
        </>
      )}
    </main>
  );
}
