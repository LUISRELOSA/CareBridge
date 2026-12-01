
import { useState, useEffect } from "react";
import SkillsPractice from "./features/student/simulator/SkillsPractice";
import PatientCases from "./features/student/patientCases/PatientCases";
import MockAssessment from "./features/student/mockAssessment/MockAssessment";
import SelfAssessment from "./features/student/competencies/SelfAssessment";
import {
  ProgressSummary,
  UnitSummary,
} from "./features/student/competencies/SelfAssessment";

import {
  loadCompetencyStore,
} from "./features/student/competencies/utils/competencyStorage";

import {
  getOverallProgress,
} from "./features/student/competencies/utils/competencyProgress";


const lessons = [
  {
    id: 1,
    title: "Introduction to Caregiving",
    category: "Fundamentals",
    duration: "15 min",
    progress: 100,
    icon: "📚",
    color: "bg-blue-100",
  },
  {
    id: 2,
    title: "Personal Hygiene and Grooming",
    category: "Personal Care",
    duration: "25 min",
    progress: 45,
    icon: "🧼",
    color: "bg-teal-100",
  },
  {
    id: 3,
    title: "Taking Vital Signs",
    category: "Health Care",
    duration: "30 min",
    progress: 0,
    icon: "🩺",
    color: "bg-indigo-100",
  },
];

const practices = [
  {
    title: "Proper Hand Washing",
    type: "Skills Practice",
    icon: "🧴",
  },
  {
    title: "Making an Occupied Bed",
    type: "Practical Exercise",
    icon: "🛏️",
  },
  {
    title: "Measuring Vital Signs",
    type: "Skills Practice",
    icon: "🌡️",
  },
];

const navItems = [
  { label: "Dashboard", icon: "⌂" },
  { label: "Learning", icon: "▤" },
  { label: "Practice", icon: "✓" },
  { label: "Patient Cases", icon: "♧" },
  { label: "Mock Assessment", icon: "▣" },
  { label: "Self-Assessment", icon: "☑" },
  { label: "Assessment", icon: "▣" },
  { label: "My Progress", icon: "▥" },

];

