"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where, getDocs } from "firebase/firestore";
import { db, auth } from "@/lib/firebase"; 
import { onAuthStateChanged } from "firebase/auth";
import {
  BookOpen,
  ChevronRight,
  Bell,
  Menu,
  Home,
  ClipboardCheck,
  Wallet,
  Settings,
  Sparkles,
  Users,
  TrendingUp,
  GraduationCap,
  X,
} from "lucide-react";

interface ClassItem {
  id: string;
  name: string;
  students?: number;
  present?: number;
  absent?: number;
}

export default function AttendancePage() {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [attendancePercentage, setAttendancePercentage] = useState(0);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeClasses: () => void;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setLoading(true);
        const teacherId = user.uid;

        // Aaj ki date format: "YYYY-MM-DD"
        const todayDateStr = new Date().toISOString().split('T')[0];

        // Root sub-collection ka reference
        const classesRef = collection(db, "teachers", teacherId, "classes");
        
        // LIVE ATTENDANCE FETCH ENGINE
        unsubscribeClasses = onSnapshot(classesRef, async (snapshot) => {
          let studentsCount = 0;
          let globalPresent = 0;
          let globalAbsent = 0;

          const classesDataPromises = snapshot.docs.map(async (docItem) => {
            const classData = docItem.data();
            const classId = docItem.id;

            studentsCount += Number(classData.students) || 0;

            const attendanceCollectionRef = collection(db, "teachers", teacherId, "classes", classId, "attendance");
            const attendanceQuery = query(attendanceCollectionRef, where("date", "==", todayDateStr));
            
            let classPresentCount = 0;
            let classAbsentCount = 0;

            try {
              const attendanceSnapshot = await getDocs(attendanceQuery);
              attendanceSnapshot.forEach((attendanceDoc) => {
                const record = attendanceDoc.data();
                if (record.status === "Present") {
                  classPresentCount++;
                  globalPresent++;
                } else if (record.status === "Absent") {
                  classAbsentCount++;
                  globalAbsent++;
                }
              });
            } catch (err) {
              console.error("Error reading student attendance records: ", err);
            }

            return {
              id: classId,
              name: classData.name,
              students: Number(classData.students) || 0,
              present: classPresentCount,
              absent: classAbsentCount,
            };
          });

          const resolvedClasses = await Promise.all(classesDataPromises);

          setClasses(resolvedClasses);
          setTotalStudents(studentsCount);

          const totalLogsCount = globalPresent + globalAbsent;
          const calculatedPercentage = totalLogsCount === 0 
            ? 0 
            : Math.round((globalPresent / totalLogsCount) * 100);

          setAttendancePercentage(calculatedPercentage);
          setLoading(false);
        }, (error) => {
          console.error("Snapshot error: ", error);
          setLoading(false);
        });

      } else {
        setClasses([]);
        setTotalStudents(0);
        setAttendancePercentage(0);
        setLoading(false);
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeClasses) unsubscribeClasses();
    };
  }, []);

  // Shared Sidebar Content helper
  const SidebarLayout = () => (
    <>
      <div>
        {/* LOGO */}
        <div className="flex items-center gap-4 mb-14">
          <div className="w-20 h-20 rounded-[30px] bg-gradient-to-br from-indigo-600 via-blue-500 to-cyan-400 flex items-center justify-center shadow-[0_20px_70px_rgba(37,99,235,0.45)]">
            <GraduationCap size={38} className="text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-black bg-gradient-to-r from-indigo-700 to-cyan-500 bg-clip-text text-transparent">
              EduTrack
            </h1>
            <p className="text-gray-500 mt-1">Attendance System</p>
          </div>
        </div>

        {/* MENU */}
        <div className="space-y-4">
          <Link href="/dashboard" className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:text-indigo-600 hover:shadow-xl transition-all duration-300 font-semibold">
            <Home size={22} />
            Dashboard
          </Link>
          <Link href="/dashboard/class" className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:text-indigo-600 hover:shadow-xl transition-all duration-300 font-semibold">
            <BookOpen size={22} />
            Classes
          </Link>
          <Link href="/dashboard/attendance" className="flex items-center justify-between px-5 py-4 rounded-[24px] bg-gradient-to-r from-indigo-600 via-blue-500 to-cyan-500 text-white shadow-[0_20px_60px_rgba(37,99,235,0.35)] font-bold">
            <div className="flex items-center gap-4">
              <ClipboardCheck size={22} />
              Attendance
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link href="/dashboard/fees" className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:text-indigo-600 hover:shadow-xl transition-all duration-300 font-semibold">
            <Wallet size={22} />
            Fees
          </Link>
          <Link href="/dashboard/settings" className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:text-indigo-600 hover:shadow-xl transition-all duration-300 font-semibold">
            <Settings size={22} />
            Settings
          </Link>
        </div>
      </div>

      {/* PRO CARD */}
      <div className="relative overflow-hidden rounded-[35px] p-7 bg-gradient-to-br from-[#4338ca] via-[#2563eb] to-[#06b6d4] text-white shadow-[0_25px_80px_rgba(37,99,235,0.45)]">
        <div className="absolute top-[-40px] right-[-40px] w-32 h-32 rounded-full bg-white/10" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-5">
            <Sparkles />
            <h2 className="text-2xl font-black">EduTrack Pro</h2>
          </div>
          <p className="text-white/85 leading-7 text-sm">Smart attendance system with real-time updates & analytics.</p>
          <button className="mt-6 w-full bg-white text-indigo-700 py-4 rounded-2xl font-black shadow-xl">
            Premium Attendance
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-[#eef4ff] overflow-x-hidden">
      {/* DESKTOP SIDEBAR */}
      <div className="hidden lg:flex w-[300px] bg-white/70 backdrop-blur-3xl border-r border-white/20 p-6 flex-col justify-between shadow-2xl">
        <SidebarLayout />
      </div>

      {/* MOBILE SIDEBAR OVERLAY/DRAWER */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/30 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="relative flex flex-col w-[300px] max-w-[80vw] h-full bg-white/95 backdrop-blur-3xl p-6 justify-between shadow-2xl">
            <button onClick={() => setIsMobileMenuOpen(false)} className="absolute top-4 right-4 text-gray-500 p-1 rounded-full hover:bg-gray-100">
              <X size={24} />
            </button>
            <div className="flex flex-col h-full justify-between pt-8">
              <SidebarLayout />
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 pb-32 lg:pb-20 w-full">
        {/* HEADER */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#312e81] via-[#2563eb] to-[#06b6d4] rounded-b-[40px] md:rounded-b-[55px] px-4 md:px-10 pt-7 pb-16 shadow-[0_20px_80px_rgba(59,130,246,0.35)]">
          <div className="absolute top-[-120px] right-[-100px] w-[260px] md:w-[380px] h-[260px] md:h-[380px] rounded-full bg-white/10 blur-3xl" />
          
          <div className="flex items-center justify-between gap-4 relative z-10">
            <button onClick={() => setIsMobileMenuOpen(true)} className="lg:hidden min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-xl flex items-center justify-center text-white">
              <Menu />
            </button>

            <div className="flex-1">
              <h1 className="text-3xl md:text-5xl font-black text-white">Attendance</h1>
              <p className="text-white/80 mt-2 text-sm md:text-lg">Manage class attendance easily</p>
            </div>

            <button className="relative min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-xl flex items-center justify-center text-white">
              <Bell />
              <span className="absolute top-2 right-2 w-3 h-3 rounded-full bg-red-500 animate-ping" />
            </button>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-10 relative z-10">
            <div className="bg-white/15 backdrop-blur-3xl rounded-[30px] md:rounded-[35px] p-5 md:p-7 border border-white/20">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-white/15 flex items-center justify-center mb-5">
                <BookOpen size={26} className="text-white" />
              </div>
              <p className="text-white/80 text-base md:text-lg">Total Classes</p>
              <h1 className="text-4xl md:text-6xl font-black text-white mt-3">{classes.length}</h1>
            </div>

            <div className="bg-white/15 backdrop-blur-3xl rounded-[30px] md:rounded-[35px] p-5 md:p-7 border border-white/20">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-white/15 flex items-center justify-center mb-5">
                <Users size={26} className="text-white" />
              </div>
              <p className="text-white/80 text-base md:text-lg">Total Students</p>
              <h1 className="text-4xl md:text-6xl font-black text-white mt-3">{totalStudents}</h1>
            </div>

            <div className="bg-white/15 backdrop-blur-3xl rounded-[30px] md:rounded-[35px] p-5 md:p-7 border border-white/20">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-white/15 flex items-center justify-center mb-5">
                <TrendingUp size={26} className="text-white" />
              </div>
              <p className="text-white/80 text-base md:text-lg">Attendance</p>
              <h1 className="text-4xl md:text-6xl font-black text-white mt-3">{attendancePercentage}%</h1>
              <p className="text-white/70 mt-3 text-xs md:text-sm">
                {new Date().toLocaleDateString("en-PK", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
          </div>
        </div>

        {/* BODY */}
        <div className="px-4 md:px-8 -mt-10">
          <div className="mb-8">
            <h1 className="text-3xl md:text-5xl font-black text-gray-800">My Classes</h1>
            <p className="text-gray-500 mt-2 text-base md:text-lg">Select class to mark attendance</p>
          </div>

          {/* LOADING OR EMPTY STATE */}
          {loading ? (
            <div className="bg-white rounded-[30px] md:rounded-[35px] p-10 text-center shadow-xl">
              <p className="text-gray-500 font-semibold animate-pulse">Loading classes...</p>
            </div>
          ) : classes.length === 0 ? (
            <div className="bg-white rounded-[30px] md:rounded-[35px] p-10 md:p-16 text-center shadow-xl">
              <h1 className="text-3xl md:text-4xl font-black text-gray-800">No Classes Found</h1>
              <p className="text-gray-500 mt-3 text-base md:text-lg">Add classes first from dashboard.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-7">
              {classes.map((item) => (
                <div key={item.id} className="relative overflow-hidden group bg-white/80 backdrop-blur-2xl rounded-[30px] md:rounded-[38px] p-5 md:p-7 border border-white/30 shadow-[0_20px_60px_rgba(15,23,42,0.08)] hover:-translate-y-2 hover:shadow-[0_25px_80px_rgba(79,70,229,0.18)] transition-all duration-500">
                  <div className="absolute top-[-70px] right-[-70px] w-44 h-44 rounded-full bg-indigo-200/30 blur-3xl" />
                  <div className="relative z-10">
                    <div className="flex flex-col xl:flex-row gap-6 justify-between">
                      <div className="flex flex-col sm:flex-row gap-5">
                        <div className="w-20 h-20 md:w-24 md:h-24 rounded-[24px] md:rounded-[30px] bg-gradient-to-br from-indigo-600 via-blue-500 to-cyan-400 flex items-center justify-center shadow-[0_20px_60px_rgba(59,130,246,0.35)]">
                          <BookOpen size={38} className="text-white" />
                        </div>
                        <div className="flex-1">
                          <h2 className="text-2xl md:text-3xl font-black text-gray-800 break-words">{item.name}</h2>
                          <p className="text-gray-500 mt-2 text-sm md:text-lg">{item.students || 0} Students</p>
                          <div className="flex gap-3 mt-5 flex-wrap">
                            <span className="bg-green-100 text-green-700 px-4 py-2 rounded-full font-bold text-xs md:text-sm">
                              Present: {item.present || 0}
                            </span>
                            <span className="bg-red-100 text-red-700 px-4 py-2 rounded-full font-bold text-xs md:text-sm">
                              Absent: {item.absent || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Link href={`/dashboard/attendance/${item.id}`} className="self-start xl:self-center">
                        <button className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gray-100 group-hover:bg-gradient-to-r group-hover:from-indigo-600 group-hover:to-cyan-500 flex items-center justify-center transition-all duration-300 shadow-lg">
                          <ChevronRight size={24} className="text-gray-600 group-hover:text-white" />
                        </button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR (As seen in image_ed7d7d.png) */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] z-40 px-2 py-2">
        <div className="flex justify-around items-center">
          <Link href="/dashboard" className="flex flex-col items-center gap-1 p-2 text-gray-400 hover:text-indigo-600 transition-colors">
            <Home size={22} />
            <span className="text-xs font-medium">Home</span>
          </Link>
          <Link href="/dashboard/class" className="flex flex-col items-center gap-1 p-2 text-gray-400 hover:text-indigo-600 transition-colors">
            <Users size={22} />
            <span className="text-xs font-medium">Classes</span>
          </Link>
          <Link href="/dashboard/attendance" className="flex flex-col items-center gap-1 p-2 text-indigo-600 font-bold transition-colors">
            <ClipboardCheck size={22} className="text-indigo-600" />
            <span className="text-xs">Attendance</span>
          </Link>
          <Link href="/dashboard/fees" className="flex flex-col items-center gap-1 p-2 text-gray-400 hover:text-indigo-600 transition-colors">
            <Wallet size={22} />
            <span className="text-xs font-medium">Fees</span>
          </Link>
          <Link href="/dashboard/settings" className="flex flex-col items-center gap-1 p-2 text-gray-400 hover:text-indigo-600 transition-colors">
            <Settings size={22} />
            <span className="text-xs font-medium">Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
