"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, getDocs } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { db } from "@/lib/firebase";

import {
  Wallet,
  ChevronRight,
  BookOpen,
  Search,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Sparkles,
  Menu,
  Home,
  ClipboardCheck,
  Settings,
  GraduationCap,
  Users,
  X,
} from "lucide-react";

import BottomNav from "../../components/BottomNav";

export default function FeesPage() {
  const [classes, setClasses] = useState<any[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [paidStudentsCount, setPaidStudentsCount] = useState(0); 
  const [totalPendingAmount, setTotalPendingAmount] = useState(0); 
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [loading, setLoading] = useState(true);

  // MOBILE MENU STATE
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // REALTIME AUTH & NESTED DATA FETCH
  useEffect(() => {
    const auth = getAuth();
    
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) {
        console.log("No authenticated user detected.");
        setLoading(false);
        return;
      }

      const uid = currentUser.uid;
      
      // FIXED PATH: As per image_e607df.png, root collection is "teachers" instead of "users"
      const classesRef = collection(db, "teachers", uid, "classes");

      const unsubscribeSnapshot = onSnapshot(classesRef, async (snapshot) => {
        if (snapshot.empty) {
          setClasses([]);
          setTotalStudents(0);
          setPaidStudentsCount(0);
          setTotalPendingAmount(0);
          setTotalRevenue(0);
          setLoading(false);
          return;
        }

        // Fetch sub-collections for all classes in parallel smoothly
        const classPromises = snapshot.docs.map(async (classDoc) => {
          const classData = {
            id: classDoc.id,
            name: classDoc.data().name || "Unnamed Class",
            monthlyFee: Number(classDoc.data().monthlyFee || 1500),
            ...classDoc.data(),
          };

          try {
            // FIXED SUB-COLLECTION PATH: teachers -> uid -> classes -> classId -> students
            const studentsSnapshot = await getDocs(
              collection(db, "teachers", uid, "classes", classDoc.id, "students")
            );

            const students = studentsSnapshot.docs.map((doc) => ({
              id: doc.id,
              ...doc.data(),
            }));

            const studentsCount = students.length;

            // Handle clean strings or fallback filters for feeStatus
            const paidCount = students.filter((student: any) => {
              const status = student.feeStatus || student.status || "";
              return status.toString().trim().toLowerCase() === "paid";
            }).length;

            // Total Paid Fee Amount
            const paidAmount = students.reduce(
              (acc: number, student: any) => acc + Number(student.paidFee || 0),
              0
            );

            // Total Remaining / Pending Amount
            const pendingAmount = students.reduce((acc: number, student: any) => {
              const defaultFee = Number(student.monthlyFee ?? classData.monthlyFee ?? 1500);
              const actualRemaining = student.remainingFee !== undefined ? Number(student.remainingFee) : defaultFee;
              return acc + actualRemaining;
            }, 0);

            return {
              ...classData,
              students: studentsCount,
              paidStudents: paidCount,
              paidAmount,
              pendingAmount,
            };
          } catch (error) {
            console.error(`Failed to fetch students for class ${classDoc.id}:`, error);
            return {
              ...classData,
              students: 0,
              paidStudents: 0,
              paidAmount: 0,
              pendingAmount: 0,
            };
          }
        });

        const updatedClasses = await Promise.all(classPromises);
        setClasses(updatedClasses);

        // Compute aggregate metrics safely using loops
        let calcTotalStudents = 0;
        let calcPaidStudentsCount = 0;
        let calcTotalPendingAmount = 0;
        let calcTotalRevenue = 0;

        updatedClasses.forEach((item: any) => {
          calcTotalStudents += Number(item.students || 0);
          calcPaidStudentsCount += Number(item.paidStudents || 0);
          calcTotalPendingAmount += Number(item.pendingAmount || 0);
          calcTotalRevenue += Number(item.paidAmount || 0);
        });

        setTotalStudents(calcTotalStudents);
        setPaidStudentsCount(calcPaidStudentsCount);
        setTotalPendingAmount(calcTotalPendingAmount);
        setTotalRevenue(calcTotalRevenue);
        setLoading(false);
      }, (error) => {
        console.error("Firestore nested dynamic payload error:", error);
        setLoading(false);
      });

      return () => unsubscribeSnapshot();
    });

    return () => unsubscribeAuth();
  }, []);

  // Shared Sidebar Content Helper (Exact Same UI Styling)
  const SidebarLayout = () => (
    <>
      <div>
        {/* LOGO */}
        <div className="flex items-center gap-4 mb-14">
          <div className="w-20 h-20 rounded-[30px] bg-gradient-to-br from-yellow-500 via-orange-500 to-amber-400 flex items-center justify-center shadow-[0_20px_70px_rgba(251,146,60,0.45)]">
            <GraduationCap size={38} className="text-white" />
          </div>
          <div>
            <h1 className="text-4xl font-black bg-gradient-to-r from-orange-600 to-yellow-500 bg-clip-text text-transparent">
              EduTrack
            </h1>
            <p className="text-gray-500 mt-1">Fees Management</p>
          </div>
        </div>

        {/* MENU */}
        <div className="space-y-4">
          <Link href="/dashboard" className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:text-orange-600 hover:shadow-xl transition-all duration-300 font-semibold">
            <Home size={22} /> Dashboard
          </Link>
          <Link href="/dashboard/class" className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:text-orange-600 hover:shadow-xl transition-all duration-300 font-semibold">
            <BookOpen size={22} /> Classes
          </Link>
          <Link href="/dashboard/attendance" className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:text-orange-600 hover:shadow-xl transition-all duration-300 font-semibold">
            <ClipboardCheck size={22} /> Attendance
          </Link>
          <Link href="/dashboard/fees" className="flex items-center justify-between px-5 py-4 rounded-[24px] bg-gradient-to-r from-yellow-500 via-orange-500 to-amber-500 text-white shadow-[0_20px_60px_rgba(251,146,60,0.35)] font-bold">
            <div className="flex items-center gap-4">
              <Wallet size={22} /> Fees
            </div>
            <ChevronRight size={18} />
          </Link>
          <Link href="/dashboard/settings" className="flex items-center gap-4 px-5 py-4 rounded-[24px] text-gray-600 hover:bg-white hover:text-orange-600 hover:shadow-xl transition-all duration-300 font-semibold">
            <Settings size={22} /> Settings
          </Link>
        </div>
      </div>

      {/* PRO CARD */}
      <div className="relative overflow-hidden rounded-[35px] p-7 bg-gradient-to-br from-yellow-500 via-orange-500 to-amber-500 text-white shadow-[0_25px_80px_rgba(251,146,60,0.45)]">
        <div className="absolute top-[-40px] right-[-40px] w-32 h-32 rounded-full bg-white/10" />
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-5">
            <Sparkles />
            <h2 className="text-2xl font-black">EduTrack Pro</h2>
          </div>
          <p className="text-white/85 leading-7 text-sm">
            Smart fees tracking with revenue analytics & reports.
          </p>
          <button className="mt-6 w-full bg-white text-orange-700 py-4 rounded-2xl font-black shadow-xl">
            Premium Fees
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

      {/* MOBILE SIDEBAR */}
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

      {/* MAIN CONTENT */}
      <div className="flex-1 pb-32 w-full">
        {/* HEADER */}
        <div className="relative overflow-hidden bg-gradient-to-r from-yellow-500 via-orange-500 to-amber-500 px-4 md:px-8 pt-6 pb-16 md:pb-20 rounded-b-[40px] md:rounded-b-[50px] shadow-[0_20px_80px_rgba(251,146,60,0.35)]">
          <div className="flex items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-3 md:gap-4">
              <button onClick={() => setIsMobileMenuOpen(true)} className="lg:hidden min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white/15 backdrop-blur-xl flex items-center justify-center text-white">
                <Menu />
              </button>
              <div>
                <h1 className="text-3xl md:text-5xl font-black text-white leading-tight">Fees Management</h1>
                <p className="text-white/80 mt-2 text-sm md:text-lg">Track payments & pending fees</p>
              </div>
            </div>
            <button className="min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white/15 backdrop-blur-xl flex items-center justify-center text-white">
              <Search />
            </button>
          </div>

          {/* STATS CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mt-10">
            <div className="bg-white/10 backdrop-blur-xl rounded-[30px] md:rounded-[35px] p-5 md:p-6 text-white">
              <Users size={28} />
              <p className="mt-5 text-base md:text-lg">Total Students</p>
              <h1 className="text-4xl md:text-6xl font-black mt-3 break-words">{totalStudents}</h1>
            </div>

            <div className="bg-white/10 backdrop-blur-xl rounded-[30px] md:rounded-[35px] p-5 md:p-6 text-white">
              <Wallet size={28} />
              <p className="mt-5 text-base md:text-lg">Paid Students</p>
              <h1 className="text-3xl md:text-5xl font-black mt-3 break-words">{paidStudentsCount}</h1>
            </div>

            <div className="bg-white/10 backdrop-blur-xl rounded-[30px] md:rounded-[35px] p-5 md:p-6 text-white">
              <AlertCircle size={28} />
              <p className="mt-5 text-base md:text-lg">Total Pending</p>
              <h1 className="text-3xl md:text-5xl font-black mt-3 break-words">PKR {totalPendingAmount}</h1>
            </div>

            <div className="bg-white/10 backdrop-blur-xl rounded-[30px] md:rounded-[35px] p-5 md:p-6 text-white">
              <TrendingUp size={28} />
              <p className="mt-5 text-base md:text-lg">Total Revenue</p>
              <h1 className="text-3xl md:text-5xl font-black mt-3 break-words">PKR {totalRevenue}</h1>
            </div>
          </div>
        </div>

        {/* BODY - CLASSES LIST */}
        <div className="px-4 md:px-8 -mt-10">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 md:gap-7">
            {loading ? (
              <div className="bg-white rounded-[30px] p-10 text-center text-gray-500 col-span-full shadow-lg">
                Realtime database se data load kiya ja raha hai...
              </div>
            ) : classes.length === 0 ? (
              <div className="bg-white rounded-[30px] p-10 text-center text-gray-500 col-span-full shadow-lg">
                Koi class nahi mili ya aapka data empty hai.
              </div>
            ) : (
              classes.map((item) => (
                <div key={item.id} className="relative overflow-hidden group bg-white/80 backdrop-blur-2xl rounded-[30px] md:rounded-[38px] p-5 md:p-7 border border-white/30 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
                  <div className="relative z-10">
                    <div className="flex flex-col xl:flex-row xl:justify-between gap-6">
                      
                      {/* LEFT */}
                      <div className="flex flex-col sm:flex-row gap-5">
                        <div className="w-20 h-20 md:w-24 md:h-24 rounded-[24px] md:rounded-[30px] bg-gradient-to-br from-yellow-400 via-orange-500 to-amber-500 flex items-center justify-center shrink-0">
                          <BookOpen size={38} className="text-white" />
                        </div>
                        <div className="min-w-0">
                          <h2 className="text-2xl md:text-3xl font-black text-gray-800 break-words">
                            {item.name}
                          </h2>
                          <p className="text-gray-500 mt-2 text-sm md:text-lg">
                            {item.students} Students
                          </p>

                          <div className="flex gap-3 mt-5 flex-wrap">
                            <span className="bg-green-100 text-green-700 px-4 py-2 rounded-full font-bold text-xs md:text-sm">
                              Paid: PKR {item.paidAmount}
                            </span>
                            <span className="bg-red-100 text-red-700 px-4 py-2 rounded-full font-bold text-xs md:text-sm">
                              Pending: PKR {item.pendingAmount}
                            </span>
                          </div>

                          <div className="flex gap-3 mt-4 flex-wrap">
                            <span className="bg-blue-100 text-blue-700 px-4 py-2 rounded-full font-bold text-xs md:text-sm">
                              Paid Students: {item.paidStudents}
                            </span>
                            <span className="bg-orange-100 text-orange-700 px-4 py-2 rounded-full font-bold text-xs md:text-sm">
                              Pending Students: {Math.max(0, item.students - item.paidStudents)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* RIGHT */}
                      <div className="flex flex-row xl:flex-col items-center xl:items-end justify-between gap-4 w-full xl:w-auto">
                        <div className="bg-yellow-100 text-yellow-700 px-4 md:px-5 py-3 rounded-2xl font-black flex items-center gap-2 text-sm md:text-base">
                          <DollarSign size={18} />
                          PKR {item.monthlyFee || 1500}
                        </div>
                        <Link href={`/dashboard/fees/${item.id}`}>
                          <button className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-gray-100 flex items-center justify-center">
                            <ChevronRight size={24} className="text-gray-600" />
                          </button>
                        </Link>
                      </div>

                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <BottomNav />
      </div>
    </div>
  );
}
