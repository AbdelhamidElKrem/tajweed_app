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
import { useStudentHalqa } from '../hooks/useStudentHalqa';
import TeacherLiveClassroom from '../components/TeacherLiveClassroom';
import AttendancePanel from '../components/AttendancePanel';
import StudentCorrectionsView from '../components/StudentCorrectionsView';
import LessonBuilder from '../components/LessonBuilder';
import StudentLessonsView from '../components/StudentLessonsView';
import StudentAttendanceCard from '../components/StudentAttendanceCard';
import TeacherAnalyticsPanel from '../components/TeacherAnalyticsPanel';
import UsersManagementPanel from '../components/UsersManagementPanel';
import StudentWhiteboardsView from '../components/StudentWhiteboardsView';
import TeacherHalqaMeetCard from '../components/TeacherHalqaMeetCard';
import StudentMeetHubCard from '../components/StudentMeetHubCard';
import AyahTadabburCorner from '../components/AyahTadabburCorner';
import PendingActivationCard from '../components/PendingActivationCard';

export default function DashboardPage({
  isMushafOpen = false,
  onOpenMushaf,
  activeStudentId = '',
  onSelectActiveStudent,
  studentTab: controlledStudentTab,
  onChangeStudentTab,
  teacherTab: controlledTeacherTab,
  onChangeTeacherTab,
  isScreenShareMode = false,
  onOpenTadabbur,
  onHalqaSettingsChange
}) {
  const { profile, isStaff } = useAuth();
  const { halqa: studentHalqa } = useStudentHalqa(
    !isStaff ? profile?.halqa_id : null
  );

  const [internalTeacherTab, setInternalTeacherTab] = useState('live');
  const teacherTab = controlledTeacherTab ?? internalTeacherTab;
  const setTeacherTab = onChangeTeacherTab || setInternalTeacherTab;
  const [attendanceTarget, setAttendanceTarget] = useState(null);
  const [internalStudentTab, setInternalStudentTab] = useState('lessons');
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
    <main
      className={`max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-5 w-full min-w-0 ${
        isScreenShareMode ? 'pb-24' : ''
      }`}
    >
      {!isScreenShareMode && (
        <section className="bg-white rounded-3xl border-2 border-emerald-800/30 p-4 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
          <div className="space-y-1 min-w-0">
            <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-bold">
              {isStaff ? 'بوابة الأستاذ والمسؤول' : 'فضاء الطالب'}
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950 truncate">
              أهلاً بك، {profile?.full_name || 'طالب العلم'}
            </h2>
            <p className="text-xs text-gray-600">
              {isStaff
                ? 'أدِر الحصة الحية، ركّب الدروس التفاعلية بالقوالب المعتمدة، وتابع تقدم طلاب أفواجك.'
                : 'ادرس الدروس التفاعلية برواية ورش وراجع مواضع تصحيح التلاوة من أستاذك.'}
            </p>
          </div>

          <nav className="flex flex-wrap gap-1.5 sm:gap-2 bg-cream-100 p-1.5 rounded-2xl border border-cream-300">
            {activeTabs.map((tab) => {
              const Icon = tab.icon;
              const active = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition ${
                    active
                      ? 'bg-emerald-800 text-white shadow-sm'
                      : 'text-emerald-950 hover:bg-white/70'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </section>
      )}

      {isStaff ? (
        isScreenShareMode ? (
          <>
            {teacherTab === 'builder' ? (
              <LessonBuilder
                isMushafOpen={isMushafOpen}
                onOpenMushaf={onOpenMushaf}
                activeStudentId={activeStudentId}
                onSelectActiveStudent={onSelectActiveStudent}
                isScreenShareMode={true}
              />
            ) : (
              <TeacherLiveClassroom isScreenShareMode={true} />
            )}
          </>
        ) : (
          <>
            <TeacherHalqaMeetCard
              onOpenTadabbur={onOpenTadabbur}
              onHalqaSettingsChange={onHalqaSettingsChange}
            />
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
        )
      ) : (
        <>
          {profile?.halqa_id ? (
            <>
              <StudentMeetHubCard halqa={studentHalqa} />
              <AyahTadabburCorner halqa={studentHalqa} />
              <StudentAttendanceCard />
            </>
          ) : (
            <PendingActivationCard studentName={profile?.full_name || ''} />
          )}
          {studentTab === 'lessons' && <StudentLessonsView />}
          {studentTab === 'corrections' && <StudentCorrectionsView />}
          {studentTab === 'whiteboards' && <StudentWhiteboardsView />}
        </>
      )}
    </main>
  );
}
