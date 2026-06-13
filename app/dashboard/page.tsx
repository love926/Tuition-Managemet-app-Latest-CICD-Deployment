"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import { usePathname } from "next/navigation"; // Hook to detect current route

import {
  Home,
  BookOpen,
  ClipboardCheck,
  Wallet,
  Settings,
  Plus,
  ChevronRight,
  Bell,
  Menu,
  Search,
  Sparkles,
  TrendingUp,
  GraduationCap,
  Users,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
} from "lucide-react";

import { getAuth, onAuthStateChanged } from "firebase/auth";

import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  onSnapshot,
  getDocs,
  query,
  where,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export default function DashboardPage() {
  const pathname = usePathname(); // Get current page path
  const [classes, setClasses] = useState<any[]>([]);
  const [className, setClassName] = useState("");
  const [loading, setLoading] = useState(true);
  const [totalStudents, setTotalStudents] = useState(0);
  const [attendancePercentage, setAttendancePercentage] = useState(0);

  // MOBILE SIDEBAR MENU STATE
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // MODAL STATE FOR ADDING CLASS
  const [isModalOpen, setIsModalOpen] = useState(false);

  // PREMIUM CUSTOM MODAL STATE FOR EDITING CLASS
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingClassId, setEditingClassId] = useState("");
  const [editingClassName, setEditingClassName] = useState("");

  // BEAUTIFUL CUSTOM DELETE CONFIRMATION MODAL STATE
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    classId: "",
    className: "",
  });

  // CUSTOM TOAST NOTIFICATION STATE
  const [toast, setToast] = useState({ show: false, message: "", type: "success" });

  // TOAST HELPER FUNCTION
  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 4000);
  };

  // ADD CLASS (INTO USER'S PERSONAL SUB-COLLECTION TREE)
  const addClass = async () => {
    if (!className.trim()) {
      showToast("Please enter a valid class name!", "error");
      return;
    }

    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) {
        showToast("Session expired. Please login again.", "error");
        return;
      }

      const personalClassesRef = collection(
        db,
        "teachers",
        user.uid,
        "classes"
      );

      await addDoc(personalClassesRef, {
        name: className.trim(),
        students: 0, 
        present: 0,
        absent: 0,
        teacherId: user.uid,
        teacherEmail: user.email,
        createdAt: new Date(),
      });

      setClassName("");
      setIsModalOpen(false);
      showToast("Class Added Successfully 🎉", "success");
    } catch (error) {
      console.error("Error adding document: ", error);
      showToast("Firebase Error occurred", "error");
    }
  };

  // TRIGGER BEAUTIFUL CONFIRMATION DIALOG INSTEAD OF NATIVE WINDOW ALERT
  const triggerDeleteConfirmation = (id: string, name: string) => {
    setDeleteModal({
      isOpen: true,
      classId: id,
      className: name,
    });
  };

  // ACTUAL ACCELERATED FIREBASE DOCUMENT CORRECTION & DELETION
  const handleConfirmDelete = async () => {
    const { classId } = deleteModal;
    if (!classId) return;

    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) return;

      const classDocRef = doc(db, "teachers", user.uid, "classes", classId);
      await deleteDoc(classDocRef);

      setDeleteModal({ isOpen: false, classId: "", className: "" });
      showToast("Class Deleted Successfully 🗑️", "success");
    } catch (error) {
      console.error("Error deleting document: ", error);
      showToast("Failed to delete class.", "error");
    }
  };

  // OPEN PREMIUM EDIT MODAL
  const openEditModal = (id: string, currentName: string) => {
    setEditingClassId(id);
    setEditingClassName(currentName);
    setIsEditModalOpen(true);
  };

  // SUBMIT EDIT CLASS WITH CLEAN ANIMATION POPUP CLOSURE
  const handleEditClassSubmit = async () => {
    if (!editingClassName || !editingClassName.trim()) {
      showToast("Class name cannot be empty!", "error");
      return;
    }

    try {
      const auth = getAuth();
      const user = auth.currentUser;

      if (!user) return;

      const classDocRef = doc(db, "teachers", user.uid, "classes", editingClassId);

      await updateDoc(classDocRef, {
        name: editingClassName.trim(),
      });

      setIsEditModalOpen(false);
      showToast("Class Updated Successfully ✏️", "success");
    } catch (error) {
      console.error("Error updating document: ", error);
      showToast("Failed to update class.", "error");
    }
  };

  // LIVE ATTENDANCE FETCH ENGINE FROM THE FIRESTORE NESTED PATHS
  useEffect(() => {
    const auth = getAuth();
    let unsubscribeClasses: () => void;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setLoading(true);
        const personalClassesRef = collection(db, "teachers", user.uid, "classes");

        const todayDateStr = new Date().toISOString().split('T')[0];

        unsubscribeClasses = onSnapshot(personalClassesRef, async (querySnapshot) => {
          let studentsCount = 0;
          let globalPresent = 0;
          let globalAbsent = 0;

          const classesDataPromises = querySnapshot.docs.map(async (docItem) => {
            const classData = docItem.data();
            const classId = docItem.id;

            studentsCount += Number(classData.students) || 0;

            const attendanceCollectionRef = collection(db, "teachers", user.uid, "classes", classId, "attendance");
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
              ...classData,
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

  return (
    <div className="min-h-screen flex bg-[#edf3ff] overflow-x-hidden relative font-sans antialiased selection:bg-indigo-500 selection:text-white">
      
      {/* 1. MOBILE SIDEBAR BACKDROP */}
      {isMobileMenuOpen && (
        <div 
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity duration-300"
        />
      )}

      {/* 2. MOBILE SIDEBAR DRAWER */}
      <div
        className={`
          fixed top-0 left-0 bottom-0 w-[280px] sm:w-[320px] bg-white z-50 p-5 flex flex-col justify-between shadow-2xl transition-transform duration-300 ease-in-out lg:hidden
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div>
          {/* MOBILE LOGO & CLOSE BUTTON */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-400 flex items-center justify-center shadow-md">
                <GraduationCap size={20} className="text-white" />
              </div>
              <div>
                <h1 className="text-lg font-black bg-gradient-to-r from-indigo-700 to-cyan-500 bg-clip-text text-transparent">
                  EduTrack
                </h1>
              </div>
            </div>
            
            <button 
              onClick={() => setIsMobileMenuOpen(false)}
              className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 active:scale-95 transition-transform"
            >
              <X size={16} />
            </button>
          </div>

          {/* MOBILE MENU LINKS */}
          <div className="space-y-1">
            <Link
              href="/dashboard"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-xs shadow-sm transition-all ${
                pathname === "/dashboard"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <Home size={16} />
                Dashboard
              </div>
              <ChevronRight size={12} />
            </Link>

            <Link
              href="/dashboard/class"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-xs transition-all ${
                pathname === "/dashboard/class"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <BookOpen size={16} />
                Classes
              </div>
              <ChevronRight size={12} />
            </Link>

            <Link
              href="/dashboard/attendance"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-xs transition-all ${
                pathname === "/dashboard/attendance"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <ClipboardCheck size={16} />
                Attendance
              </div>
              <ChevronRight size={12} />
            </Link>

            <Link
              href="/dashboard/fees"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-xs transition-all ${
                pathname === "/dashboard/fees"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <Wallet size={16} />
                Fees
              </div>
              <ChevronRight size={12} />
            </Link>

            <Link
              href="/dashboard/settings"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center justify-between px-4 py-3 rounded-xl font-bold text-xs transition-all ${
                pathname === "/dashboard/settings"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings size={16} />
                Settings
              </div>
              <ChevronRight size={12} />
            </Link>
          </div>
        </div>

        {/* MOBILE PRO CARD */}
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[#4338ca] via-[#2563eb] to-[#06b6d4] text-white shadow-lg">
          <div className="flex items-center gap-2 mb-1.5">
            <Sparkles size={14} />
            <h2 className="text-xs font-black">EduTrack Pro</h2>
          </div>
          <p className="text-white/80 text-[10px] leading-relaxed">
            Smart tuition management with modern automation.
          </p>
          <button className="mt-2.5 w-full bg-white text-indigo-700 py-2 rounded-lg text-[10px] font-black active:scale-[0.98] transition-transform shadow-xs">
            Premium UI
          </button>
        </div>
      </div>

      {/* 3. DESKTOP SIDEBAR */}
      <div className="hidden lg:flex w-[300px] bg-white border-r p-6 flex-col justify-between shadow-xl shrink-0">
        <div>
          {/* LOGO */}
          <div className="flex items-center gap-4 mb-14">
            <div className="w-20 h-20 rounded-[30px] bg-gradient-to-br from-indigo-600 via-blue-500 to-cyan-400 flex items-center justify-center shadow-lg">
              <GraduationCap size={38} className="text-white" />
            </div>
            <div>
              <h1 className="text-4xl font-black bg-gradient-to-r from-indigo-700 to-cyan-500 bg-clip-text text-transparent">
                EduTrack
              </h1>
              <p className="text-gray-500 mt-1 text-sm font-medium">Tuition SaaS Dashboard</p>
            </div>
          </div>

          {/* MENU */}
          <div className="space-y-4">
            <Link
              href="/dashboard"
              className={`flex items-center justify-between px-5 py-4 rounded-[24px] font-bold shadow-md transform hover:translate-x-1 transition-all ${
                pathname === "/dashboard"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white"
                  : "text-gray-600 hover:bg-gray-100 shadow-none"
              }`}
            >
              <div className="flex items-center gap-4">
                <Home size={22} />
                Dashboard
              </div>
              <ChevronRight size={18} />
            </Link>

            <Link
              href="/dashboard/class"
              className={`flex items-center justify-between px-5 py-4 rounded-[24px] font-semibold transform hover:translate-x-1 transition-all ${
                pathname === "/dashboard/class"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-4">
                <BookOpen size={22} />
                Classes
              </div>
              <ChevronRight size={18} />
            </Link>

            <Link
              href="/dashboard/attendance"
              className={`flex items-center justify-between px-5 py-4 rounded-[24px] font-semibold transform hover:translate-x-1 transition-all ${
                pathname === "/dashboard/attendance"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-4">
                <ClipboardCheck size={22} />
                Attendance
              </div>
              <ChevronRight size={18} />
            </Link>

            <Link
              href="/dashboard/fees"
              className={`flex items-center justify-between px-5 py-4 rounded-[24px] font-semibold transform hover:translate-x-1 transition-all ${
                pathname === "/dashboard/fees"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-4">
                <Wallet size={22} />
                Fees
              </div>
              <ChevronRight size={18} />
            </Link>

            <Link
              href="/dashboard/settings"
              className={`flex items-center justify-between px-5 py-4 rounded-[24px] font-semibold transform hover:translate-x-1 transition-all ${
                pathname === "/dashboard/settings"
                  ? "bg-gradient-to-r from-indigo-600 to-cyan-500 text-white shadow-md"
                  : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              <div className="flex items-center gap-4">
                <Settings size={22} />
                Settings
              </div>
              <ChevronRight size={18} />
            </Link>
          </div>
        </div>

        {/* PRO CARD */}
        <div className="rounded-[35px] p-7 bg-gradient-to-br from-[#4338ca] via-[#2563eb] to-[#06b6d4] text-white shadow-xl">
          <div className="flex items-center gap-3 mb-5">
            <Sparkles />
            <h2 className="text-2xl font-black">EduTrack Pro</h2>
          </div>
          <p className="text-white/85 leading-7 text-sm">
            Smart tuition management with modern dashboard & automation.
          </p>
          <button className="mt-6 w-full bg-white text-indigo-700 py-4 rounded-2xl font-black shadow-md hover:bg-opacity-95 transition-all transform active:scale-95">
            Premium UI
          </button>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 pb-32 w-full min-w-0">
        {/* HEADER */}
        <div className="bg-gradient-to-br from-[#312e81] via-[#2563eb] to-[#06b6d4] rounded-b-[35px] md:rounded-b-[60px] px-4 md:px-10 pt-6 md:pt-7 pb-14 md:pb-20 shadow-lg">
          {/* TOP HEADER MENU */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 md:gap-4 min-w-0">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="lg:hidden min-w-[44px] w-11 h-11 md:w-14 md:h-14 rounded-2xl bg-white/15 flex items-center justify-center text-white backdrop-blur-xs active:scale-95 transition-transform"
              >
                <Menu size={20} />
              </button>

              <div className="min-w-0">
                <h1 className="text-2xl md:text-5xl font-black text-white break-words tracking-tight">
                  EduTrack
                </h1>
                <p className="text-white/80 mt-1 md:mt-2 text-xs md:text-lg font-medium">
                  Modern Tuition Dashboard
                </p>
              </div>
            </div>

            <div className="flex gap-2 md:gap-4">
              <button className="min-w-[40px] w-10 h-10 md:w-14 md:h-14 rounded-2xl bg-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
                <Search size={18} />
              </button>

              <button className="relative min-w-[40px] w-10 h-10 md:w-14 md:h-14 rounded-2xl bg-white/15 flex items-center justify-center text-white hover:bg-white/20 transition-colors">
                <Bell size={18} />
                <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-indigo-800" />
              </button>
            </div>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:grid-cols-3 md:gap-5 mt-10">
            {/* TOTAL CLASSES */}
            <div className="bg-white/15 rounded-[24px] md:rounded-[35px] p-5 md:p-7 text-white backdrop-blur-xs border border-white/10 hover:bg-white/20 transition-all duration-300">
              <BookOpen className="w-6 h-6 md:w-8 md:h-8 text-cyan-200" />
              <p className="mt-4 md:mt-5 text-sm md:text-lg opacity-90 font-medium">Total Classes</p>
              <h1 className="text-3xl md:text-6xl font-black mt-1 md:mt-3 break-words tracking-tight">{classes.length}</h1>
            </div>

            {/* STUDENTS */}
            <div className="bg-white/15 rounded-[24px] md:rounded-[35px] p-5 md:p-7 text-white backdrop-blur-xs border border-white/10 hover:bg-white/20 transition-all duration-300">
              <Users className="w-6 h-6 md:w-8 md:h-8 text-indigo-200" />
              <p className="mt-4 md:mt-5 text-sm md:text-lg opacity-90 font-medium">Students</p>
              <h1 className="text-3xl md:text-6xl font-black mt-1 md:mt-3 break-words tracking-tight">{totalStudents}</h1>
            </div>

            {/* ATTENDANCE */}
            <div className="bg-white/15 rounded-[24px] md:rounded-[35px] p-5 md:p-7 text-white backdrop-blur-xs border border-white/10 hover:bg-white/20 transition-all duration-300">
              <TrendingUp className="w-6 h-6 md:w-8 md:h-8 text-emerald-200" />
              <p className="mt-4 md:mt-5 text-sm md:text-lg opacity-90 font-medium">Overall Attendance</p>
              <h1 className="text-3xl md:text-6xl font-black mt-1 md:mt-3 break-words tracking-tight">{attendancePercentage}%</h1>
              <p className="mt-2 md:mt-4 text-[11px] md:text-sm text-white/70 font-medium break-words">
                {new Date().toLocaleDateString("en-PK", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>

        {/* BODY */}
        <div className="px-4 md:px-8 -mt-10">
          
          {/* TRIGGER MODAL BUTTON */}
          <div className="bg-white rounded-[24px] md:rounded-[35px] p-5 md:p-6 shadow-xl mb-8 flex justify-between items-center flex-wrap gap-4 border border-gray-50">
            <div>
              <h3 className="text-lg md:text-xl font-black text-gray-800">Class Directory</h3>
              <p className="text-gray-500 text-xs md:text-sm mt-0.5">Manage and add your smart attendance classrooms.</p>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-gradient-to-r from-indigo-600 to-cyan-500 px-5 md:px-8 py-3.5 md:py-4 rounded-xl md:rounded-2xl text-white font-black flex items-center justify-center gap-2.5 w-full sm:w-auto text-sm md:text-base shadow-lg shadow-indigo-100 hover:opacity-95 transform active:scale-[0.99] transition-all"
            >
              <Plus size={20} />
              Create New Class
            </button>
          </div>

          {/* CLASS LIST */}
          {loading ? (
            <div className="text-center py-20 animate-pulse">
              <h1 className="text-xl md:text-2xl font-black text-indigo-900/60">Loading Dashboard Data...</h1>
            </div>
          ) : classes.length === 0 ? (
            <div className="bg-white rounded-[24px] md:rounded-[35px] p-8 md:p-16 text-center shadow-xl border border-gray-100">
              <h1 className="text-xl md:text-3xl font-black text-gray-800">No Classes Found</h1>
              <p className="text-gray-500 mt-2 text-sm">Click on 'Create New Class' button to set up your first stream.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 md:gap-7">
              {classes.map((item) => (
                <div key={item.id} className="bg-white rounded-[24px] md:rounded-[38px] p-5 md:p-7 shadow-lg border border-gray-100/80 hover:shadow-xl transition-shadow duration-300">
                  <div className="flex flex-col sm:flex-row gap-4 md:gap-6 justify-between items-start sm:items-center">
                    
                    {/* LEFT SECTION */}
                    <div className="flex flex-row gap-4 md:gap-5 min-w-0 flex-1 items-center sm:items-center">
                      
                      <div className="min-w-[60px] w-[60px] h-[60px] md:min-w-[80px] md:w-20 md:h-20 rounded-[20px] md:rounded-[26px] bg-gradient-to-br from-blue-600 via-blue-500 to-cyan-400 flex items-center justify-center text-white shadow-md shadow-blue-100 shrink-0">
                        <BookOpen size={24} className="md:w-9 md:h-9" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h2 className="text-xl md:text-3xl font-black text-gray-800 break-words leading-tight">
                          {item.name}
                        </h2>

                        <p className="text-gray-500 mt-0.5 text-xs md:text-base font-semibold">
                          {item.students !== undefined ? item.students : 0} Enrolled Students
                        </p>

                        <div className="flex gap-2 mt-3 flex-wrap">
                          <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-3 py-1 rounded-full font-bold text-[11px] md:text-sm">
                            {item.present || 0} Present Today
                          </span>

                          <span className="bg-rose-50 text-rose-600 border border-rose-100 px-3 py-1 rounded-full font-bold text-[11px] md:text-sm">
                            {item.absent || 0} Absent
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT ACTIONS */}
                    <div className="flex flex-row sm:flex-col gap-2.5 w-full sm:w-auto justify-end pt-3 sm:pt-0 border-t sm:border-t-0 border-gray-100 shrink-0">
                      <button
                        onClick={() => openEditModal(item.id, item.name)}
                        className="flex-1 sm:flex-initial w-10 h-10 md:w-11 md:h-11 rounded-xl bg-gray-50 flex items-center justify-center text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        title="Edit Class Name"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        onClick={() => triggerDeleteConfirmation(item.id, item.name)}
                        className="flex-1 sm:flex-initial w-10 h-10 md:w-11 md:h-11 rounded-xl bg-gray-50 flex items-center justify-center text-gray-600 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        title="Delete Class"
                      >
                        <Trash2 size={16} />
                      </button>

                      <Link href={`/dashboard/class/${item.id}`} className="flex-1 sm:flex-initial">
                        <button className="w-full sm:w-11 h-10 md:h-11 rounded-xl bg-indigo-600 flex items-center justify-center text-white hover:bg-indigo-700 transition-colors">
                          <ChevronRight size={18} />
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

      {/* 4. POPUP MODAL FOR ADDING CLASS */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div 
            onClick={() => setIsModalOpen(false)}
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity duration-300"
          />
          
          <div className="bg-white rounded-[28px] md:rounded-[32px] w-full max-w-md p-6 md:p-8 shadow-2xl relative z-10 border border-gray-100 transform scale-100 transition-all">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                <BookOpen size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black text-gray-800">Create New Class</h3>
                <p className="text-sm text-gray-500">Add a new workspace module</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-black text-gray-500 uppercase tracking-wider block mb-2">Class Title / Code</label>
                <input
                  type="text"
                  placeholder="e.g. 10 A, BS CS-3, Chemistry Senior"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  className="w-full bg-[#f4f7ff] rounded-2xl px-5 py-4 border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none text-gray-800 font-bold text-base transition-all"
                  autoFocus
                />
              </div>

              <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 text-amber-800 text-xs leading-relaxed">
                <strong>Permission Notice:</strong> Creating this node will register a secure sub-collection linked directly to your authenticated Teacher UID profile.
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 bg-gray-100 text-gray-600 py-4 rounded-2xl font-black text-sm hover:bg-gray-200 active:scale-95 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={addClass}
                  className="flex-1 bg-gradient-to-r from-indigo-600 to-cyan-500 text-white py-4 rounded-2xl font-black text-sm shadow-lg shadow-indigo-100 hover:opacity-95 active:scale-95 transition-all"
                >
                  Confirm & Add
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4B. PREMIUM ANIMATED MODAL FOR EDITING CLASS */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 transition-all duration-300">
          <div 
            onClick={() => setIsEditModalOpen(false)}
            className="absolute inset-0 bg-indigo-950/40 backdrop-blur-xs transition-opacity duration-300"
          />
          
          <div className="bg-white rounded-[28px] md:rounded-[32px] w-full max-w-md p-6 md:p-8 shadow-3xl relative z-10 border border-indigo-50 transform transition-all duration-300">
            <div className="absolute -top-3 -right-3 w-12 h-12 bg-gradient-to-br from-cyan-400 to-indigo-600 rounded-full blur-md opacity-40" />
            
            <button 
              onClick={() => setIsEditModalOpen(false)}
              className="absolute top-5 right-5 w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-cyan-50 flex items-center justify-center text-cyan-600 shadow-xs">
                <Pencil size={22} />
              </div>
              <div>
                <h3 className="text-xl font-black text-gray-800">Modify Stream Node</h3>
                <p className="text-xs text-gray-500">Update configuration schema parameters</p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-xs font-black text-gray-400 uppercase tracking-wider block mb-2">New Room Identifier</label>
                <input
                  type="text"
                  value={editingClassName}
                  onChange={(e) => setEditingClassName(e.target.value)}
                  className="w-full bg-[#f8faff] rounded-2xl px-5 py-4 border-2 border-slate-100 focus:border-cyan-500 focus:bg-white outline-none text-gray-800 font-bold text-base transition-all shadow-xs"
                />
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 bg-gray-50 text-gray-500 py-3.5 rounded-xl font-black text-xs hover:bg-gray-100 active:scale-95 transition-all"
                >
                  Dismiss
                </button>
                <button
                  onClick={handleEditClassSubmit}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-cyan-500 text-white py-3.5 rounded-xl font-black text-xs shadow-md hover:opacity-95 active:scale-95 transition-all"
                >
                  Commit Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4C. BEAUTIFUL CUSTOM DELETE CONFIRMATION MODAL */}
      {deleteModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div 
            onClick={() => setDeleteModal({ isOpen: false, classId: "", className: "" })}
            className="absolute inset-0 bg-rose-950/20 backdrop-blur-xs transition-opacity duration-300"
          />
          <div className="bg-white rounded-[28px] md:rounded-[32px] w-full max-w-md p-6 md:p-8 shadow-2xl relative z-10 border border-gray-100 transform scale-100 transition-all">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-600">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-xl font-black text-gray-800">Delete Class</h3>
                <p className="text-sm text-gray-500">This action cannot be undone</p>
              </div>
            </div>
            <p className="text-gray-600 text-sm mb-6">
              Are you sure you want to delete <strong className="text-gray-900">"{deleteModal.className}"</strong>? All attendance logs inside this module will be permanently wiped out from Firestore nodes.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteModal({ isOpen: false, classId: "", className: "" })}
                className="flex-1 bg-gray-100 text-gray-600 py-4 rounded-2xl font-black text-sm hover:bg-gray-200 active:scale-95 transition-all"
              >
                Go Back
              </button>
              <button
                onClick={handleConfirmDelete}
                className="flex-1 bg-rose-600 text-white py-4 rounded-2xl font-black text-sm shadow-lg shadow-rose-100 hover:bg-rose-700 active:scale-95 transition-all"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
}
