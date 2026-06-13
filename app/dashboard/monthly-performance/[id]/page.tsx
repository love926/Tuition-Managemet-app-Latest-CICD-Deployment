"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  ArrowLeft, CalendarDays, GraduationCap, Activity, 
  Trophy, Save, ShieldAlert, CheckCircle2, User, 
  BookOpen, Smile, Award, Zap, X
} from "lucide-react";
import { collection, onSnapshot, addDoc, collectionGroup, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function MonthlyPerformancePage() {
  const params = useParams();
  const router = useRouter();

  const classId = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";

  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [isMonthLocked, setIsMonthLocked] = useState(false);

  // PREMIUM TOAST NOTIFICATION STATES
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error" | "warning">("success");

  // Advanced Matrix Options
  const ratingOptions = ["Excellent", "Good", "Average", "Needs Improvement"];
  const homeworkOptions = ["Completed", "Incomplete", "Not Submitted", "No Homework"];
  const participationOptions = ["Active", "Passive", "No Participation"];
  const progressOptions = ["Improving", "Stable", "Slow Progress", "Excellent Progress"];

  // Trigger Premium Custom Notification
  const triggerNotification = (message: string, type: "success" | "error" | "warning" = "success") => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
  };

  // Auto-dismiss notification after 4 seconds
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [showToast]);

  // =========================================
  // CHECK DUPLICATE MONTH ENTRY LOCK
  // =========================================
  useEffect(() => {
    if (!classId || !month || students.length === 0) return;

    const checkExistingReports = async () => {
      try {
        let parentPath = snapshotDocsPathFinder();
        const targetReportsCollectionRef = collection(db, parentPath, "monthlyReports");
        const q = query(targetReportsCollectionRef, where("month", "==", month));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          setIsMonthLocked(true);
        } else {
          setIsMonthLocked(false);
        }
      } catch (err) {
        console.error("Error checking existing reports:", err);
      }
    };

    checkExistingReports();
  }, [classId, month, students.length]);

  // =========================================
  // LIVE FIREBASE REALTIME SYNC
  // =========================================
  useEffect(() => {
    if (!classId) return;

    let unsubscribeStudents: () => void = () => {};
    let unsubscribeAttendance: () => void = () => {};

    const syncLivePerformanceData = async () => {
      try {
        const studentsQuery = collectionGroup(db, "students");
        const attendanceQuery = collectionGroup(db, "attendance");

        unsubscribeStudents = onSnapshot(studentsQuery, (studentSnapshot) => {
          unsubscribeAttendance = onSnapshot(attendanceQuery, (attendanceSnapshot) => {
            
            const filteredStudents = studentSnapshot.docs
              .filter((doc) => doc.ref.path.includes(`/classes/${classId}/students/`))
              .map((doc) => ({
                id: doc.id,
                ...doc.data(),
              }));

            const sortedStudents = filteredStudents.sort((a: any, b: any) => {
              const rollA = parseInt(a.rollNumber) || 0;
              const rollB = parseInt(b.rollNumber) || 0;
              return rollA - rollB;
            });

            const finalizedData = sortedStudents.map((studentDoc: any, index) => {
              const studentAttendanceRecords = attendanceSnapshot.docs.filter((attendanceDoc) => {
                const data = attendanceDoc.data();
                return (
                  attendanceDoc.ref.path.includes(`/classes/${classId}/attendance/`) &&
                  data.studentId === studentDoc.id
                );
              });

              const totalDays = studentAttendanceRecords.length;
              const presentDays = studentAttendanceRecords.filter(
                (doc) => doc.data().status === "Present"
              ).length;

              const attendancePercentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 100;

              return {
                id: studentDoc.id,
                teacherId: studentDoc.teacherId || "",
                rank: index + 1,
                fullName: studentDoc.fullName || "Unnamed Student",
                rollNumber: studentDoc.rollNumber || "N/A",
                discipline: "Excellent",
                punctuality: "Good",
                homework: "Completed",
                behavior: "Excellent",
                participation: "Active",
                learningProgress: "Improving",
                remarks: "",
                attendance: `${attendancePercentage}%`,
                quiz: `${studentDoc.quizMarks || 0}%`,
              };
            });

            setStudents(finalizedData);
          });
        });
      } catch (err) {
        console.error("Firestore sync failed:", err);
      }
    };

    syncLivePerformanceData();

    return () => {
      if (unsubscribeStudents) unsubscribeStudents();
      if (unsubscribeAttendance) unsubscribeAttendance();
    };
  }, [classId]);

  const updateField = (studentId: string, field: string, value: string) => {
    setStudents((prev) =>
      prev.map((student) =>
        student.id === studentId ? { ...student, [field]: value } : student
      )
    );
  };

  const snapshotDocsPathFinder = () => {
    try {
      return `teachers/${students[0]?.teacherId || "P0ftJwpbMOT0ipuWogqJbUSNz3L2"}/classes/${classId}`;
    } catch {
      return `classes/${classId}`;
    }
  };

  // =========================================
  // SAVE REPORTS & AUTO-MONTH ROLLOVER
  // =========================================
  const saveReports = async () => {
    if (isMonthLocked) {
      triggerNotification("🚫 Reports for this month are already saved and locked!", "warning");
      return;
    }

    try {
      setLoading(true);
      let parentPath = snapshotDocsPathFinder();
      const targetReportsCollectionRef = collection(db, parentPath, "monthlyReports");

      for (const student of students) {
        await addDoc(targetReportsCollectionRef, {
          studentId: student.id,
          studentName: student.fullName,
          rollNumber: student.rollNumber,
          discipline: student.discipline,
          punctuality: student.punctuality,
          homework: student.homework,
          behavior: student.behavior,
          participation: student.participation,
          learningProgress: student.learningProgress,
          attendance: student.attendance,
          quiz: student.quiz,
          remarks: student.remarks || "No Remarks",
          month,
          createdAt: Date.now(),
        });
      }

      // Dynamic Toast Success Notification triggered beautifully!
      triggerNotification("🚀 Monthly Performance Reports Saved Successfully!", "success");

      // Automatic rollover to the next month logic
      const [currentYear, currentMonth] = month.split("-").map(Number);
      let nextMonth = currentMonth + 1;
      let nextYear = currentYear;
      if (nextMonth > 12) {
        nextMonth = 1;
        nextYear += 1;
      }
      const nextMonthString = `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
      setMonth(nextMonthString);
      setIsMonthLocked(false);

    } catch (error) {
      console.error(error);
      triggerNotification("🚫 Saving Failed! Please check engine logs.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 overflow-x-hidden relative pb-32 font-sans antialiased selection:bg-blue-500 selection:text-white">
      
      {/* PREMIUM APP-STYLE TOAST ALERT OVERLAY */}
      <div 
        className={`fixed top-6 right-6 z-[9999] flex items-center gap-3 max-w-md w-full bg-white border rounded-2xl p-4 shadow-xl shadow-slate-200/80 transition-all duration-300 transform ${
          showToast ? "translate-y-0 opacity-100 scale-100" : "-translate-y-4 opacity-0 scale-95 pointer-events-none"
        }`}
      >
        <div className={`p-2.5 rounded-xl shrink-0 ${
          toastType === "success" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" :
          toastType === "warning" ? "bg-amber-50 text-amber-600 border border-amber-100" :
          "bg-rose-50 text-rose-600 border border-rose-100"
        }`}>
          {toastType === "success" && <CheckCircle2 size={20} />}
          {toastType === "warning" && <ShieldAlert size={20} />}
          {toastType === "error" && <ShieldAlert size={20} />}
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-black text-slate-950">System Broadcast</h4>
          <p className="text-xs font-semibold text-slate-600 mt-0.5">{toastMessage}</p>
        </div>
        <button 
          onClick={() => setShowToast(false)} 
          className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* PREMIUM TOP STICKY HEADER BAR */}
      <div className="sticky top-0 z-50 backdrop-blur-md bg-white/90 border-b border-slate-200 px-4 md:px-8 py-4 md:py-5 shadow-sm transition-all">
        <div className="max-w-7xl mx-auto flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-3 rounded-2xl bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-all transform active:scale-95"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">
                Monthly Performance Reports
              </h1>
              <p className="text-xs md:text-sm text-slate-500 font-medium mt-0.5">Divisional Public School Premium System</p>
            </div>
          </div>

          {/* MONTH SELECTOR WITH LIVE DYNAMIC BADGE */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {isMonthLocked && (
              <div className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 text-xs font-bold animate-pulse">
                <ShieldAlert size={14} /> Month Records Locked
              </div>
            )}
            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 shadow-inner focus-within:border-blue-500 focus-within:bg-white transition-all">
              <CalendarDays size={18} className="text-blue-500 shrink-0" />
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="bg-transparent outline-none text-sm md:text-base font-bold text-slate-800 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* STATS ANALYTICS PLATFORM SUMMARY */}
      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 px-4 md:px-8 mt-8">
        <div className="rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 p-5 shadow-md shadow-blue-500/10 transform hover:-translate-y-0.5 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-blue-100 text-xs font-bold uppercase tracking-wider">Students Matrix Loaded</p>
            <GraduationCap size={22} className="text-blue-100" />
          </div>
          <h2 className="text-3xl md:text-4xl font-black mt-3 text-white">{students.length} <span className="text-xs font-normal text-blue-200">Profiles Sync</span></h2>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Engine Connection</p>
            <Activity size={18} className="text-emerald-500" />
          </div>
          <div className="flex items-center gap-2 mt-4">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-lg md:text-xl font-black text-emerald-600 tracking-wide">LIVE SNAPSHOT</span>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider">Current Month Lock State</p>
            <Trophy size={20} className="text-amber-500" />
          </div>
          <h2 className="text-2xl md:text-3xl font-black mt-2 text-slate-800">
            {isMonthLocked ? "COMPLETED" : "READY TO SAVE"}
          </h2>
        </div>
      </div>

      {/* MATRIX DISPATCH FLOW GRID */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 mt-8 space-y-6 md:space-y-8">
        {students.length === 0 ? (
          <div className="rounded-2xl bg-white border border-slate-200 border-dashed p-16 text-center text-slate-400 font-medium shadow-sm">
            No dynamic student profiles sync detected for this live instance session tracker.
          </div>
        ) : (
          students.map((student, index) => (
            <div
              key={student.id}
              className={`rounded-2xl bg-white border shadow-sm transition-all duration-200 overflow-hidden ${
                isMonthLocked ? "border-slate-200 opacity-80" : "border-slate-200 hover:border-slate-300 hover:shadow"
              }`}
            >
              {/* STUDENT MAIN PROFILE CARD HEADER */}
              <div className="bg-slate-50/70 px-4 py-4 md:px-6 md:py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative shrink-0">
                    <img
                      src={`https://api.dicebear.com/7.x/initials/svg?seed=${student.fullName}`}
                      className="w-12 h-12 md:w-14 h-14 rounded-xl bg-white border border-slate-200 p-0.5 object-cover"
                      alt={student.fullName}
                    />
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-slate-900 flex items-center justify-center font-bold text-[10px] text-white border border-white">
                      {index + 1}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base md:text-lg font-black text-slate-900 tracking-tight">{student.fullName}</h3>
                    <p className="text-xs font-bold text-slate-500 mt-0.5">Roll Number: {student.rollNumber}</p>
                  </div>
                </div>

                {/* CURRENT SNAPSHOT METRICS */}
                <div className="flex items-center gap-2 self-start sm:self-center">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200 shadow-2xs">
                    Attendance: {student.attendance}
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold border border-blue-200 shadow-2xs">
                    Avg Quiz: {student.quiz}
                  </span>
                </div>
              </div>

              {/* COLORED BANDS MATRICES INPUTS */}
              <div className="p-4 md:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
                
                {/* DISCIPLINE - GREEN BAND */}
                <div className="bg-slate-50/50 rounded-xl border border-slate-200/80 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500/20 transition-all">
                  <div className="h-1 w-full bg-emerald-500" />
                  <div className="p-3 space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <ShieldAlert size={12} className="text-emerald-500" /> Discipline Status
                    </label>
                    <select
                      disabled={isMonthLocked}
                      value={student.discipline}
                      onChange={(e) => updateField(student.id, "discipline", e.target.value)}
                      className="w-full bg-white text-emerald-600 border border-slate-200 rounded-lg px-2.5 py-2 text-xs md:text-sm font-bold outline-none cursor-pointer"
                    >
                      {ratingOptions.map((opt) => (
                        <option key={opt} value={opt} className="text-slate-800 bg-white">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* PUNCTUALITY - BLUE BAND */}
                <div className="bg-slate-50/50 rounded-xl border border-slate-200/80 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
                  <div className="h-1 w-full bg-blue-500" />
                  <div className="p-3 space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Zap size={12} className="text-blue-500" /> Punctuality Index
                    </label>
                    <select
                      disabled={isMonthLocked}
                      value={student.punctuality}
                      onChange={(e) => updateField(student.id, "punctuality", e.target.value)}
                      className="w-full bg-white text-blue-600 border border-slate-200 rounded-lg px-2.5 py-2 text-xs md:text-sm font-bold outline-none cursor-pointer"
                    >
                      {ratingOptions.map((opt) => (
                        <option key={opt} value={opt} className="text-slate-800 bg-white">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* HOMEWORK - ORANGE BAND */}
                <div className="bg-slate-50/50 rounded-xl border border-slate-200/80 overflow-hidden focus-within:ring-2 focus-within:ring-orange-500/20 transition-all">
                  <div className="h-1 w-full bg-orange-500" />
                  <div className="p-3 space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <BookOpen size={12} className="text-orange-500" /> Homework Track
                    </label>
                    <select
                      disabled={isMonthLocked}
                      value={student.homework}
                      onChange={(e) => updateField(student.id, "homework", e.target.value)}
                      className="w-full bg-white text-orange-600 border border-slate-200 rounded-lg px-2.5 py-2 text-xs md:text-sm font-bold outline-none cursor-pointer"
                    >
                      {homeworkOptions.map((opt) => (
                        <option key={opt} value={opt} className="text-slate-800 bg-white">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* BEHAVIOR - DEEP GREEN BAND */}
                <div className="bg-slate-50/50 rounded-xl border border-slate-200/80 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-600/20 transition-all">
                  <div className="h-1 w-full bg-emerald-600" />
                  <div className="p-3 space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Smile size={12} className="text-emerald-600" /> Behavior / Conduct
                    </label>
                    <select
                      disabled={isMonthLocked}
                      value={student.behavior}
                      onChange={(e) => updateField(student.id, "behavior", e.target.value)}
                      className="w-full bg-white text-emerald-700 border border-slate-200 rounded-lg px-2.5 py-2 text-xs md:text-sm font-bold outline-none cursor-pointer"
                    >
                      {ratingOptions.map((opt) => (
                        <option key={opt} value={opt} className="text-slate-800 bg-white">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* PARTICIPATION - PURPLE BAND */}
                <div className="bg-slate-50/50 rounded-xl border border-slate-200/80 overflow-hidden focus-within:ring-2 focus-within:ring-purple-500/20 transition-all">
                  <div className="h-1 w-full bg-purple-500" />
                  <div className="p-3 space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <User size={12} className="text-purple-500" /> Class Engagement
                    </label>
                    <select
                      disabled={isMonthLocked}
                      value={student.participation}
                      onChange={(e) => updateField(student.id, "participation", e.target.value)}
                      className="w-full bg-white text-purple-600 border border-slate-200 rounded-lg px-2.5 py-2 text-xs md:text-sm font-bold outline-none cursor-pointer"
                    >
                      {participationOptions.map((opt) => (
                        <option key={opt} value={opt} className="text-slate-800 bg-white">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* LEARNING PROGRESS - SKY BLUE BAND */}
                <div className="bg-slate-50/50 rounded-xl border border-slate-200/80 overflow-hidden focus-within:ring-2 focus-within:ring-sky-500/20 transition-all">
                  <div className="h-1 w-full bg-sky-400" />
                  <div className="p-3 space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Award size={12} className="text-sky-500" /> Learning Progress
                    </label>
                    <select
                      disabled={isMonthLocked}
                      value={student.learningProgress}
                      onChange={(e) => updateField(student.id, "learningProgress", e.target.value)}
                      className="w-full bg-white text-sky-600 border border-slate-200 rounded-lg px-2.5 py-2 text-xs md:text-sm font-bold outline-none cursor-pointer"
                    >
                      {progressOptions.map((opt) => (
                        <option key={opt} value={opt} className="text-slate-800 bg-white">{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

              </div>

              {/* REMARKS DYNAMIC TEXT FEEDBACK AREA */}
              <div className="px-4 pb-5 md:px-6 md:pb-6">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Teacher Remarks / Notes</label>
                  <input
                    type="text"
                    disabled={isMonthLocked}
                    placeholder="Enter customized monthly remarks profile notes here..."
                    value={student.remarks}
                    onChange={(e) => updateField(student.id, "remarks", e.target.value)}
                    className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-4 text-xs md:text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-slate-400 focus:bg-white transition-all"
                  />
                </div>
              </div>

            </div>
          ))
        )}

        {/* BOTTOM ACTION TRIGGER DISPATCH SAVE REPORTS */}
        {students.length > 0 && (
          <div className="pt-4">
            <button
              onClick={saveReports}
              disabled={loading || isMonthLocked}
              className={`w-full py-4 rounded-xl text-base font-black transition-all flex items-center justify-center gap-3 shadow-md transform active:scale-[0.99] ${
                isMonthLocked
                  ? "bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed shadow-none"
                  : "bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white hover:opacity-95 shadow-blue-500/10"
              }`}
            >
              {isMonthLocked ? (
                <>
                  <CheckCircle2 size={18} />
                  Selected Month Logs Saved & Locked
                </>
              ) : loading ? (
                "Processing & Syncing Records..."
              ) : (
                <>
                  <Save size={18} />
                  Save All Monthly Reports
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
