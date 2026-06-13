"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, BookOpen, Sparkles, Trophy, Users, Pencil, Activity, Save, HelpCircle, CheckCircle2, XCircle } from "lucide-react";
import { collection, onSnapshot, addDoc, collectionGroup } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { motion, AnimatePresence } from "framer-motion";

// =========================================
// TYPESCRIPT TYPES DEFINITION
// =========================================
interface Student {
  id: string;
  fullName?: string;
  rollNumber?: string | number;
  image?: string;
  teacherId?: string;
  marks?: string | number;
  [key: string]: any;
}

export default function QuizPage() {
  const params = useParams();
  const router = useRouter();

  // Enforce string type safely
  const classId = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";

  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [quizTitle, setQuizTitle] = useState("");
  const [totalMarks, setTotalMarks] = useState(10);
  
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  // NEW: Premium Reusable Modal States
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isFinalLogConfirmed, setIsFinalLogConfirmed] = useState(false);

  // NEW: Success/Error Toast Feedback State
  const [feedbackModal, setFeedbackModal] = useState<{
    show: boolean;
    type: "success" | "error";
    title: string;
    message: string;
  }>({
    show: false,
    type: "success",
    title: "",
    message: "",
  });

  const triggerFeedback = (type: "success" | "error", title: string, message: string) => {
    setFeedbackModal({ show: true, type, title, message });
  };

  // =========================================
  // LIVE FIREBASE DATA
  // =========================================
  useEffect(() => {
    if (!classId) {
      console.log("Class ID missing... ⏳");
      return;
    }

    let unsubscribe: () => void = () => {};

    const listenToStudents = async () => {
      try {
        console.log("Fetching live quiz roster via collectionGroup for:", classId);
        
        const studentsQuery = collectionGroup(db, "students");
        
        unsubscribe = onSnapshot(studentsQuery, (snapshot) => {
          const fetchedData: Student[] = snapshot.docs
            .filter((doc) => doc.ref.path.includes(`/classes/${classId}/students/`))
            .map((doc) => ({
              id: doc.id,
              ...doc.data(),
              marks: "", // Input buffer initializing
            }));

          const sortedData = fetchedData.sort((a, b) => {
            const rollA = parseInt(String(a.rollNumber || 0)) || 0;
            const rollB = parseInt(String(b.rollNumber || 0)) || 0;
            return rollA - rollB;
          });

          const finalizedData = sortedData.map((student, index) => ({
            ...student,
            rank: index + 1,
          }));

          console.log("Live Quiz Sorted Students Loaded ✅:", finalizedData);
          setStudents(finalizedData);
        }, (error) => {
          console.error("Firebase Snapshot Error:", error);
        });

      } catch (err) {
        console.error("Firestore initialization fail:", err);
      }
    };

    listenToStudents();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [classId]);

  const snapshotDocsPathFinder = () => {
    try {
      return `teachers/${students[0]?.teacherId || "P0ftJwpbMOT0ipuWogqJbUSNz3L2"}/classes/${classId}`;
    } catch {
      return `classes/${classId}`;
    }
  };

  // =========================================
  // UPDATE MARKS
  // =========================================
  const updateMarks = (studentId: string, value: string) => {
    setStudents((prev) =>
      prev.map((student) =>
        student.id === studentId
          ? { ...student, marks: value }
          : student
      )
    );
  };

  // =========================================
  // OPEN CONFIRMATION DYNAMIC OVERLAY
  // =========================================
  const handleOpenConfirmation = () => {
    if (!quizTitle) {
      triggerFeedback("error", "Title Missing", "Please enter a valid Quiz Title before continuing.");
      return;
    }
    setIsFinalLogConfirmed(false);
    setShowConfirmModal(true);
  };

  // =========================================
  // SAVE QUIZ EXECUTION
  // =========================================
  const executeSaveQuiz = async () => {
    try {
      setLoading(true);

      let parentPath = snapshotDocsPathFinder();
      const targetQuizzesCollectionRef = collection(db, parentPath, "quizzes");

      for (const student of students) {
        await addDoc(targetQuizzesCollectionRef, {
          studentId: student.id || "",
          studentName: student.fullName || "",
          rollNumber: student.rollNumber || "",
          marks: Number(student.marks || 0),
          totalMarks: Number(totalMarks),
          percentage: (
            (Number(student.marks || 0) / Number(totalMarks)) *
            100
          ).toFixed(0),
          quizTitle,
          date: selectedDate,
          createdAt: Date.now(),
        });
      }

      triggerFeedback("success", "Quiz Saved Successfully", "All students quiz milestones have been synced smoothly!");
      setQuizTitle("");
      
      setStudents((prev) =>
        prev.map((student) => ({
          ...student,
          marks: "",
        }))
      );

    } catch (error) {
      console.log("Failed to save quiz data parameters:", error);
      triggerFeedback("error", "Failed To Save Quiz", "Something went wrong while connecting with the live tracking node infrastructure.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white relative overflow-x-hidden pb-32">
      {/* BACKGROUND GLOW */}
      <div className="fixed top-[-250px] left-[-150px] w-[320px] md:w-[600px] h-[320px] md:h-[600px] bg-cyan-500/10 blur-[140px] rounded-full pointer-events-none" />
      <div className="fixed bottom-[-250px] right-[-150px] w-[320px] md:w-[600px] h-[320px] md:h-[600px] bg-violet-500/10 blur-[140px] rounded-full pointer-events-none" />

      {/* HEADER */}
      <div className="sticky top-0 z-40 backdrop-blur-3xl bg-[#020617]/80 border-b border-[#1e293b] px-4 md:px-6 py-5 md:py-6">
        {/* TOP */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
          {/* LEFT */}
          <div className="flex items-start sm:items-center gap-3 md:gap-5 min-w-0">
            <button
              onClick={() => router.back()}
              className="min-w-[52px] w-13 h-13 md:w-16 md:h-16 rounded-[22px] md:rounded-[28px] bg-[#0f172a] border border-[#334155] flex items-center justify-center hover:bg-[#1e293b] hover:scale-105 active:scale-95 transition-all"
            >
              <ArrowLeft size={22} className="text-gray-200" />
            </button>

            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl md:text-5xl font-black bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-500 text-transparent bg-clip-text break-words tracking-tight">
                Quiz Management
              </h1>
              <p className="text-[#94a3b8] mt-2 text-sm md:text-lg font-medium">
                Premium Live Quiz Dashboard
              </p>
            </div>
          </div>

          {/* LIVE BADGE */}
          <div className="flex items-center gap-3 px-5 md:px-6 py-4 rounded-2xl bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 text-cyan-400 font-black text-sm md:text-base w-fit shadow-[0_0_30px_rgba(6,182,212,0.15)]">
            <Activity size={18} className="animate-pulse" />
            LIVE DATABASE
          </div>
        </div>

        {/* FORM GRID */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 mt-8 md:mt-10">
          {/* QUIZ TITLE */}
          <div className="space-y-3">
            <label className="text-[#94a3b8] uppercase tracking-wider text-xs md:text-sm font-bold block pl-1">
              Quiz Title
            </label>
            <div className="h-14 md:h-16 bg-[#0f172a] border border-[#334155] rounded-2xl px-4 md:px-5 flex items-center gap-4 focus-within:border-cyan-400 focus-within:ring-4 focus-within:ring-cyan-500/10 transition-all shadow-inner">
              <BookOpen className="text-cyan-400 shrink-0" size={20} />
              <input
                type="text"
                placeholder="Chapter 5 Test"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                className="bg-transparent outline-none w-full text-white text-sm md:text-lg font-semibold placeholder:text-[#475569]"
              />
            </div>
          </div>

          {/* TOTAL MARKS */}
          <div className="space-y-3">
            <label className="text-[#94a3b8] uppercase tracking-wider text-xs md:text-sm font-bold block pl-1">
              Total Marks
            </label>
            <div className="h-14 md:h-16 bg-[#0f172a] border border-[#334155] rounded-2xl px-4 md:px-5 flex items-center gap-4 focus-within:border-cyan-400 focus-within:ring-4 focus-within:ring-cyan-500/10 transition-all shadow-inner">
              <Trophy className="text-amber-400 shrink-0" size={20} />
              <input
                type="number"
                value={totalMarks}
                onChange={(e) => setTotalMarks(Number(e.target.value))}
                className="bg-transparent outline-none w-full text-white text-sm md:text-lg font-semibold"
              />
            </div>
          </div>

          {/* DATE CONTROL */}
          <div className="space-y-3">
            <label className="text-[#94a3b8] uppercase tracking-wider text-xs md:text-sm font-bold block pl-1">
              Quiz Date
            </label>
            <div className="h-14 md:h-16 bg-[#0f172a] border border-[#334155] rounded-2xl px-4 md:px-5 flex items-center gap-4 focus-within:border-cyan-400 focus-within:ring-4 focus-within:ring-cyan-500/10 transition-all shadow-inner">
              <CalendarDays className="text-violet-400 shrink-0" size={20} />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent outline-none w-full text-white text-sm md:text-lg font-semibold"
                style={{ colorScheme: "dark" }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* STATS INFRASTRUCTURE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 px-4 md:px-6 mt-8">
        {/* STUDENTS COUNTER */}
        <div className="rounded-[30px] md:rounded-[40px] bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-700 p-6 md:p-8 shadow-[0_20px_50px_rgba(6,182,212,0.3)] border border-white/10 hover:scale-[1.01] transition-all">
          <Users size={34} className="text-white" />
          <p className="text-white/80 mt-5 text-base md:text-lg font-semibold">Total Logged Students</p>
          <h1 className="text-5xl md:text-7xl font-black mt-2 tracking-tight">{students.length}</h1>
        </div>

        {/* TOTAL MARKS DISPLAY */}
        <div className="rounded-[30px] md:rounded-[40px] bg-gradient-to-br from-[#0f172a] to-[#1e293b] border border-[#334155] p-6 md:p-8 shadow-xl hover:border-slate-500/30 transition-all">
          <Trophy size={34} className="text-amber-400" />
          <p className="text-[#94a3b8] mt-5 text-base md:text-lg font-semibold">Maximum Cap Score</p>
          <h1 className="text-5xl md:text-7xl font-black mt-2 text-amber-400 tracking-tight">{totalMarks}</h1>
        </div>

        {/* DATA CONNECTION STATUS */}
        <div className="rounded-[30px] md:rounded-[40px] bg-gradient-to-br from-[#0f172a] to-[#1e293b] border border-[#334155] p-6 md:p-8 shadow-xl hover:border-slate-500/30 transition-all">
          <Sparkles size={34} className="text-violet-400" />
          <p className="text-[#94a3b8] mt-5 text-base md:text-lg font-semibold">Live System Engine</p>
          <h1 className="text-3xl md:text-5xl font-black mt-4 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-400 tracking-wider">ACTIVE</h1>
        </div>
      </div>

      {/* STUDENTS STREAM SECTION */}
      <div className="px-4 md:px-6 mt-10 space-y-6 md:space-y-8">
        {students.length === 0 ? (
          <div className="rounded-[28px] md:rounded-[40px] bg-[#0f172a] border border-[#334155] border-dashed p-12 text-center text-gray-400 text-sm font-bold">
            No dynamic query profiles linked to this directory track nodes matrix.
          </div>
        ) : (
          students.map((student, index) => (
            <div
              key={student.id}
              className="rounded-[28px] md:rounded-[35px] bg-gradient-to-br from-[#0f172a] to-[#111827] border border-[#1e293b] p-5 md:p-6 shadow-2xl hover:border-cyan-500/30 hover:shadow-cyan-500/5 transition-all duration-300 relative group"
            >
              {/* Card Ring Effect */}
              <div className="absolute inset-0 rounded-[28px] md:rounded-[35px] border border-cyan-400/0 group-hover:border-cyan-400/20 transition-all duration-300 pointer-events-none" />

              <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-6 md:gap-8">
                {/* LEFT DETAILS STACK */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center font-black text-base md:text-lg text-white shadow-md shadow-cyan-500/20">
                    {index + 1}
                  </div>

                  <div className="relative shrink-0">
                    <div className="absolute inset-0 rounded-[24px] bg-cyan-500/10 blur-md pointer-events-none" />
                    <img
                      src={student.image || `https://api.dicebear.com/7.x/adventurer/svg?seed=${student.fullName}`}
                      className="relative w-16 h-16 md:w-20 md:h-20 rounded-[22px] md:rounded-[26px] bg-[#1e293b] object-cover border-2 border-slate-700 shadow-inner"
                      alt={student.fullName}
                    />
                  </div>

                  <div className="min-w-0">
                    <h1 className="text-xl md:text-2xl font-black text-white tracking-wide break-words">
                      {student.fullName}
                    </h1>
                    <p className="text-cyan-400/80 mt-1.5 text-xs md:text-sm font-bold uppercase tracking-wider bg-cyan-950/40 border border-cyan-800/30 px-3 py-1 rounded-full w-fit">
                      Roll # {student.rollNumber || "N/A"}
                    </p>
                  </div>
                </div>

                {/* FIXED INTERACTIVE MARKS INPUT HANDLER */}
                <div className="space-y-2 w-full xl:w-auto relative z-10">
                  <label className="text-[#94a3b8] uppercase tracking-wider text-xs font-bold block pl-1">
                    Acquired Marks
                  </label>
                  <div className="flex items-center gap-3">
                    {/* Fixed focus block */}
                    <div className="h-14 w-full sm:w-44 bg-[#020617] border border-[#334155] rounded-xl px-4 flex items-center gap-3 focus-within:border-cyan-400 focus-within:ring-4 focus-within:ring-cyan-500/20 transition-all shadow-inner">
                      <Pencil size={16} className="text-cyan-400 shrink-0" />
                      <input
                        type="number"
                        placeholder="0"
                        value={student.marks}
                        onChange={(e) => updateMarks(student.id, e.target.value)}
                        className="bg-transparent outline-none w-full text-lg md:text-xl font-black text-cyan-300 placeholder:text-[#334155] relative z-20 cursor-text"
                      />
                    </div>
                    <div className="h-14 px-5 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center font-black text-violet-300 text-base md:text-lg w-fit shrink-0">
                      / {totalMarks}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}

        {/* ACTIONS TRIGGER STRIP */}
        {students.length > 0 && (
          <button
            onClick={handleOpenConfirmation}
            disabled={loading}
            className="w-full mt-12 py-5 md:py-6 rounded-[24px] md:rounded-[32px] bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-600 text-white text-lg md:text-2xl font-black shadow-[0_15px_40px_rgba(6,182,212,0.3)] hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-3"
          >
            <Save size={22} />
            {loading ? "Processing Dynamic Engine..." : "Save Quiz Report"}
          </button>
        )}
      </div>

      {/* =========================================
          REUSABLE QUIZ NOTIFICATION MODAL
         ========================================= */}
      <AnimatePresence>
        {showConfirmModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-[#0f172a] border border-slate-800 w-full max-w-md rounded-[32px] p-6 shadow-2xl relative overflow-hidden"
            >
              {/* Premium Accent Header Glow */}
              <div className="absolute top-0 left-0 right-0 h-[4px] bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500" />

              {/* Header */}
              <div className="flex items-center gap-4 mb-6 mt-2">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30 flex items-center justify-center text-xl text-cyan-400 shadow-inner">
                  🛡️
                </div>
                <div>
                  <h2 className="font-black text-xl text-white tracking-wide">
                    Quiz Verification
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Review specifications parameters before staging log
                  </p>
                </div>
              </div>

              {/* Details Metrics */}
              <div className="space-y-3 mb-6">
                <div className="bg-[#070a13] border border-slate-900 rounded-2xl p-4 flex justify-between items-center shadow-inner">
                  <span className="text-slate-400 text-sm font-semibold">Active Quiz Title</span>
                  <span className="font-bold text-cyan-400 text-sm max-w-[200px] truncate">{quizTitle}</span>
                </div>

                <div className="bg-[#070a13] border border-slate-900 rounded-2xl p-4 flex justify-between items-center shadow-inner">
                  <span className="text-slate-400 text-sm font-semibold">Target Staging Date</span>
                  <span className="font-bold text-white text-sm">{selectedDate}</span>
                </div>
              </div>

              {/* General Counters */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-cyan-950/20 border border-cyan-500/20 rounded-2xl p-4 text-center shadow-md">
                  <p className="text-xs font-black text-cyan-400 tracking-wider uppercase">
                    Total Enrolled
                  </p>
                  <h1 className="text-4xl font-black text-white mt-1">
                    {students.length}
                  </h1>
                </div>

                <div className="bg-violet-950/20 border border-violet-500/20 rounded-2xl p-4 text-center shadow-md">
                  <p className="text-xs font-black text-violet-400 tracking-wider uppercase">
                    Max Out Score
                  </p>
                  <h1 className="text-4xl font-black text-white mt-1">
                    {totalMarks}
                  </h1>
                </div>
              </div>

              {/* Checkbox Toggle Confirmation */}
              <label
                className="flex items-center gap-3.5 border border-slate-800 bg-[#070a13]/50 rounded-2xl p-4 cursor-pointer mb-6 select-none hover:bg-slate-900/40 transition-all duration-200"
              >
                <input
                  type="checkbox"
                  checked={isFinalLogConfirmed}
                  onChange={() => setIsFinalLogConfirmed(!isFinalLogConfirmed)}
                  className="w-5 h-5 accent-cyan-500 rounded cursor-pointer shrink-0"
                />
                <div>
                  <p className="font-bold text-sm text-white">
                    I confirm this score log is correct
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Verify metrics configuration before cloud entry
                  </p>
                </div>
              </label>

              {/* Action Buttons layout */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setShowConfirmModal(false)}
                  className="py-3.5 rounded-xl border border-slate-800 font-bold text-slate-300 hover:bg-slate-900 hover:text-white active:scale-95 transition-all text-sm"
                >
                  Dismiss
                </button>

                <button
                  disabled={!isFinalLogConfirmed}
                  onClick={() => {
                    executeSaveQuiz();
                    setShowConfirmModal(false);
                  }}
                  className={`py-3.5 rounded-xl font-bold text-white text-sm transition-all active:scale-95 shadow-md ${
                    isFinalLogConfirmed
                      ? "bg-gradient-to-r from-cyan-500 to-blue-600 hover:opacity-95 shadow-cyan-500/10"
                      : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-900"
                  }`}
                >
                  Verify & Push
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =========================================
          DYNAMIC FEEDBACK SUCCESS/ERROR OVERLAY
         ========================================= */}
      <AnimatePresence>
        {feedbackModal.show && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-[#0f172a] border border-slate-800 rounded-[28px] p-6 text-center shadow-2xl relative overflow-hidden"
            >
              <div
                className={`absolute top-0 left-0 right-0 h-[4px] ${
                  feedbackModal.type === "success" ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />

              <div className="flex justify-center mb-4 mt-2">
                {feedbackModal.type === "success" ? (
                  <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-2xl border border-emerald-500/20 shadow-inner">
                    <CheckCircle2 size={32} />
                  </div>
                ) : (
                  <div className="p-3 bg-rose-500/10 text-rose-400 rounded-2xl border border-rose-500/20 shadow-inner">
                    <XCircle size={32} />
                  </div>
                )}
              </div>

              <h3 className="text-xl font-black text-white tracking-wide mb-1.5">
                {feedbackModal.title}
              </h3>
              <p className="text-slate-400 text-xs sm:text-sm leading-relaxed mb-6 px-1">
                {feedbackModal.message}
              </p>

              <button
                onClick={() => setFeedbackModal((prev) => ({ ...prev, show: false }))}
                className={`w-full py-3.5 rounded-xl font-bold text-sm text-white tracking-wide shadow-md transition-all active:scale-98 ${
                  feedbackModal.type === "success"
                    ? "bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/10"
                    : "bg-gradient-to-r from-rose-500 to-red-600 shadow-rose-500/10"
                }`}
              >
                {feedbackModal.type === "success" ? "Acha, Got It" : "Dismiss"}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
