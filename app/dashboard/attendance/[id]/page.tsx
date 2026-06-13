"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, XCircle, CalendarDays, Users } from "lucide-react";
import { collectionGroup, getDocs, addDoc, collection } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { motion, AnimatePresence } from "framer-motion";

export default function AttendanceClassPage() {
  const router = useRouter();
  const params = useParams();
  
  const classId = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";

  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // DATE STATE
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );

  // NEW: REUSABLE ATTENDANCE NOTIFICATION MODAL STATES
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [confirmAttendance, setConfirmAttendance] = useState(false);

  // PREMIUM MODAL STATE
  const [modal, setModal] = useState<{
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

  const showPopup = (type: "success" | "error", title: string, message: string) => {
    setModal({ show: true, type, title, message });
  };

  // NEW: MODAL TOGGLE LOGIC
  const openAttendanceModal = () => {
    setConfirmAttendance(false);
    setShowAttendanceModal(true);
  };

  const closeAttendanceModal = () => {
    setShowAttendanceModal(false);
  };

  // FETCH STUDENTS
  useEffect(() => {
    const getStudents = async () => {
      if (!classId) {
        console.log("Class ID missing or loading from params... ⏳");
        return;
      }

      try {
        console.log("Fetching students using collectionGroup for Class ID:", classId);
        const snapshot = await getDocs(collectionGroup(db, "students"));

        if (snapshot.empty) {
          console.log("No students found in any sub-collection.");
          setStudents([]);
          return;
        }

        const data = snapshot.docs
          .filter((doc) => doc.ref.path.includes(`/classes/${classId}/students/`))
          .map((doc) => ({
            id: doc.id,
            ...doc.data(),
            attendanceStatus: true,
          }))
          .sort((a: any, b: any) => {
            return Number(a.rollNumber || 0) - Number(b.rollNumber || 0);
          });

        console.log("Students Fetched & Sorted Successfully ✅ Data:", data);
        setStudents(data);

      } catch (error) {
        console.error("Fetch Students Error Detail:", error);
      }
    };

    getStudents();
  }, [classId]);

  // TOGGLE ATTENDANCE
  const toggleAttendance = (studentId: string) => {
    setStudents((prev) =>
      prev.map((student) =>
        student.id === studentId
          ? { ...student, attendanceStatus: !student.attendanceStatus }
          : student
      )
    );
  };

  // COUNTS
  const presentCount = students.filter((s) => s.attendanceStatus).length;
  const absentCount = students.filter((s) => !s.attendanceStatus).length;

  // SAVE ATTENDANCE
  const saveAttendance = async () => {
    try {
      if (!classId) {
        showPopup("error", "Class ID Missing", "Class reference identification parameter was missing.");
        return;
      }

      setLoading(true);

      let targetAttendanceCollectionRef;
      
      if (students.length > 0) {
        const sampleDocPath = snapshotDocsPathFinder(); 
        if (sampleDocPath) {
          targetAttendanceCollectionRef = collection(db, sampleDocPath, "attendance");
        }
      }

      if (!targetAttendanceCollectionRef) {
        targetAttendanceCollectionRef = collection(db, "classes", classId, "attendance");
      }

      // CHECK EXISTING ATTENDANCE
      const existingAttendance = await getDocs(targetAttendanceCollectionRef);

      const alreadyExists = existingAttendance.docs.some((docItem: any) => {
        const data = docItem.data();
        return data.date === selectedDate;
      });

      if (alreadyExists) {
        showPopup("error", "Attendance Already Saved", "Attendance data has already been recorded for this specific date.");
        setLoading(false);
        return;
      }

      // SAVE STUDENT ATTENDANCE
      for (const student of students) {
        const attendanceData = {
          studentId: student.id || "",
          studentName: student.fullName || "",
          rollNumber: student.rollNumber || "",
          phone: student.phone || "",
          status: student.attendanceStatus ? "Present" : "Absent",
          feeStatus: student.feeStatus || "Paid",
          classId: classId,
          createdAt: Date.now(),
          date: selectedDate,
        };

        await addDoc(targetAttendanceCollectionRef, attendanceData);
      }

      showPopup("success", "Attendance Saved", "Student attendance list has been synced and updated successfully!");

      // AUTO NEXT DATE
      const nextDate = new Date(selectedDate);
      nextDate.setDate(nextDate.getDate() + 1);
      const formattedNextDate = nextDate.toISOString().split("T")[0];
      setSelectedDate(formattedNextDate);

      const resetStudents = students.map((student) => ({
        ...student,
        attendanceStatus: true,
      }));
      setStudents(resetStudents);

      router.refresh();

    } catch (error: any) {
      console.log("Attendance Error:", error);
      showPopup("error", "Submission Failed", error.message || "Something went wrong while logging tracking states.");
    } finally {
      setLoading(false);
    }
  };

  const snapshotDocsPathFinder = () => {
    try {
      return `teachers/${students[0]?.teacherId || "P0ftJwpbMOT0ipuWogqJbUSNz3L2"}/classes/${classId}`;
    } catch {
      return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#eef5ff] pb-32 overflow-x-hidden relative">
      
      {/* HEADER */}
      <div className="bg-gradient-to-r from-indigo-700 via-blue-600 to-cyan-500 p-4 md:p-6 text-white rounded-b-[35px] md:rounded-b-[45px] shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-center gap-3 md:gap-4">
            <button
              onClick={() => router.back()}
              className="min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white/15 hover:bg-white/25 transition-all flex items-center justify-center backdrop-blur-md"
            >
              <ArrowLeft />
            </button>
            <div>
              <h1 className="text-2xl md:text-4xl font-black">Attendance</h1>
              <p className="text-white/80 mt-1 text-sm md:text-base">Mark student attendance beautifully</p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-white/15 px-4 md:px-5 py-3 rounded-2xl backdrop-blur-md w-full lg:w-auto justify-center">
            <Users />
            <div>
              <p className="text-sm text-white/70">Total Students</p>
              <h2 className="text-2xl font-black">{students.length}</h2>
            </div>
          </div>
        </div>

        {/* DATE */}
        <div className="mt-8">
          <label className="text-sm text-white/80 flex items-center gap-2">
            <CalendarDays size={18} /> Attendance Date
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full mt-3 bg-white text-black px-5 py-4 rounded-3xl outline-none shadow-xl text-base md:text-lg font-semibold"
          />
        </div>

        {/* COUNTS */}
        <div className="grid grid-cols-2 gap-4 md:gap-5 mt-8">
          <div className="bg-white/15 rounded-[25px] md:rounded-[30px] p-5 md:p-6 text-center backdrop-blur-md border border-white/10">
            <h1 className="text-3xl md:text-5xl font-black">{presentCount}</h1>
            <p className="text-white/80 mt-2 text-sm md:text-base">Present</p>
          </div>
          <div className="bg-white/15 rounded-[25px] md:rounded-[30px] p-5 md:p-6 text-center backdrop-blur-md border border-white/10">
            <h1 className="text-3xl md:text-5xl font-black">{absentCount}</h1>
            <p className="text-white/80 mt-2 text-sm md:text-base">Absent</p>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="p-4 md:p-5">
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <Link href={`/dashboard/quiz/${classId}`}>
            <div className="relative overflow-hidden rounded-[30px] md:rounded-[35px] bg-gradient-to-r from-indigo-700 via-blue-600 to-cyan-500 p-5 md:p-7 shadow-2xl hover:scale-[1.02] transition-all duration-300 cursor-pointer">
              <div className="absolute top-[-40px] right-[-40px] w-44 h-44 bg-white/10 rounded-full" />
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-[24px] md:rounded-[28px] bg-white/15 backdrop-blur-xl flex items-center justify-center text-3xl md:text-5xl shadow-lg">📚</div>
                  <div className="bg-white/15 px-4 py-2 rounded-2xl text-xs md:text-sm font-bold text-white">Quiz Panel</div>
                </div>
                <h1 className="text-white text-2xl md:text-4xl font-black mt-8">Quiz Management</h1>
                <p className="text-white/80 mt-4 text-sm md:text-lg leading-relaxed">Upload quizzes, manage marks, calculate percentages & track monthly performance 🚀</p>
                <button className="mt-7 bg-white text-indigo-700 px-6 py-3 rounded-2xl font-bold shadow-xl text-sm md:text-base">Open Quiz</button>
              </div>
            </div>
          </Link>

          <Link href={`/dashboard/monthly-performance/${classId}`}>
            <div className="relative overflow-hidden rounded-[30px] md:rounded-[35px] bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-700 p-5 md:p-7 shadow-2xl hover:scale-[1.02] transition-all duration-300 cursor-pointer">
              <div className="absolute bottom-[-50px] left-[-50px] w-52 h-52 bg-white/10 rounded-full" />
              <div className="relative z-10">
                <div className="flex items-center justify-between gap-3">
                  <div className="w-16 h-16 md:w-20 md:h-20 rounded-[24px] md:rounded-[28px] bg-white/15 backdrop-blur-xl flex items-center justify-center text-3xl md:text-5xl shadow-lg">📊</div>
                  <div className="bg-white/15 px-4 py-2 rounded-2xl text-xs md:text-sm font-bold text-white">Reports</div>
                </div>
                <h1 className="text-white text-2xl md:text-4xl font-black mt-8">Monthly Performance</h1>
                <p className="text-white/80 mt-4 text-sm md:text-lg leading-relaxed">Manage homework, discipline, remarks, behavior & monthly student reports 🔥</p>
                <button className="mt-7 bg-white text-cyan-700 px-6 py-3 rounded-2xl font-bold shadow-xl text-sm md:text-base">Open Reports</button>
              </div>
            </div>
          </Link>
        </div>

        {/* STUDENTS LIST */}
        <div className="space-y-5">
          {students.length === 0 ? (
            <div className="bg-white rounded-[35px] p-8 md:p-12 text-center shadow-xl">
              <h2 className="text-2xl md:text-3xl font-black text-gray-700">No Students Found</h2>
              <p className="text-gray-500 mt-3">Add students first 🚀</p>
            </div>
          ) : (
            students.map((student, index) => (
              <div key={student.id} className="bg-white rounded-[28px] md:rounded-[35px] p-4 md:p-5 shadow-md hover:shadow-2xl transition-all border border-gray-100">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-5">
                  <div className="flex items-center gap-4 md:gap-5">
                    <div className="min-w-[48px] h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black">{index + 1}</div>
                    <img 
                      src={student.image || "https://i.pravatar.cc/150"} 
                      className="w-14 h-14 md:w-16 md:h-16 rounded-2xl object-cover border-4 border-indigo-100" 
                      alt={student.fullName}
                    />
                    <div className="flex-1 min-w-0">
                      <h2 className="text-lg md:text-xl font-black text-gray-800 break-words">{student.fullName}</h2>
                      <p className="text-sm text-gray-500 mt-1">Roll # {student.rollNumber}</p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 md:gap-4 w-full xl:w-auto">
                    <button onClick={() => toggleAttendance(student.id)} className="active:scale-95 transition-all w-full sm:w-auto">
                      {student.attendanceStatus ? (
                        <div className="flex items-center justify-center gap-2 bg-green-100 text-green-700 px-5 py-3 rounded-full font-bold shadow-sm text-sm md:text-base">
                          <CheckCircle2 size={20} /> Present
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2 bg-red-100 text-red-700 px-5 py-3 rounded-full font-bold shadow-sm text-sm md:text-base">
                          <XCircle size={20} /> Absent
                        </div>
                      )}
                    </button>
                    <div className={`px-5 py-3 rounded-full text-sm font-bold shadow-sm text-center ${student.feeStatus === "Paid" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                      {student.feeStatus || "Paid"}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* SAVE BUTTON (Triggers the Notification Confirmation Modal) */}
        {students.length > 0 && (
          <button
            onClick={openAttendanceModal}
            disabled={loading}
            className="w-full mt-10 bg-gradient-to-r from-indigo-700 via-blue-600 to-cyan-500 py-4 md:py-5 rounded-[25px] md:rounded-[30px] text-white text-lg md:text-xl font-black shadow-2xl hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-6 w-6 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Saving Attendance...
              </>
            ) : (
              "Confirm Attendance"
            )}
          </button>
        )}
      </div>

      {/* --- REUSABLE ATTENDANCE NOTIFICATION MODAL --- */}
      <AnimatePresence>
        {showAttendanceModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl"
            >
              {/* Header */}
              <div className="flex items-center gap-3 mb-5">
                <div className="w-12 h-12 rounded-xl bg-indigo-100 flex items-center justify-center text-xl">
                  🛡️
                </div>
                <div>
                  <h2 className="font-black text-lg text-gray-800">
                    Attendance Notification
                  </h2>
                  <p className="text-xs text-slate-500">
                    Review attendance before saving
                  </p>
                </div>
              </div>

              {/* Date */}
              <div className="bg-slate-50 border rounded-xl p-4 mb-4">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 text-sm">
                    Target Date
                  </span>
                  <span className="font-bold text-gray-800">
                    {selectedDate}
                  </span>
                </div>
              </div>

              {/* Counts */}
              <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
                  <p className="text-xs font-bold text-green-600">
                    TOTAL PRESENT
                  </p>
                  <h1 className="text-3xl font-black text-green-700">
                    {presentCount}
                  </h1>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-center">
                  <p className="text-xs font-bold text-red-600">
                    TOTAL ABSENT
                  </p>
                  <h1 className="text-3xl font-black text-red-700">
                    {absentCount}
                  </h1>
                </div>
              </div>

              {/* Toggle/Checkbox */}
              <label
                className="flex items-center gap-3 border rounded-xl p-4 cursor-pointer mb-5 select-none hover:bg-slate-50/50 transition-all"
              >
                <input
                  type="checkbox"
                  checked={confirmAttendance}
                  onChange={() =>
                    setConfirmAttendance(!confirmAttendance)
                  }
                  className="w-5 h-5 accent-indigo-600 cursor-pointer"
                />
                <div>
                  <p className="font-bold text-sm text-gray-800">
                    I confirm this log is final
                  </p>
                  <p className="text-xs text-slate-500">
                    Verify attendance before saving
                  </p>
                </div>
              </label>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={closeAttendanceModal}
                  className="py-3 rounded-xl border font-bold text-gray-600 hover:bg-slate-50 active:scale-95 transition-all"
                >
                  Dismiss
                </button>

                <button
                  disabled={!confirmAttendance}
                  onClick={() => {
                    saveAttendance();
                    closeAttendanceModal();
                  }}
                  className={`py-3 rounded-xl font-bold text-white transition-all active:scale-95 ${
                    confirmAttendance
                      ? "bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-100"
                      : "bg-slate-300 cursor-not-allowed"
                  }`}
                >
                  Verify & Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- PREMIUM CUSTOM OVERLAY STATUS MODAL (Success/Error Feedbacks) --- */}
      <AnimatePresence>
        {modal.show && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.88, opacity: 0, y: 30 }}
              animate={{ 
                scale: 1, 
                opacity: 1, 
                y: 0,
                transition: { type: "spring", bounce: 0.35, duration: 0.45 }
              }}
              exit={{ scale: 0.9, opacity: 0, y: 20, transition: { duration: 0.15 } }}
              className="w-full max-w-[350px] sm:max-w-sm bg-white rounded-[32px] p-6 text-center shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] relative overflow-hidden"
            >
              {/* Top Accent Color Bar */}
              <div
                className={`absolute top-0 left-0 right-0 h-[4px] ${
                  modal.type === "success" ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />

              {/* Icon Container with Custom Bounces */}
              <div className="flex justify-center mb-4 mt-2">
                {modal.type === "success" ? (
                  <motion.div 
                    initial={{ scale: 0.5, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 260, delay: 0.05 }}
                    className="p-3.5 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100"
                  >
                    <CheckCircle2 size={38} />
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ scale: 0.5, rotate: 15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 260, delay: 0.05 }}
                    className="p-3.5 bg-rose-50 text-rose-500 rounded-full border border-rose-100"
                  >
                    <XCircle size={38} />
                  </motion.div>
                )}
              </div>

              {/* Title & Description */}
              <h3 className="text-xl sm:text-2xl font-black text-gray-800 tracking-wide mb-2">
                {modal.title}
              </h3>
              <p className="text-gray-500 text-xs sm:text-sm leading-relaxed mb-6 px-1">
                {modal.message}
              </p>

              {/* Primary Action Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setModal((prev) => ({ ...prev, show: false }))}
                className={`w-full py-3.5 rounded-2xl font-bold text-sm text-white tracking-wide shadow-md transition-all ${
                  modal.type === "success"
                    ? "bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 shadow-emerald-200"
                    : "bg-gradient-to-r from-rose-500 to-red-600 hover:from-rose-600 hover:to-red-700 shadow-rose-200"
                }`}
              >
                {modal.type === "success" ? "Great, Got It" : "Dismiss"}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
