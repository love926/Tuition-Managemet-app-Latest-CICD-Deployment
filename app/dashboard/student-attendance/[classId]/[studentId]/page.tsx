"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { collection, doc, onSnapshot, query, where, orderBy, collectionGroup, getDocs } from "firebase/firestore";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Trophy,
  GraduationCap,
  Phone,
  CalendarDays,
  Flame,
  Send,
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, Tooltip } from "recharts";
import { motion } from "framer-motion";
import { db } from "@/lib/firebase";

// Define strict interfaces for Type Safety
interface StudentData {
  id: string;
  fullName?: string;
  rollNumber?: string;
  phone?: string;
  [key: string]: any;
}

interface AttendanceRecord {
  id: string;
  date: string;
  status: "Present" | "Absent";
  createdAt: any;
  [key: string]: any;
}

export default function StudentAttendancePage() {
  const params = useParams();
  const router = useRouter();

  const [student, setStudent] = useState<StudentData | null>(null);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // REAL-TIME FETCH UPDATES
  useEffect(() => {
    const classId = String(params.classId);
    const studentId = String(params.studentId);

    if (!classId || !studentId) return;

    let unsubscribeStudent: () => void = () => {};
    let unsubscribeAttendance: () => void = () => {};

    const initializeDataStream = async () => {
      try {
        // ============================================================
        // STEP 1: NESTED CLASS DOCUMENT KO DHOONDNA (CollectionGroup)
        // ============================================================
        const classesQuery = query(collectionGroup(db, "classes"));
        const classesSnapshot = await getDocs(classesQuery);
        
        // Pure database mein se class doc match karte hain
        const targetClassDoc = classesSnapshot.docs.find(doc => doc.id === classId);

        if (!targetClassDoc) {
          console.error("Class document not found.");
          setStudent(null);
          setLoading(false);
          return;
        }

        // Sahi class doc mil gaya! Ab parent teacherId nikalte hain
        const classData = targetClassDoc.data();
        const teacherId = classData.teacherId;

        if (!teacherId) {
          console.error("teacherId missing inside class document.");
          setStudent(null);
          setLoading(false);
          return;
        }

        // ============================================================
        // STEP 2: LIVE STUDENT DOCUMENT (Sahi Nested Path Par)
        // ============================================================
        const studentRef = doc(db, "teachers", teacherId, "classes", classId, "students", studentId);
        unsubscribeStudent = onSnapshot(
          studentRef,
          (docSnap) => {
            if (docSnap.exists()) {
              setStudent({
                id: docSnap.id,
                ...docSnap.data(),
              });
            } else {
              setStudent(null);
            }
          },
          (error) => {
            console.error("Error fetching live student profile:", error);
          }
        );

        // ============================================================
        // STEP 3: LIVE ATTENDANCE SUB-COLLECTION (Sahi Nested Path Par)
        // ============================================================
        const attendanceRef = collection(db, "teachers", teacherId, "classes", classId, "attendance");
        const q = query(
          attendanceRef,
          where("studentId", "==", studentId),
          orderBy("createdAt", "desc")
        );

        unsubscribeAttendance = onSnapshot(
          q,
          (snapshot) => {
            const attendanceData: AttendanceRecord[] = [];
            snapshot.forEach((doc) => {
              const data = doc.data();
              // Explicit type casting ensures that missing properties do not trigger errors
              attendanceData.push({
                id: doc.id,
                date: data.date || "",
                status: data.status || "Absent",
                createdAt: data.createdAt || null,
                ...data
              });
            });
            setAttendance(attendanceData);
            setLoading(false); // Live stream updates initialized smoothly
          },
          (error) => {
            console.error("Error fetching live attendance timeline:", error);
            setLoading(false);
          }
        );

      } catch (error) {
        console.error("Error initializing data streams:", error);
        setLoading(false);
      }
    };

    initializeDataStream();

    // CLEAN-UP DETACHING LISTENERS ON UNMOUNT
    return () => {
      unsubscribeStudent();
      unsubscribeAttendance();
    };
  }, [params.classId, params.studentId]);

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#edf4ff] px-4">
        <h1 className="text-3xl md:text-5xl font-black text-gray-700 text-center animate-pulse">
          Loading Live Dashboard...
        </h1>
      </div>
    );
  }

  // STUDENT NOT FOUND SCREEN
  if (!student) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#edf4ff] px-4">
        <div className="text-center">
          <h1 className="text-3xl md:text-5xl font-black break-words text-gray-800">
            Student Not Found
          </h1>
          <button
            onClick={() => router.back()}
            className="mt-6 px-6 md:px-8 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-cyan-500 text-white font-black text-sm md:text-base shadow-lg hover:opacity-90 transition"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  // ANALYTICS CALCULATIONS
  const presentCount = attendance.filter((item) => item.status === "Present").length;
  const absentCount = attendance.filter((item) => item.status === "Absent").length;
  const total = attendance.length;
  const percentage = total > 0 ? Math.round((presentCount / total) * 100) : 0;

  // CHART DATA COMPILATION (Last 10 Days Chronological Trend)
  const chartData = attendance
    .slice(0, 10)
    .reverse()
    .map((item) => ({
      date: item.date,
      value: item.status === "Present" ? 100 : 20,
    }));

  // PERFORMANCE RATING ENGINE
  const performance =
    percentage >= 90
      ? "Excellent"
      : percentage >= 70
      ? "Good"
      : percentage >= 50
      ? "Average"
      : "Poor";

  return (
    <div className="min-h-screen bg-[#edf4ff] pb-20 overflow-x-hidden">
      {/* HEADER BAR */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#312e81] via-[#2563eb] to-[#06b6d4] px-4 md:px-6 pt-6 md:pt-8 pb-24 md:pb-32 rounded-b-[35px] md:rounded-b-[55px] shadow-2xl">
        {/* TOP GLOW AMBIENT DECORATION */}
        <div className="absolute top-0 right-0 w-[180px] md:w-[350px] h-[180px] md:h-[350px] bg-white/10 blur-3xl rounded-full pointer-events-none" />

        {/* CONTAINER NAVBAR */}
        <div className="flex items-center justify-between relative z-10 gap-3">
          <button
            onClick={() => router.back()}
            className="min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-2xl md:rounded-3xl bg-white/15 backdrop-blur-xl flex items-center justify-center text-white hover:bg-white/25 transition"
          >
            <ArrowLeft />
          </button>

          <div className="text-center min-w-0">
            <h1 className="text-2xl sm:text-3xl md:text-5xl font-black text-white break-words">
              Analytics
            </h1>
            <p className="text-white/80 mt-2 font-medium text-xs sm:text-sm md:text-base">
              Student Attendance Dashboard 🚀
            </p>
          </div>

          <div className="w-12 md:w-14"></div>
        </div>
      </div>

      {/* DASHBOARD GRID CONTENT */}
      <div className="px-4 md:px-5 -mt-16 md:-mt-20 relative z-20">
        
        {/* STUDENT METRICS CARD */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[28px] md:rounded-[40px] p-5 md:p-8 shadow-2xl"
        >
          <div className="flex flex-col xl:flex-row items-center justify-between gap-8">
            
            {/* PROFILE META INFO */}
            <div className="flex flex-col sm:flex-row items-center gap-5 md:gap-6 w-full">
              <div className="min-w-[88px] w-24 h-24 md:w-28 md:h-28 rounded-[28px] md:rounded-[35px] bg-gradient-to-br from-[#312e81] via-[#2563eb] to-[#06b6d4] flex items-center justify-center text-white shadow-xl">
                <GraduationCap size={45} className="md:w-[55px] md:h-[55px]" />
              </div>

              <div className="text-center sm:text-left min-w-0 flex-1">
                <h1 className="text-2xl sm:text-3xl md:text-5xl font-black text-gray-800 break-words">
                  {student.fullName || "Unnamed Student"}
                </h1>

                <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-5">
                  <span className="bg-indigo-100 text-indigo-700 px-4 md:px-5 py-2 rounded-full font-bold text-xs md:text-sm">
                    Roll # {student.rollNumber || "N/A"}
                  </span>
                  <span className="bg-green-100 text-green-700 px-4 md:px-5 py-2 rounded-full font-bold flex items-center gap-2 text-xs md:text-sm break-all">
                    <Phone size={14} />
                    {student.phone || "No Phone"}
                  </span>
                </div>

                <div className="mt-5 inline-flex items-center gap-2 bg-cyan-100 text-cyan-700 px-4 md:px-5 py-3 rounded-full font-black text-sm md:text-base">
                  <Flame size={18} />
                  {performance} Performance
                </div>
              </div>
            </div>

            {/* CIRCULAR ATTENDANCE GRAPHICS */}
            <div className="relative w-36 h-36 md:w-44 md:h-44 shrink-0">
              <svg className="w-36 h-36 md:w-44 md:h-44 rotate-[-90deg]">
                <circle
                  cx="88"
                  cy="88"
                  r="72"
                  stroke="#dbeafe"
                  strokeWidth="14"
                  fill="none"
                />
                <circle
                  cx="88"
                  cy="88"
                  r="72"
                  stroke="#06b6d4"
                  strokeWidth="14"
                  fill="none"
                  strokeDasharray={452}
                  strokeDashoffset={452 - (452 * percentage) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <h1 className="text-3xl md:text-5xl font-black text-gray-800">
                    {percentage}%
                  </h1>
                  <p className="text-gray-500 font-semibold text-xs md:text-sm">
                    Attendance
                  </p>
                </div>
              </div>
            </div>

          </div>
        </motion.div>

        {/* COUNTER GRID STATS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6 mt-8">
          
          {/* PRESENT STATS */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[28px] md:rounded-[35px] p-5 md:p-7 shadow-xl"
          >
            <div className="flex items-center gap-4 md:gap-5">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="text-green-600" size={28} />
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-black text-green-600">
                  {presentCount}
                </h1>
                <p className="text-gray-500 text-sm md:text-base">Present Days</p>
              </div>
            </div>
          </motion.div>

          {/* ABSENT STATS */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[28px] md:rounded-[35px] p-5 md:p-7 shadow-xl"
          >
            <div className="flex items-center gap-4 md:gap-5">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-red-100 flex items-center justify-center">
                <XCircle className="text-red-600" size={28} />
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-black text-red-600">
                  {absentCount}
                </h1>
                <p className="text-gray-500 text-sm md:text-base">Absent Days</p>
              </div>
            </div>
          </motion.div>

          {/* TOTAL RECORDS */}
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[28px] md:rounded-[35px] p-5 md:p-7 shadow-xl"
          >
            <div className="flex items-center gap-4 md:gap-5">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-cyan-100 flex items-center justify-center">
                <Trophy className="text-cyan-600" size={28} />
              </div>
              <div>
                <h1 className="text-4xl md:text-5xl font-black text-cyan-600">
                  {total}
                </h1>
                <p className="text-gray-500 text-sm md:text-base">Total Records</p>
              </div>
            </div>
          </motion.div>

        </div>

        {/* RECHARTS AREA TREND COMPONENT */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 bg-white rounded-[28px] md:rounded-[40px] p-5 md:p-8 shadow-xl"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-indigo-100 flex items-center justify-center">
              <CalendarDays className="text-indigo-600" size={28} />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-800 break-words">
                Attendance Trend
              </h1>
              <p className="text-gray-500 text-sm md:text-base">
                Last 10 Attendance Records
              </p>
            </div>
          </div>

          <div className="mt-10 overflow-x-auto">
            <div className="min-w-[500px]">
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData}>
                  <XAxis dataKey="date" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#06b6d4"
                    fill="#67e8f9"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

        {/* LIVE TIME-LINE TRACKING ACTIVITY */}
        <motion.div
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 bg-white rounded-[28px] md:rounded-[40px] p-5 md:p-8 shadow-xl"
        >
          <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-gray-800">
                Attendance Timeline
              </h1>
              <p className="text-gray-500 mt-2 text-sm md:text-base">
                Latest Attendance Activity
              </p>
            </div>

            <button className="bg-gradient-to-r from-[#312e81] to-[#06b6d4] text-white px-5 md:px-6 py-4 rounded-2xl font-black shadow-xl flex items-center justify-center gap-3 text-sm md:text-base w-full xl:w-auto hover:opacity-95 transition">
              <Send size={20} />
              Send Report
            </button>
          </div>

          <div className="mt-10 border-l-4 border-cyan-500 pl-5 md:pl-8 space-y-8">
            {attendance.length > 0 ? (
              attendance.slice(0, 15).map((item, index) => (
                <div key={item.id || index} className="relative">
                  
                  {/* DYNAMIC TIMELINE INDICATOR */}
                  <div
                    className={`absolute -left-[30px] md:-left-[43px] top-3 w-4 h-4 md:w-5 md:h-5 rounded-full ring-4 ring-white ${
                      item.status === "Present" ? "bg-green-500" : "bg-red-500"
                    }`}
                  />

                  {/* REAL-TIME ITERATION RECORD CARD */}
                  <div className="bg-[#f8fbff] rounded-[24px] md:rounded-3xl p-4 md:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border border-slate-100 shadow-sm">
                    <div>
                      <h1 className="text-xl md:text-2xl font-black text-gray-800 break-words">
                        {item.date}
                      </h1>
                      <p className="text-gray-500 mt-1 text-sm md:text-base">
                        Student Attendance Record
                      </p>
                    </div>

                    <span
                      className={`px-5 md:px-6 py-3 rounded-full font-black text-sm md:text-lg text-center min-w-[120px] ${
                        item.status === "Present"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                </div>
              ))
            ) : (
              <div className="text-center py-16 md:py-20">
                <h1 className="text-2xl md:text-4xl font-black text-gray-800">
                  No Attendance Yet
                </h1>
                <p className="text-gray-500 mt-3 text-sm md:text-lg">
                  Mark attendance to see live analytics 🚀
                </p>
              </div>
            )}
          </div>
        </motion.div>

      </div>
    </div>
  );
}
