"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { db } from "@/lib/firebase";

import {
  ChevronRight,
  BookOpen,
  Home,
  Users,
  ClipboardCheck,
  Wallet,
  Settings,
  Bell,
  Menu,
  Search,
  Plus,
  Sparkles,
  GraduationCap,
} from "lucide-react";

export default function ClassesPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState(""); 
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const auth = getAuth();
    
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        // Correct path pointing to the user's classes collection
        const classesRef = collection(db, "teachers", user.uid, "classes");

        const unsubscribeSnapshot = onSnapshot(classesRef, (snapshot) => {
          const data = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));

          setClasses(data);

          // Real-time calculation of total students from the classes field count
          let studentsCount = 0;
          data.forEach((item: any) => {
            studentsCount += Number(item.students) || 0;
          });

          setTotalStudents(studentsCount);
          setLoading(false);
        }, (error) => {
          console.error("Firestore snapshot error:", error);
          setLoading(false);
        });

        return () => unsubscribeSnapshot();
      } else {
        setClasses([]);
        setTotalStudents(0);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Search filter logic
  const filteredClasses = classes.filter((item) =>
    item.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex bg-[#eef3ff] overflow-x-hidden relative">
      {/* BACKGROUND EFFECTS */}
      <div className="absolute top-[-150px] right-[-100px] w-[250px] sm:w-[400px] h-[250px] sm:h-[400px] rounded-full bg-cyan-300/20 blur-3xl" />
      <div className="absolute bottom-[-150px] left-[-100px] w-[220px] sm:w-[350px] h-[220px] sm:h-[350px] rounded-full bg-indigo-400/20 blur-3xl" />

      {/* SIDEBAR */}
      <div className="hidden lg:flex w-[290px] bg-white/70 backdrop-blur-2xl border-r border-white/20 p-6 flex-col justify-between shadow-2xl z-20">
        <div>
          {/* LOGO */}
          <div className="flex items-center gap-4 mb-14">
            <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-[30px] bg-gradient-to-br from-indigo-600 via-blue-500 to-cyan-400 flex items-center justify-center shadow-[0_20px_60px_rgba(79,70,229,0.4)]">
              <GraduationCap size={34} className="text-white" />
            </div>
            <div>
              <h1 className="text-3xl lg:text-4xl font-black bg-gradient-to-r from-indigo-700 to-cyan-500 bg-clip-text text-transparent">
                EduTrack
              </h1>
              <p className="text-gray-500 mt-1 text-sm">Smart Tuition SaaS</p>
            </div>
          </div>

          {/* NAVIGATION */}
          <div className="space-y-4">
            <Link
              href="/dashboard"
              className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:shadow-lg hover:text-indigo-600 transition-all duration-300 font-semibold"
            >
              <Home size={22} />
              Dashboard
            </Link>

            <Link
              href="/dashboard/class"
              className="flex items-center justify-between px-5 py-4 rounded-[24px] bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-[0_20px_60px_rgba(59,130,246,0.35)] font-bold"
            >
              <div className="flex items-center gap-4">
                <Users size={22} />
                Classes
              </div>
              <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                <ChevronRight size={18} />
              </div>
            </Link>

            <Link
              href="/dashboard/attendance"
              className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:shadow-lg hover:text-indigo-600 transition-all duration-300 font-semibold"
            >
              <ClipboardCheck size={22} />
              Attendance
            </Link>

            <Link
              href="/dashboard/fees"
              className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:shadow-lg hover:text-indigo-600 transition-all duration-300 font-semibold"
            >
              <Wallet size={22} />
              Fees
            </Link>

            <Link
              href="/dashboard/settings"
              className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:shadow-lg hover:text-indigo-600 transition-all duration-300 font-semibold"
            >
              <Settings size={22} />
              Settings
            </Link>
          </div>
        </div>

        {/* PRO CARD */}
        <div className="relative overflow-hidden rounded-[34px] p-7 bg-gradient-to-br from-[#4f46e5] via-[#3b82f6] to-[#06b6d4] text-white shadow-[0_25px_80px_rgba(59,130,246,0.4)]">
          <div className="absolute top-[-50px] right-[-50px] w-40 h-40 rounded-full bg-white/10" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-5">
              <Sparkles />
              <h2 className="text-xl font-black">EduTrack Pro</h2>
            </div>
            <p className="text-white/85 text-sm leading-7">
              Manage attendance, fees, reports & students beautifully.
            </p>
            <button className="mt-6 w-full bg-white text-indigo-700 py-4 rounded-2xl font-bold shadow-lg">
              Upgrade System
            </button>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="flex-1 pb-32 sm:pb-32 relative z-10">
        {/* HEADER */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#4f46e5] via-[#3b82f6] to-[#06b6d4] rounded-b-[35px] sm:rounded-b-[50px] px-4 sm:px-5 md:px-10 pt-5 sm:pt-7 pb-10 sm:pb-14 shadow-[0_20px_80px_rgba(59,130,246,0.35)]">
          <div className="flex items-center justify-between gap-3 relative z-10">
            <button className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-xl flex items-center justify-center text-white shrink-0">
              <Menu />
            </button>
            <div className="text-center flex-1 min-w-0">
              <h1 className="text-2xl sm:text-4xl font-black text-white truncate">EduTrack</h1>
              <p className="text-white/80 mt-1 sm:mt-2 text-xs sm:text-base">Tuition Management Dashboard</p>
            </div>
            <button className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/15 border border-white/20 backdrop-blur-xl flex items-center justify-center text-white shrink-0">
              <Bell />
            </button>
          </div>

          {/* SEARCH */}
          <div className="mt-8 sm:mt-10 bg-white/95 rounded-[24px] sm:rounded-[28px] px-4 sm:px-6 py-4 sm:py-5 flex items-center gap-3 sm:gap-4 shadow-2xl">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-indigo-100 flex items-center justify-center shrink-0">
              <Search className="text-indigo-600" />
            </div>
            <input
              type="text"
              placeholder="Search your classes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-w-0 bg-transparent outline-none text-sm sm:text-lg text-gray-700"
            />
            <button className="hidden md:flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-cyan-500 text-white px-6 py-3 rounded-2xl font-bold shadow-lg shrink-0">
              <Plus size={18} />
              Add Class
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="px-3 sm:px-4 md:px-8 -mt-8 sm:-mt-10">
          {/* STATS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 mb-8">
            <div className="bg-white/90 rounded-[24px] sm:rounded-[30px] p-5 sm:p-6 shadow-xl">
              <p className="text-gray-500 font-medium text-sm sm:text-base">Total Classes</p>
              <h1 className="text-4xl sm:text-5xl font-black text-gray-800 mt-3">
                {loading ? "..." : classes.length}
              </h1>
            </div>
            <div className="bg-gradient-to-br from-orange-400 to-pink-500 rounded-[24px] sm:rounded-[30px] p-5 sm:p-6 shadow-xl text-white">
              <p className="text-white/80 text-sm sm:text-base">Total Students</p>
              <h1 className="text-4xl sm:text-5xl font-black mt-3">
                {loading ? "..." : totalStudents}
              </h1>
            </div>
          </div>

          {/* TITLE */}
          <div className="mb-7">
            <h1 className="text-3xl sm:text-4xl font-black text-gray-800">My Classes</h1>
            <p className="text-gray-500 mt-2 text-sm sm:text-base">Beautifully manage your classes</p>
          </div>

          {/* CLASS LIST */}
          {loading ? (
            <div className="text-center text-gray-500 font-bold py-10">Loading your classes...</div>
          ) : filteredClasses.length === 0 ? (
            <div className="text-center text-gray-500 font-semibold py-10 bg-white/50 rounded-2xl">
              {searchQuery ? "No matching classes found." : "No classes found. Create one from the Dashboard!"}
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 sm:gap-7">
              {filteredClasses.map((item) => (
                <div key={item.id} className="bg-white/80 rounded-[28px] sm:rounded-[38px] p-5 sm:p-7 shadow-xl hover:shadow-2xl transition-all duration-300">
                  <div className="flex flex-col sm:flex-row sm:justify-between gap-5">
                    <div className="flex gap-4 sm:gap-5 min-w-0">
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[24px] sm:rounded-[30px] bg-gradient-to-br from-indigo-600 via-blue-500 to-cyan-400 flex items-center justify-center shrink-0">
                        <BookOpen size={34} className="text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-2xl sm:text-3xl font-black text-gray-800 break-words">{item.name}</h2>
                        <p className="text-gray-500 mt-2 text-sm sm:text-lg">Class Room Management</p>
                        <div className="flex gap-3 mt-5 flex-wrap">
                          <span className="bg-gradient-to-r from-indigo-100 to-cyan-100 text-indigo-700 px-4 sm:px-5 py-2 rounded-full font-black text-xs sm:text-sm shadow-sm break-all">
                            {item.name}
                          </span>
                          <span className="bg-gradient-to-r from-orange-100 to-pink-100 text-orange-700 px-4 sm:px-5 py-2 rounded-full font-black text-xs sm:text-sm shadow-sm break-all">
                            {item.students || 0} Students
                          </span>
                        </div>
                      </div>
                    </div>
                    {/* FIXED LINK PATH TO MATCH PLURAL BACKEND STRUCTURE */}
                    <Link href={`/dashboard/class/${item.id}`} className="self-end sm:self-start">
                      <button className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gray-100 hover:bg-indigo-100 transition-all flex items-center justify-center">
                        <ChevronRight size={24} className="text-gray-600" />
                      </button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-[0_-10px_30px_rgba(0,0,0,0.05)] z-40 px-2 py-2">
        <div className="flex justify-around items-center">
          <Link href="/dashboard" className="flex flex-col items-center gap-1 p-2 text-gray-400 hover:text-indigo-600 transition-colors">
            <Home size={22} />
            <span className="text-xs font-medium">Home</span>
          </Link>
          <Link href="/dashboard/class" className="flex flex-col items-center gap-1 p-2 text-indigo-600 font-bold transition-colors">
            <Users size={22} className="text-indigo-600" />
            <span className="text-xs">Classes</span>
          </Link>
          <Link href="/dashboard/attendance" className="flex flex-col items-center gap-1 p-2 text-gray-400 hover:text-indigo-600 transition-colors">
            <ClipboardCheck size={22} />
            <span className="text-xs font-medium">Attendance</span>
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
