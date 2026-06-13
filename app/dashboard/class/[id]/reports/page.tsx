"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth"; // Auth import kiya
import { db } from "@/lib/firebase";
import {
  ArrowLeft,
  FileText,
  GraduationCap,
  Search,
  Sparkles,
} from "lucide-react";

export default function ReportsPage() {
  const params = useParams();
  const router = useRouter();
  
  // Safe string conversion
  const classId = params?.id ? String(params.id) : null;

  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // FETCH STUDENTS (LIVE DATA WITH DYNAMIC AUTH)
  useEffect(() => {
    if (!classId) return;

    const auth = getAuth();
    
    // Listen for auth state to get the logged-in teacher's ID dynamically
    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        const dynamicTeacherId = user.uid; // Teacher ki original authentication ID
        
        console.log(`Connecting Live Listener to Path: teachers -> ${dynamicTeacherId} -> classes -> ${classId} -> students`);

        const studentCollectionRef = collection(
          db,
          "teachers",
          dynamicTeacherId,
          "classes",
          classId,
          "students"
        );

        // Live Snapshot Listener
        const unsubscribeSnapshot = onSnapshot(
          studentCollectionRef,
          (snapshot) => {
            const data = snapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }));
            
            // --- SORTING STUDENTS BY ROLL NUMBER (TypeScript Error Resolved here) ---
            const sortedData = data.sort((a: any, b: any) => {
              return Number(a.rollNumber || 0) - Number(b.rollNumber || 0);
            });

            console.log("Live Data Received: ", sortedData.length, "students found.");
            setStudents(sortedData);
            setLoading(false);
          },
          (error) => {
            console.error("Firestore live listener failed: ", error);
            setLoading(false);
          }
        );

        // Cleanup snapshot listener if auth state changes or unmounts
        return () => unsubscribeSnapshot();
      } else {
        console.log("No teacher logged in found.");
        // Agar dynamic id na mile toh fallback check jo aapke screenshots me thi:
        const fallbackTeacherId = "P0ftJwpbMOTOipuWogqJbUSNz3L2";
        
        const studentCollectionRef = collection(
          db,
          "teachers",
          fallbackTeacherId,
          "classes",
          classId,
          "students"
        );

        const unsubscribeSnapshot = onSnapshot(studentCollectionRef, (snapshot) => {
          const data = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
          
          // --- SORTING FALLBACK DATA BY ROLL NUMBER (TypeScript Error Resolved here) ---
          const sortedData = data.sort((a: any, b: any) => {
            return Number(a.rollNumber || 0) - Number(b.rollNumber || 0);
          });

          setStudents(sortedData);
          setLoading(false);
        }, () => setLoading(false));

        return () => unsubscribeSnapshot();
      }
    });

    return () => {
      unsubscribeAuth();
    };
  }, [classId]);

  // FILTER
  const filteredStudents = students.filter((student) =>
    student.fullName?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#edf4ff] overflow-x-hidden">
      {/* HEADER */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#312e81] via-[#2563eb] to-[#06b6d4] px-4 md:px-6 pt-8 pb-24 md:pb-32 rounded-b-[40px] md:rounded-b-[55px] shadow-[0_20px_80px_rgba(37,99,235,0.35)]">
        <div className="absolute top-0 right-0 w-[250px] md:w-[350px] h-[250px] md:h-[350px] bg-white/10 blur-3xl rounded-full" />
        <div className="flex items-center justify-between relative z-10 gap-3">
          <button
            onClick={() => router.back()}
            className="min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-3xl bg-white/15 backdrop-blur-xl flex items-center justify-center text-white border border-white/20"
          >
            <ArrowLeft />
          </button>
          <div className="text-center flex-1">
            <div className="flex items-center gap-2 md:gap-3 justify-center">
              <FileText size={28} className="text-white md:w-[38px] md:h-[38px]" />
              <h1 className="text-2xl md:text-5xl font-black text-white">Reports</h1>
            </div>
            <p className="text-white/80 mt-3 text-sm md:text-lg">Student Performance Reports</p>
          </div>
          <div className="w-12 md:w-14"></div>
        </div>

        {/* TOTAL CARD */}
        <div className="mt-10 relative z-10">
          <div className="relative overflow-hidden bg-white/10 backdrop-blur-2xl border border-white/20 rounded-[30px] md:rounded-[40px] p-5 md:p-8 shadow-[0_20px_80px_rgba(0,0,0,0.25)]">
            <div className="absolute top-0 right-0 w-[180px] md:w-[250px] h-[180px] md:h-[250px] bg-cyan-400/20 blur-3xl rounded-full" />
            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div>
                <p className="text-white/70 text-base md:text-lg font-medium">Total Students</p>
                <h1 className="text-5xl md:text-7xl font-black text-white mt-2 tracking-tight">
                  {students.length}
                </h1>
                <p className="text-cyan-100 mt-3 text-sm md:text-lg">Manage Reports Beautifully</p>
              </div>
              <div className="hidden md:flex w-28 h-28 lg:w-32 lg:h-32 rounded-[35px] bg-white/10 backdrop-blur-2xl border border-white/20 items-center justify-center shadow-2xl">
                <GraduationCap size={60} className="text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="px-4 md:px-5 -mt-14 relative z-20">
        {/* SEARCH */}
        <div className="bg-white/80 backdrop-blur-2xl border border-white/40 rounded-[28px] md:rounded-[32px] p-4 md:p-5 shadow-[0_10px_40px_rgba(0,0,0,0.08)] flex items-center gap-4">
          <Search size={22} className="text-gray-500" />
          <input
            type="text"
            placeholder="Search Student..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent outline-none text-base md:text-lg font-medium"
          />
        </div>

        {/* STUDENTS */}
        <div className="mt-8">
          {loading ? (
            <div className="text-center py-20">
              <h1 className="text-3xl md:text-4xl font-black text-gray-700">Loading Live Data...</h1>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="bg-white rounded-[35px] md:rounded-[40px] p-8 md:p-14 shadow-xl text-center mt-10">
              <Sparkles size={50} className="mx-auto text-cyan-500" />
              <h2 className="text-2xl md:text-4xl font-black text-gray-800 mt-6">No Students Found</h2>
              <p className="text-gray-500 mt-3 text-sm md:text-lg">Add Students To Generate Reports</p>
            </div>
          ) : (
            <div className="space-y-5 md:space-y-6">
              {filteredStudents.map((student) => (
                <div
                  key={student.id}
                  className="group relative overflow-hidden bg-white/80 backdrop-blur-2xl border border-white/40 rounded-[30px] md:rounded-[38px] p-5 md:p-6 shadow-[0_10px_40px_rgba(0,0,0,0.08)] hover:shadow-[0_20px_60px_rgba(37,99,235,0.25)] hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="absolute top-0 right-0 w-[120px] md:w-[180px] h-[120px] md:h-[180px] bg-cyan-200/30 blur-3xl rounded-full" />
                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                    <div className="flex items-start sm:items-center gap-4 md:gap-5">
                      <div className="min-w-[72px] w-18 h-18 md:w-24 md:h-24 rounded-[24px] md:rounded-[30px] bg-gradient-to-br from-[#4f46e5] via-[#2563eb] to-[#06b6d4] flex items-center justify-center text-white shadow-2xl group-hover:scale-110 transition-all">
                        <GraduationCap size={34} />
                      </div>
                      <div className="flex-1">
                        <h2 className="text-2xl md:text-3xl font-black text-gray-800 break-words">
                          {student.fullName}
                        </h2>
                        <div className="flex gap-3 mt-4 flex-wrap">
                          <span className="bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-700 px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-black shadow-sm">
                            Roll # {student.rollNumber}
                          </span>
                          <span className="bg-gradient-to-r from-green-100 to-emerald-100 text-green-700 px-4 md:px-5 py-2 rounded-full text-xs md:text-sm font-black shadow-sm">
                            {student.attendance || "Present"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/class/${classId}/reports/${student.id}`}
                      className="relative overflow-hidden bg-gradient-to-r from-[#4f46e5] via-[#2563eb] to-[#06b6d4] text-white px-6 md:px-8 py-4 rounded-[20px] md:rounded-[22px] font-black text-sm md:text-base shadow-[0_10px_30px_rgba(37,99,235,0.35)] hover:scale-105 transition-all self-start lg:self-center"
                    >
                      <span className="relative z-10">View Report</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
