"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { doc, getDoc, setDoc, collection, getDocs, limit, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getAuth } from "firebase/auth";

import {
  Building2,
  Upload,
  Palette,
  FileText,
  Phone,
  MapPin,
  User,
  Save,
  Sparkles,
  CheckCircle2,
  Home,
  BookOpen,
  ClipboardCheck,
  Wallet,
  Settings,
  Menu,
  X,
  GraduationCap,
  ChevronRight,
  AlertTriangle 
} from "lucide-react";

export default function SettingsPage() {
  const pathname = usePathname();

  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // MODAL CONFIRMATION STATE
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Dynamic Class ID State
  const [activeClassId, setActiveClassId] = useState<string>("");

  // FORM STATES
  const [schoolName, setSchoolName] = useState("");
  const [schoolLogo, setSchoolLogo] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [schoolPhone, setSchoolPhone] = useState("");
  const [principalName, setPrincipalName] = useState("");
  const [reportFooter, setReportFooter] = useState("");
  const [themeColor, setThemeColor] = useState("#4f46e5");

  // REPORT SETTINGS
  const [showAttendance, setShowAttendance] = useState(true);
  const [showQuizMarks, setShowQuizMarks] = useState(true);
  const [showHomework, setShowHomework] = useState(true);
  const [showGrade, setShowGrade] = useState(true);
  const [showTeacherRemarks, setShowTeacherRemarks] = useState(true);

  // DYNAMIC CLASS ID RESOLVER (FIRESTORE BACKUP + SESSION STORAGE)
  useEffect(() => {
    const resolveClassId = async () => {
      if (typeof window !== "undefined") {
        const savedId = sessionStorage.getItem("activeClassId");
        if (savedId) {
          setActiveClassId(savedId);
          return;
        }
      }

      try {
        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) return;

        const classesRef = collection(db, "teachers", user.uid, "classes");
        const q = query(classesRef, limit(1));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          const firstClassId = querySnapshot.docs[0].id;
          setActiveClassId(firstClassId);
          if (typeof window !== "undefined") {
            sessionStorage.setItem("activeClassId", firstClassId);
          }
        }
      } catch (error) {
        console.error("Error resolving class routing:", error);
      }
    };

    resolveClassId();
  }, [pathname]);

  // FETCH FIREBASE SETTINGS
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const settingsRef = doc(db, "settings", "school");
        const snapshot = await getDoc(settingsRef);

        if (snapshot.exists()) {
          const data = snapshot.data();
          setSchoolName(data.schoolName || "");
          setSchoolLogo(data.schoolLogo || "");
          setSchoolAddress(data.schoolAddress || "");
          setSchoolPhone(data.schoolPhone || "");
          setPrincipalName(data.principalName || "");
          setReportFooter(data.reportFooter || "");
          setThemeColor(data.themeColor || "#4f46e5");
          setShowAttendance(data.showAttendance ?? true);
          setShowQuizMarks(data.showQuizMarks ?? true);
          setShowHomework(data.showHomework ?? true);
          setShowGrade(data.showGrade ?? true);
          setShowTeacherRemarks(data.showTeacherRemarks ?? true);
        }
      } catch (error) {
        console.error("Error loading configs:", error);
      }
    };

    fetchSettings();
  }, []);

  // ACTUAL FIREBASE SAVE FUNCTION
  const handleConfirmSave = async () => {
    setShowConfirmModal(false); 
    try {
      setLoading(true);
      await setDoc(doc(db, "settings", "school"), {
        schoolName,
        schoolLogo,
        schoolAddress,
        schoolPhone,
        principalName,
        reportFooter,
        themeColor,
        showAttendance,
        showQuizMarks,
        showHomework,
        showGrade,
        showTeacherRemarks,
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error(error);
      alert("Failed To Save Settings");
    } finally {
      setLoading(false);
    }
  };

  // Dynamic Routes Setup mapping
  const dashboardRoute = "/dashboard";
  const classesRoute = "/dashboard/class";     
  const attendanceRoute = "/dashboard/attendance"; 
  const feesRoute = "/dashboard/fees";              
  const settingsRoute = "/dashboard/settings";

  return (
    <div className="min-h-screen flex bg-[#edf3ff] overflow-x-hidden relative font-sans antialiased selection:bg-indigo-500 selection:text-white">
      
      {/* ─── DYNAMIC PERMISSION MODAL (IMAGE DITTO MATCH) ─── */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-[99] flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl border border-gray-50 flex flex-col items-center text-center relative animate-scaleUp">
            
            {/* Warning Circle Icon */}
            <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center mb-5 border border-red-100">
              <AlertTriangle size={32} className="text-[#e11d48]" />
            </div>

            {/* Modal Heading */}
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">
              Save Changes?
            </h3>

            {/* Modal Description */}
            <p className="text-xs text-gray-500 font-medium leading-relaxed mt-3 px-2">
              Are you sure you want to update <span className="text-[#e11d48] font-extrabold">"{schoolName || "School Settings"}"</span>? This action will overwrite existing configuration data.
            </p>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 w-full mt-7">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-slate-700 font-bold py-3.5 px-4 rounded-2xl text-xs transition-colors active:scale-95"
              >
                No, Keep It
              </button>
              <button
                onClick={handleConfirmSave}
                className="flex-1 bg-[#e11d48] hover:bg-red-700 text-white font-bold py-3.5 px-4 rounded-2xl text-xs shadow-lg shadow-red-500/20 transition-colors active:scale-95"
              >
                Yes, Save
              </button>
            </div>
          </div>
        </div>
      )}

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
        <div className="flex flex-col h-full justify-between">
          <div>
            {/* MOBILE LOGO & CLOSE BUTTON */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 flex items-center justify-center shadow-md">
                  <GraduationCap size={24} className="text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-black bg-gradient-to-r from-blue-700 to-cyan-500 bg-clip-text text-transparent">
                    EduTrack
                  </h1>
                  <p className="text-[10px] text-gray-400 font-bold">Tuition SaaS Dashboard</p>
                </div>
              </div>
              
              <button 
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200"
              >
                <X size={16} />
              </button>
            </div>

            {/* NAVIGATION LINKS (MOBILE) */}
            <nav className="space-y-3">
              <Link href={dashboardRoute} className="flex items-center justify-between px-4 py-4 rounded-2xl font-bold text-gray-600 hover:bg-indigo-50 transition-all text-[16px]">
                <div className="flex items-center gap-4">
                  <Home size={22} /> Dashboard
                </div>
              </Link>
              <Link href={classesRoute} className="flex items-center gap-4 px-4 py-4 rounded-2xl font-bold text-gray-600 hover:bg-indigo-50 transition-all text-[16px]">
                <BookOpen size={22} /> Classes
              </Link>
              <Link href={attendanceRoute} className="flex items-center gap-4 px-4 py-4 rounded-2xl font-bold text-gray-600 hover:bg-indigo-50 transition-all text-[16px]">
                <ClipboardCheck size={22} /> Attendance
              </Link>
              <Link href={feesRoute} className="flex items-center gap-4 px-4 py-4 rounded-2xl font-bold text-gray-600 hover:bg-indigo-50 transition-all text-[16px]">
                <Wallet size={22} /> Fees 
              </Link>
              <Link href={settingsRoute} className="flex items-center gap-4 px-4 py-4 rounded-2xl font-bold bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition-all text-[16px]">
                <Settings size={22} /> Settings
              </Link>
            </nav>
          </div>

          {/* PREMIUM UPGRADE CARD & USER ICON FOR MOBILE BOTTOM */}
          <div className="space-y-4 mb-4">
            <div className="bg-gradient-to-b from-purple-600 via-indigo-600 to-cyan-500 rounded-[28px] p-5 text-white relative overflow-hidden shadow-xl">
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles size={20} className="text-white" />
                  <h3 className="font-black text-lg tracking-tight">EduTrack Pro</h3>
                </div>
                <p className="text-xs text-white/90 leading-relaxed mb-4 font-medium">
                  Smart tuition management with modern dashboard & automation.
                </p>
                <button className="w-full bg-white text-indigo-700 font-extrabold text-sm py-3 px-4 rounded-xl shadow-md active:scale-95 transition-transform">
                  Premium UI
                </button>
              </div>
            </div>
            <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
              <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-white font-black text-sm">N</div>
              <span className="font-bold text-gray-700 text-sm">Admin Account</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. DESKTOP PERMANENT SIDEBAR */}
      <aside className="hidden lg:flex flex-col justify-between w-[290px] xl:w-[320px] bg-white border-r border-indigo-50 p-6 xl:p-8 shrink-0 sticky top-0 h-screen">
        <div>
          {/* LOGO AREA AREA */}
          <div className="flex items-center gap-4 mb-10 pl-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <GraduationCap size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-black bg-gradient-to-r from-indigo-900 to-cyan-500 bg-clip-text text-transparent tracking-tight">
                EduTrack
              </h1>
              <p className="text-xs text-gray-400 font-bold mt-0.5">Tuition SaaS Dashboard</p>
            </div>
          </div>

          {/* SIDEBAR NAVIGATION LINKS */}
          <nav className="space-y-1.5">
            <Link href={dashboardRoute} className="flex items-center justify-between px-5 py-4 rounded-2xl font-extrabold text-gray-600 hover:bg-indigo-50/70 hover:text-indigo-600 transition-all group text-[16px] xl:text-[17px]">
              <div className="flex items-center gap-4">
                <Home size={24} className="text-gray-500 group-hover:text-indigo-600 transition-colors" /> Dashboard
              </div>
            </Link>
            
            <Link href={classesRoute} className="flex items-center gap-4 px-5 py-4 rounded-2xl font-extrabold text-gray-600 hover:bg-indigo-50/70 hover:text-indigo-600 transition-all group text-[16px] xl:text-[17px]">
              <BookOpen size={24} className="text-gray-500 group-hover:text-indigo-600 transition-colors" /> Classes
            </Link>
            
            <Link href={attendanceRoute} className="flex items-center gap-4 px-5 py-4 rounded-2xl font-extrabold text-gray-600 hover:bg-indigo-50/70 hover:text-indigo-600 transition-all group text-[16px] xl:text-[17px]">
              <ClipboardCheck size={24} className="text-gray-500 group-hover:text-indigo-600 transition-colors" /> Attendance
            </Link>
            
            <Link href={feesRoute} className="flex items-center gap-4 px-5 py-4 rounded-2xl font-extrabold text-gray-600 hover:bg-indigo-50/70 hover:text-indigo-600 transition-all group text-[16px] xl:text-[17px]">
              <Wallet size={24} className="text-gray-500 group-hover:text-indigo-600 transition-colors" /> Fees 
            </Link>

            {/* SETTINGS IS ACTIVE PAGE */}
            <Link href={settingsRoute} className="flex items-center justify-between px-5 py-4 rounded-[22px] font-extrabold bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-xl shadow-blue-500/25 transition-all text-[16px] xl:text-[17px]">
              <div className="flex items-center gap-4">
                <Settings size={24} /> Settings
              </div>
              <ChevronRight size={18} className="text-white/90" />
            </Link>
          </nav>
        </div>

        {/* PRO UPGRADE CARD & USER ICON AT THE BOTTOM */}
        <div className="space-y-5">
          <div className="bg-gradient-to-b from-purple-600 via-blue-600 to-cyan-400 rounded-[32px] p-6 text-white relative overflow-hidden shadow-xl shadow-blue-500/10">
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={22} className="text-white" />
                <h3 className="font-black text-xl tracking-tight">EduTrack Pro</h3>
              </div>
              <p className="text-xs text-white/95 leading-relaxed mb-5 font-semibold">
                Smart tuition management with modern dashboard & automation.
              </p>
              <button className="w-full bg-white text-blue-700 font-black text-sm py-3.5 px-4 rounded-2xl shadow-md active:scale-95 transition-transform tracking-wide">
                Premium UI
              </button>
            </div>
          </div>

          {/* LOWER PROFILE SECTION */}
          <div className="flex items-center gap-3 pt-3 border-t border-indigo-50 pl-1">
            <div className="w-10 h-10 rounded-full bg-[#111827] flex items-center justify-center text-white font-black text-sm shadow-md cursor-pointer hover:opacity-90 transition-opacity">
              N
            </div>
            <div className="leading-none">
              <h4 className="font-bold text-gray-800 text-sm">Admin Account</h4>
              <p className="text-[10px] text-gray-400 font-bold mt-0.5">Workspace Active</p>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER CONTENT BODY */}
      <main className="flex-1 min-w-0 flex flex-col">
        
        {/* MOBILE TOPBAR */}
        <header className="lg:hidden bg-white border-b border-indigo-100 px-4 py-4 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center">
              <GraduationCap size={20} className="text-white" />
            </div>
            <div>
              <span className="font-black text-gray-800 text-base tracking-tight block">EduTrack</span>
              <span className="text-[9px] text-gray-400 font-bold -mt-1 block">Tuition SaaS</span>
            </div>
          </div>
          <button 
            onClick={() => setIsMobileMenuOpen(true)}
            className="p-2 rounded-xl bg-gray-50 border border-gray-100 text-gray-700"
          >
            <Menu size={22} />
          </button>
        </header>

        {/* SETTINGS CONTENT WRAPPER */}
        <div className="p-4 md:p-8 flex-1">
          {/* HEADER */}
          <div className="relative overflow-hidden rounded-[30px] md:rounded-[45px] bg-gradient-to-br from-[#312e81] via-[#2563eb] to-[#06b6d4] p-6 md:p-10 shadow-[0_20px_80px_rgba(37,99,235,0.35)]">
            <div className="absolute top-0 right-0 w-[180px] md:w-[300px] h-[180px] md:h-[300px] rounded-full bg-white/10 blur-3xl" />
            <div className="relative z-10">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-[24px] md:rounded-[30px] bg-white/10 backdrop-blur-xl flex items-center justify-center border border-white/20">
                  <Sparkles size={32} className="text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white break-words">
                    Settings
                  </h1>
                  <p className="text-white/80 mt-2 text-sm md:text-lg font-medium">
                    Manage School Branding & PDF Reports 🚀
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* CONTENT GRID */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* SCHOOL SETTINGS */}
            <div className="bg-white/80 backdrop-blur-2xl rounded-[30px] md:rounded-[40px] p-5 md:p-8 shadow-[0_10px_40px_rgba(0,0,0,0.05)] border border-white/40">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-gradient-to-r from-indigo-600 to-cyan-500 flex items-center justify-center text-white">
                  <Building2 size={28} />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-slate-800">School Settings</h2>
                  <p className="text-gray-500 text-sm md:text-base font-medium">Manage Your School Branding</p>
                </div>
              </div>

              {/* SCHOOL NAME */}
              <div className="mb-6">
                <label className="font-extrabold text-slate-700 text-sm md:text-base">School Name</label>
                <div className="mt-3 flex items-center gap-4 bg-gray-100 rounded-2xl px-4 md:px-5 py-4 border border-transparent focus-within:border-indigo-500 focus-within:bg-white transition-all">
                  <Building2 className="text-slate-400 shrink-0" size={22} />
                  <input
                    type="text"
                    placeholder="Enter School Name"
                    value={schoolName}
                    onChange={(e) => setSchoolName(e.target.value)}
                    className="bg-transparent outline-none w-full text-slate-900 font-semibold text-sm md:text-[16px] placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* LOGO */}
              <div className="mb-6">
                <label className="font-extrabold text-slate-700 text-sm md:text-base">School Logo URL</label>
                <div className="mt-3 flex items-center gap-4 bg-gray-100 rounded-2xl px-4 md:px-5 py-4 border border-transparent focus-within:border-indigo-500 focus-within:bg-white transition-all">
                  <Upload className="text-slate-400 shrink-0" size={22} />
                  <input
                    type="text"
                    placeholder="Paste Logo URL"
                    value={schoolLogo}
                    onChange={(e) => setSchoolLogo(e.target.value)}
                    className="bg-transparent outline-none w-full text-slate-900 font-semibold text-sm md:text-[16px] placeholder:text-gray-400"
                  />
                </div>
                {schoolLogo && (
                  <div className="mt-5">
                    <img
                      src={schoolLogo}
                      alt="Logo"
                      className="w-24 h-24 md:w-28 md:h-28 rounded-[24px] md:rounded-3xl object-cover border-4 border-white shadow-xl"
                    />
                  </div>
                )}
              </div>

              {/* ADDRESS */}
              <div className="mb-6">
                <label className="font-extrabold text-slate-700 text-sm md:text-base">School Address</label>
                <div className="mt-3 flex items-center gap-4 bg-gray-100 rounded-2xl px-4 md:px-5 py-4 border border-transparent focus-within:border-indigo-500 focus-within:bg-white transition-all">
                  <MapPin className="text-slate-400 shrink-0" size={22} />
                  <input
                    type="text"
                    placeholder="Enter School Address"
                    value={schoolAddress}
                    onChange={(e) => setSchoolAddress(e.target.value)}
                    className="bg-transparent outline-none w-full text-slate-900 font-semibold text-sm md:text-[16px] placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* PHONE */}
              <div className="mb-6">
                <label className="font-extrabold text-slate-700 text-sm md:text-base">School Phone</label>
                <div className="mt-3 flex items-center gap-4 bg-gray-100 rounded-2xl px-4 md:px-5 py-4 border border-transparent focus-within:border-indigo-500 focus-within:bg-white transition-all">
                  <Phone className="text-slate-400 shrink-0" size={22} />
                  <input
                    type="text"
                    placeholder="Enter School Phone"
                    value={schoolPhone}
                    onChange={(e) => setSchoolPhone(e.target.value)}
                    className="bg-transparent outline-none w-full text-slate-900 font-semibold text-sm md:text-[16px] placeholder:text-gray-400"
                  />
                </div>
              </div>

              {/* PRINCIPAL */}
              <div>
                <label className="font-extrabold text-slate-700 text-sm md:text-base">Principal Name</label>
                <div className="mt-3 flex items-center gap-4 bg-gray-100 rounded-2xl px-4 md:px-5 py-4 border border-transparent focus-within:border-indigo-500 focus-within:bg-white transition-all">
                  <User className="text-slate-400 shrink-0" size={22} />
                  <input
                    type="text"
                    placeholder="Enter Principal Name"
                    value={principalName}
                    onChange={(e) => setPrincipalName(e.target.value)}
                    className="bg-transparent outline-none w-full text-slate-900 font-semibold text-sm md:text-[16px] placeholder:text-gray-400"
                  />
                </div>
              </div>
            </div>

            {/* PDF SETTINGS */}
            <div className="bg-white/80 backdrop-blur-2xl rounded-[30px] md:rounded-[40px] p-5 md:p-8 shadow-[0_10px_40px_rgba(0,0,0,0.05)] border border-white/40">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-gradient-to-r from-pink-500 to-purple-500 flex items-center justify-center text-white">
                  <FileText size={28} />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-slate-800">PDF Settings</h2>
                  <p className="text-gray-500 text-sm md:text-base font-medium">Customize Report Design</p>
                </div>
              </div>

              {/* FOOTER TEXTAREA */}
              <div className="mb-6">
                <label className="font-extrabold text-slate-700 text-sm md:text-base">Report Footer</label>
                <textarea
                  placeholder="Powered By EduTrack"
                  value={reportFooter}
                  onChange={(e) => setReportFooter(e.target.value)}
                  className="mt-3 w-full bg-gray-100 rounded-2xl p-4 md:p-5 outline-none text-slate-900 font-semibold text-sm md:text-[16px] placeholder:text-gray-400 min-h-[120px] border border-transparent focus:border-indigo-500 focus:bg-white transition-all"
                />
              </div>

              {/* THEME COLOR */}
              <div className="mb-8">
                <label className="font-extrabold text-slate-700 text-sm md:text-base">Theme Color</label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 mt-4">
                  <div
                    className="w-20 h-20 rounded-3xl border-4 border-white shadow-xl shrink-0"
                    style={{ background: themeColor }}
                  />
                  <div className="flex items-center gap-4 bg-gray-100 rounded-2xl px-4 md:px-5 py-4 flex-1 border border-transparent focus-within:border-indigo-500 focus-within:bg-white transition-all">
                    <Palette className="text-slate-400 shrink-0" />
                    <input
                      type="color"
                      value={themeColor}
                      onChange={(e) => setThemeColor(e.target.value)}
                      className="w-full h-14 border-none bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* REPORT TOGGLES */}
              <div className="space-y-4">
                <ToggleItem title="Show Attendance" value={showAttendance} onChange={setShowAttendance} />
                <ToggleItem title="Show Quiz Marks" value={showQuizMarks} onChange={setShowQuizMarks} />
                <ToggleItem title="Show Homework" value={showHomework} onChange={setShowHomework} />
                <ToggleItem title="Show Grade" value={showGrade} onChange={setShowGrade} />
                <ToggleItem title="Show Teacher Remarks" value={showTeacherRemarks} onChange={setShowTeacherRemarks} />
              </div>

              {/* SAVE BUTTON - MODAL TRIGGER KAREGA */}
              <button
                onClick={() => setShowConfirmModal(true)}
                disabled={loading}
                className="mt-10 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 text-white py-4 md:py-5 rounded-[22px] md:rounded-[25px] font-black text-lg md:text-xl shadow-[0_15px_40px_rgba(37,99,235,0.3)] hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-4"
              >
                {saved ? (
                  <>
                    <CheckCircle2 size={24} /> Settings Saved
                  </>
                ) : (
                  <>
                    <Save size={24} /> {loading ? "Saving..." : "Save Settings"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

// TOGGLE COMPONENT
function ToggleItem({ title, value, onChange }: any) {
  return (
    <div className="flex items-center justify-between gap-4 bg-gray-100 rounded-2xl px-4 md:px-5 py-4">
      <h3 className="font-extrabold text-slate-800 text-sm md:text-[16px] break-words">{title}</h3>
      <button
        onClick={() => onChange(!value)}
        className={`relative min-w-[56px] w-14 h-8 rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
          value ? "bg-[#e11d48]" : "bg-gray-300"
        }`}
      >
        <div
          className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-transform duration-200 ease-in-out shadow-sm ${
            value ? "transform translate-x-7" : "transform translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}