function App() {
  const [activeNav, setActiveNav] = useState("Dashboard");

  const [profile, setProfile] = useState(() => {
    return localStorage.getItem("carebridge_profile") || "Student";
  });

  const [completed, setCompleted] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("carebridge_completed") || "[]"
      );
    } catch {
      return [];
    }
  });

  const [showProfile, setShowProfile] = useState(false);
  const [profileInput, setProfileInput] = useState(profile);

  const completedCount = completed.length;
  const totalLessons = lessons.length;

  const overallProgress = Math.round(
    lessons.reduce((sum, lesson) => {
      return (
        sum +
        (completed.includes(lesson.id) ? 100 : lesson.progress)
      );
    }, 0) / totalLessons
  );

  const [competencyAnswers, setCompetencyAnswers] =
    useState(() => loadCompetencyStore().answers);

  useEffect(() => {
    function refreshCompetencyProgress() {
      setCompetencyAnswers(loadCompetencyStore().answers);
    }

    window.addEventListener("carebridge:competency-update", refreshCompetencyProgress);
    window.addEventListener("storage", refreshCompetencyProgress);
    refreshCompetencyProgress();

    return () => {
      window.removeEventListener("carebridge:competency-update", refreshCompetencyProgress);
      window.removeEventListener("storage", refreshCompetencyProgress);
    };
  }, []);

  function saveProfile() {
    if (!profileInput.trim()) return;

    localStorage.setItem(
      "carebridge_profile",
      profileInput.trim()
    );

    setProfile(profileInput.trim());
    setShowProfile(false);
  }

  function completeLesson(id) {
    const updated = completed.includes(id)
      ? completed.filter((item) => item !== id)
      : [...completed, id];

    setCompleted(updated);

    localStorage.setItem(
      "carebridge_completed",
      JSON.stringify(updated)
    );
  }

  function navigateTo(destination) {
    setActiveNav(destination);
    window.scrollTo(0, 0);
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">

      {/* ============================= */}
      {/* DESKTOP SIDEBAR */}
      {/* ============================= */}

      <aside className="hidden md:flex fixed left-0 top-0 h-screen w-64 bg-white border-r border-slate-200 flex-col p-6 z-30">

        <div className="flex items-center gap-3 mb-10">
          <div className="bg-blue-600 text-white rounded-xl w-11 h-11 flex items-center justify-center text-2xl font-bold">
            C
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-800">
              CareBridge
            </h1>

            <p className="text-xs text-slate-400">
              Student Edition
            </p>
          </div>
        </div>

        <p className="text-xs uppercase tracking-wider text-slate-400 font-semibold mb-4">
          Learning Menu
        </p>

        <nav className="space-y-2">
          {navItems.map((item) => (
            <button
              key={item.label}
              onClick={() => navigateTo(item.label)}
              className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium transition ${
                activeNav === item.label
                  ? "bg-blue-50 text-blue-600"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              <span className="text-xl">
                {item.icon}
              </span>

              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto bg-teal-50 rounded-2xl p-4">
          <p className="font-semibold text-teal-800 text-sm">
            Keep learning!
          </p>

          <p className="text-xs text-teal-700 mt-1">
            Every skill you practice brings you closer
            to becoming a competent caregiver.
          </p>
        </div>
      </aside>

      {/* ============================= */}
      {/* MAIN CONTENT */}
      {/* ============================= */}

      <main className="md:ml-64 pb-24 md:pb-8">

        {/* HEADER */}

        <header className="bg-white border-b border-slate-200 px-5 md:px-10 py-4 flex items-center justify-between sticky top-0 z-20">

          <div className="flex items-center gap-3 md:hidden">
            <div className="bg-blue-600 text-white rounded-lg w-9 h-9 flex items-center justify-center font-bold">
              C
            </div>

            <h1 className="font-bold text-lg">
              CareBridge
            </h1>
          </div>

          <div className="hidden md:block">
            <p className="text-sm text-slate-400">
              Student Learning Portal
            </p>

            <h2 className="font-semibold">
              {activeNav === "Dashboard"
                ? "Your Learning Dashboard"
                : activeNav}
            </h2>
          </div>

          <button
            onClick={() => {
              setProfileInput(profile);
              setShowProfile(true);
            }}
            className="flex items-center gap-3 hover:bg-slate-50 p-2 rounded-xl"
          >
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold">
                {profile}
              </p>

              <p className="text-xs text-slate-400">
                Student Caregiver
              </p>
            </div>

            <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
              {profile.charAt(0).toUpperCase()}
            </div>
          </button>
        </header>

        {/* ============================= */}
        {/* DASHBOARD PAGE */}
        {/* ============================= */}

        {activeNav === "Dashboard" && (
          <div className="p-5 md:p-10 max-w-7xl mx-auto space-y-8">

            {/* WELCOME */}

            <section>
              <p className="text-blue-600 font-medium text-sm">
                Welcome back 👋
              </p>

              <h2 className="text-2xl md:text-3xl font-bold mt-1">
                Hello, {profile}!
              </h2>

              <p className="text-slate-500 mt-2 text-sm">
                Ready to improve your caregiving skills today?
              </p>
            </section>

            {/* PROGRESS OVERVIEW */}

            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

              <div className="bg-blue-600 text-white rounded-2xl p-6">
                <p className="text-blue-100 text-sm">
                  Overall Learning Progress
                </p>

                <div className="flex justify-between items-center mt-4">
                  <h3 className="text-4xl font-bold">
                    {overallProgress}%
                  </h3>

                  <span className="text-3xl">🎯</span>
                </div>

                <div className="h-2 bg-blue-400 rounded-full mt-4 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full"
                    style={{
                      width: `${overallProgress}%`,
                    }}
                  />
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                <p className="text-slate-500 text-sm">
                  Completed Lessons
                </p>

                <h3 className="text-4xl font-bold text-slate-800 mt-4">
                  {completedCount}

                  <span className="text-lg text-slate-400">
                    / {totalLessons}
                  </span>
                </h3>

                <p className="text-xs text-teal-600 mt-4">
                  Keep up your progress!
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:col-span-2 lg:col-span-1">
                <p className="text-slate-500 text-sm">
                  Available Practice Activities
                </p>

                <h3 className="text-4xl font-bold text-slate-800 mt-4">
                  {practices.length}
                </h3>

                <p className="text-xs text-blue-600 mt-4">
                  Continue developing your skills
                </p>
              </div>
            </section>

            {/* CONTINUE LEARNING */}

            <section>
              <div className="flex justify-between items-center mb-4">

                <div>
                  <h3 className="text-lg font-bold">
                    Continue Learning
                  </h3>

                  <p className="text-sm text-slate-400">
                    Pick up where you left off
                  </p>
                </div>

                <button
                  onClick={() => navigateTo("Learning")}
                  className="text-blue-600 text-sm font-semibold"
                >
                  View all →
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {lessons.map((lesson) => {
                  const isComplete = completed.includes(
                    lesson.id
                  );

                  const progress = isComplete
                    ? 100
                    : lesson.progress;

                  return (
                    <div
                      key={lesson.id}
                      className="bg-white border border-slate-200 rounded-2xl p-5"
                    >
                      <div className="flex gap-4">

                        <div
                          className={`${lesson.color} w-14 h-14 rounded-xl flex items-center justify-center text-2xl shrink-0`}
                        >
                          {lesson.icon}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-blue-600 font-semibold">
                            {lesson.category}
                          </p>

                          <h4 className="font-bold mt-1">
                            {lesson.title}
                          </h4>

                          <p className="text-xs text-slate-400 mt-1">
                            {lesson.duration}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5">
                        <div className="flex justify-between text-xs mb-2">

                          <span className="text-slate-400">
                            Progress
                          </span>

                          <span className="font-semibold text-slate-700">
                            {progress}%
                          </span>
                        </div>

                        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-teal-500 rounded-full transition-all"
                            style={{
                              width: `${progress}%`,
                            }}
                          />
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          completeLesson(lesson.id)
                        }
                        className="w-full mt-4 bg-blue-50 text-blue-700 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-100 transition"
                      >
                        {isComplete
                          ? "Mark as incomplete"
                          : "Continue Learning"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* DAILY PRACTICE */}

            <section>
              <div className="mb-4">
                <h3 className="text-lg font-bold">
                  Daily Practice
                </h3>

                <p className="text-sm text-slate-400">
                  Strengthen your practical caregiving skills
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">

                {practices.map((practice) => (
                  <div
                    key={practice.title}
                    className="p-4 flex items-center gap-4"
                  >
                    <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center text-2xl shrink-0">
                      {practice.icon}
                    </div>

                    <div className="flex-1">
                      <h4 className="font-semibold text-sm">
                        {practice.title}
                      </h4>

                      <p className="text-xs text-slate-400 mt-1">
                        {practice.type}
                      </p>
                    </div>

                    <button
                      onClick={() => navigateTo("Practice")}
                      className="text-blue-600 font-semibold text-sm"
                    >
                      Start →
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* QUICK ACCESS */}

            <section>
              <h3 className="text-lg font-bold mb-4">
                Quick Access
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">

                {[
                  ["📖", "Study Materials", "Learning"],
                  ["📝", "Practice Quiz", "Assessment"],
                  ["🎯", "Skills Practice", "Practice"],
                  ["📊", "My Progress", "My Progress"],
                ].map(([icon, label, destination]) => (
                  <button
                    key={label}
                    onClick={() => navigateTo(destination)}
                    className="bg-white border border-slate-200 rounded-2xl p-4 text-left hover:border-blue-300 hover:shadow-sm transition"
                  >
                    <span className="text-2xl">
                      {icon}
                    </span>

                    <p className="text-sm font-semibold mt-3">
                      {label}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ============================= */}
        {/* SKILLS PRACTICE PAGE */}
        {/* ============================= */}

        <div hidden={activeNav !== "Practice"}>
          <SkillsPractice />
        </div>

        <div hidden={activeNav !== "Patient Cases"}>
           <PatientCases />
        </div>
        <div hidden={activeNav !== "Mock Assessment"}>
           <MockAssessment />
        </div>
        <div hidden={activeNav !== "Self-Assessment"}>
          <SelfAssessment onNavigate={navigateTo} />
        </div>

        {/* ============================= */}
        {/* LEARNING PAGE */}
        {/* ============================= */}

        {activeNav === "Learning" && (
          <div className="p-5 md:p-10">
            <h1 className="text-2xl font-bold">
              Learning Materials
            </h1>

            <p className="text-slate-500 mt-2">
              This module is currently under development.
            </p>
          </div>
        )}

        {/* ============================= */}
        {/* ASSESSMENT PAGE */}
        {/* ============================= */}

        {activeNav === "Assessment" && (
          <div className="p-5 md:p-10">
            <h1 className="text-2xl font-bold">
              Assessment
            </h1>

            <p className="text-slate-500 mt-2">
              Written quizzes and mock examinations will
              be available here.
            </p>

            <button
              onClick={() => navigateTo("Practice")}
              className="mt-5 bg-blue-600 text-white px-5 py-3 rounded-lg"
            >
              Open Skills Assessment
            </button>
          </div>
        )}

        {/* ============================= */}
        {/* MY PROGRESS PAGE */}
        {/* ============================= */}

        {activeNav === "My Progress" && (
          <div className="p-5 md:p-10">
            <h1 className="text-2xl font-bold">
              My Progress
            </h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">

              <div className="bg-white border rounded-xl p-5">
                <p className="text-slate-500">
                  Overall Learning Progress
                </p>

                <h2 className="text-3xl font-bold mt-2">
                  {overallProgress}%
                </h2>
              </div>

              <div className="bg-white border rounded-xl p-5">
                <p className="text-slate-500">
                  Completed Lessons
                </p>

                <h2 className="text-3xl font-bold mt-2">
                  {completedCount} / {totalLessons}
                </h2>
              </div>
            </div>
            <section className="mt-6 space-y-4">
              <h2 className="text-xl font-bold">TESDA Competency Readiness</h2>
              <ProgressSummary progress={getOverallProgress(competencyAnswers)} />
              <UnitSummary answers={competencyAnswers} />
              <button
                className="bg-blue-600 text-white rounded-lg px-4 py-2"
                onClick={() => navigateTo("Self-Assessment")}
              >
                Continue Self-Assessment
              </button>
            </section>
          </div>
        )}



      </main>

      {/* ============================= */}
      {/* MOBILE BOTTOM NAVIGATION */}
      {/* ============================= */}

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-40 px-2 py-2 safe-area-bottom">

        <div className="flex justify-around">

          {navItems.map((item) => (
            <button
              key={item.label}
              onClick={() => navigateTo(item.label)}
              className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg text-xs ${
                activeNav === item.label
                  ? "text-blue-600"
                  : "text-slate-400"
              }`}
            >
              <span className="text-xl">
                {item.icon}
              </span>

              <span className="font-medium">
                {item.label === "My Progress"
                  ? "Progress"
                  : item.label}
              </span>
            </button>
          ))}

        </div>
      </nav>

      {/* ============================= */}
      {/* LOCAL PROFILE EDITOR */}
      {/* ============================= */}

      {showProfile && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl p-6 w-full max-w-sm">

            <h3 className="text-xl font-bold">
              Your Local Profile
            </h3>

            <p className="text-sm text-slate-400 mt-2">
              Update your student display name.
            </p>

            <input
              value={profileInput}
              onChange={(e) =>
                setProfileInput(e.target.value)
              }
              className="w-full border border-slate-200 rounded-xl p-3 mt-5 outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your name"
            />

            <div className="flex gap-3 mt-5">

              <button
                onClick={() => setShowProfile(false)}
                className="flex-1 bg-slate-100 rounded-xl py-3 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                onClick={saveProfile}
                className="flex-1 bg-blue-600 text-white rounded-xl py-3 text-sm font-semibold"
              >
                Save Profile
              </button>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
