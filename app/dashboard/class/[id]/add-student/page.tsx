"use client"; 

import { useEffect, useState, ChangeEvent } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Camera,
  User,
  Phone,
  Hash,
  UserSquare2,
  ShieldCheck,
  Wallet,
  Sparkles,
  GraduationCap,
  Save,
  CheckCircle,
  AlertTriangle,
} from "lucide-react";
import {
  addDoc,
  collection,
  doc,
  updateDoc,
  increment,
  getDocs,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getAuth } from "firebase/auth";

export default function AddStudentPage() {
  const router = useRouter();
  const params = useParams();
  
  const classId = params && params.id ? String(params.id) : "";
  const auth = getAuth();
  const teacherId = auth.currentUser?.uid || "P0ftJwpbMOTOipuWogqJbUSNz3L2";

  // Form States
  const [loading, setLoading] = useState(false);
  const uploading = false; // Locked since upload is disabled
  
  const [previewImage] = useState(""); 
  const [imageUrl] = useState(""); 

  const [fullName, setFullName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [fatherWhatsapp, setFatherWhatsapp] = useState("");
  const [personalWhatsapp, setPersonalWhatsapp] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [monthlyFee, setMonthlyFee] = useState("1500");

  const [notification, setNotification] = useState<{
    show: boolean;
    type: "success" | "warning" | "error";
    title: string;
    message: string;
    action?: () => void;
  }>({ show: false, type: "success", title: "", message: "" });

  const defaultImage = `https://ui-avatars.com/api/?name=${fullName ? encodeURIComponent(fullName) : "Student"}&background=10b981&color=fff&size=300`;

  // Auto Roll Number Counter
  useEffect(() => {
    const generateRollNumber = async () => {
      if (!classId || !teacherId) return;
      try {
        const studentsRef = collection(
          db,
          "teachers",
          String(teacherId),
          "classes",
          String(classId),
          "students"
        );
        const snapshot = await getDocs(studentsRef);
        setRollNumber(String(snapshot.size + 1));
      } catch (error) {
        console.error("Roll number error: ", error);
      }
    };
    generateRollNumber();
  }, [classId, teacherId]);

  // TRIGGER UPGRADE PLAN NOTIFICATION ON CLICK
  const handlePhotoClick = (e: React.MouseEvent) => {
    e.preventDefault(); // Default file opener ko rokne ke liye
    setNotification({
      show: true,
      type: "warning",
      title: "Upgrade Plan",
      message: "Jani, custom pictures upload karne ke liye apna plan upgrade karein!",
    });
  };

  // FIRESTORE SUBMISSION
  const handleAddStudent = async () => {
    if (!fullName || !fatherName || !fatherWhatsapp || !personalWhatsapp || !monthlyFee) {
      setNotification({
        show: true,
        type: "warning",
        title: "Fields Missing",
        message: "Jani, data save karne ke liye saari fields fill karna zaroori hain!",
      });
      return;
    }

    try {
      setLoading(true);
      const finalStudentData = {
        image: imageUrl || defaultImage, 
        fullName,
        fatherName,
        fatherWhatsapp,
        personalWhatsapp,
        rollNumber: rollNumber || "1",
        monthlyFee: Number(monthlyFee),
        paidFee: 0,
        remainingFee: Number(monthlyFee),
        feeStatus: "Unpaid",
        attendance: "Present",
        attendancePercentage: 100,
        presentCount: 1,
        absentCount: 0,
        quizObtained: 0,
        quizTotal: 0,
        homeworkStatus: "No Homework",
        teacherRemarks: "No Remarks",
        grade: "-",
        status: "active",
        createdAt: Date.now(),
      };

      await addDoc(
        collection(db, "teachers", String(teacherId), "classes", String(classId), "students"),
        finalStudentData
      );

      const classRef = doc(db, "teachers", String(teacherId), "classes", String(classId));
      await updateDoc(classRef, { students: increment(1) });

      setNotification({
        show: true,
        type: "success",
        title: "Maza Ajaa Mere Jaan!",
        message: "Student premium list mein kamyabi se register ho chuka hai.",
        action: () => router.push(`/dashboard/class/${classId}`),
      });
    } catch (error) {
      setNotification({
        show: true,
        type: "error",
        title: "Database Error",
        message: "Student data save nahi ho saka.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#111111] overflow-x-hidden relative pb-12 flex flex-col justify-between">
      <div>
        {/* Top Dark Header */}
        <div className="relative w-full bg-[#0b0f19] pt-5 pb-24 rounded-b-[38px] shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0b0f19] via-[#111827] to-[#042f2e] opacity-95 rounded-b-[38px]" />
          
          <div className="flex items-center justify-between relative z-10 w-full px-6 md:px-12 max-w-full mx-auto">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => router.back()}
              className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-white backdrop-blur-md border border-white/5"
            >
              <ArrowLeft size={20} />
            </motion.button>

            <div className="text-center flex-1">
              <div className="flex items-center gap-2 justify-center">
                <GraduationCap size={26} className="text-[#10b981]" />
                <h1 className="text-xl md:text-2xl font-black text-white tracking-tight">
                  Add Student
                </h1>
              </div>
              <p className="text-white/60 mt-0.5 text-[10px] font-bold tracking-widest uppercase">
                Premium Admission Panel
              </p>
            </div>
            <div className="w-10"></div>
          </div>

          {/* Profile Section inside header */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 relative z-10 w-full max-w-full px-2 mx-auto flex flex-col items-center justify-center"
          >
            <div className="relative w-[105px] h-[105px]">
              <div className="absolute inset-0 rounded-full bg-[#10b981] blur-md opacity-30" />
              <div className="relative w-full h-full rounded-full overflow-hidden border-4 border-[#10b981] shadow-2xl bg-[#161f38]">
                <Image
                  src={previewImage || imageUrl || defaultImage}
                  alt="student preview"
                  fill
                  sizes="105px"
                  className="object-cover"
                  unoptimized
                  priority
                />
              </div>
              
              <button 
                onClick={handlePhotoClick}
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#10b981] hover:bg-emerald-400 flex items-center justify-center text-black cursor-pointer shadow-lg border-2 border-[#0b0f19] z-10"
              >
                <Camera size={14} />
              </button>

              {uploading && (
                <div className="absolute inset-0 rounded-full bg-black/85 flex flex-col items-center justify-center text-white text-[9px] font-black tracking-widest z-20 animate-pulse">
                  SYNCING...
                </div>
              )}
            </div>

            <h2 className="text-4xl md:text-5xl font-black text-white mt-3 text-center tracking-tight px-4 max-w-full truncate drop-shadow-md">
              {fullName || "Student Name"}
            </h2>

            <div className="flex flex-wrap justify-center gap-2.5 mt-4 w-full px-2 max-w-4xl">
              <TagCard icon={<Hash size={14} className="text-[#10b981]" />} title="Roll No" value={rollNumber || "-"} />
              <TagCard icon={<Wallet size={14} className="text-[#10b981]" />} title="Monthly Fee" value={monthlyFee ? `Rs ${monthlyFee}` : "Rs 0"} />
              <TagCard icon={<ShieldCheck size={14} className="text-[#10b981]" />} title="Status" value="Active" />
            </div>
          </motion.div>
        </div>

        {/* Main White Card Form Container */}
        <div className="px-4 md:px-8 -mt-12 relative z-20 w-full max-w-[1600px] mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[32px] p-6 md:p-10 pb-12 shadow-[0_20px_50px_rgba(0,0,0,0.02)] border border-gray-100 w-full flex flex-col justify-between"
          >
            <div>
              <SectionTitle icon={<User size={18} className="text-[#10b981]" />} title="Basic Information" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-x-8 md:gap-y-6 mt-8">
                <InputBox label="Full Name" icon={<User size={18} />} placeholder="Enter student full name" value={fullName} onChange={setFullName} />
                <InputBox label="Father Name" icon={<UserSquare2 size={18} />} placeholder="Enter father name" value={fatherName} onChange={setFatherName} />
                <InputBox label="Father WhatsApp" icon={<Phone size={18} />} placeholder="+92 3xx xxxxxxx" value={fatherWhatsapp} onChange={setFatherWhatsapp} />
                <InputBox label="Personal WhatsApp" icon={<Phone size={18} />} placeholder="+92 3xx xxxxxxx" value={personalWhatsapp} onChange={setPersonalWhatsapp} />
                <InputBox label="Roll Number" icon={<Hash size={18} />} placeholder="Auto Generated" value={rollNumber} disabled />
                <InputBox label="Monthly Fee" icon={<Wallet size={18} />} placeholder="1500" type="number" value={monthlyFee} onChange={setMonthlyFee} />
              </div>

              {/* Enhanced Info Banner */}
              <div className="mt-8 bg-[#fafafa] rounded-2xl p-5 border border-gray-200/80 flex items-center gap-4">
                <div className="w-[44px] h-[44px] rounded-xl bg-black flex items-center justify-center text-[#10b981] shadow-md shrink-0">
                  <Sparkles size={18} />
                </div>
                <div>
                  <h4 className="text-xs font-black text-gray-900 uppercase tracking-wider">Smart Student System</h4>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed font-semibold">
                    Roll numbers auto-generate, attendance initializes, reports and ledger activate automatically.
                  </p>
                </div>
              </div>
            </div>

            {/* Premium action button */}
            <motion.button
              whileHover={{ scale: uploading ? 1 : 1.001 }}
              whileTap={{ scale: uploading ? 1 : 0.999 }}
              onClick={handleAddStudent}
              disabled={loading || uploading}
              className="mt-8 w-full bg-[#111111] hover:bg-black py-4 rounded-xl text-white font-bold text-sm shadow-xl flex items-center justify-center gap-2.5 transition-all disabled:opacity-40"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-[#10b981] border-t-transparent rounded-full animate-spin" />
                  Saving Profile...
                </span>
              ) : uploading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                  Waiting For Photo Sync...
                </span>
              ) : (
                <>
                  <Save size={18} className="text-[#10b981]" />
                  <span>Create Student</span>
                </>
              )}
            </motion.button>
          </motion.div>
        </div>
      </div>

      {/* Notification Layer */}
      <AnimatePresence>
        {notification.show && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => {
                if (!loading && notification.type !== "success") {
                  setNotification((prev) => ({ ...prev, show: false }));
                }
              }}
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 30 }}
              transition={{ type: "spring", damping: 25, stiffness: 350 }}
              className="bg-white rounded-[24px] p-6 shadow-2xl max-w-sm w-full text-center relative z-10 border border-gray-100"
            >
              <div className="mx-auto flex items-center justify-center w-12 h-12 rounded-full mb-3 bg-gray-50">
                {notification.type === "success" && <CheckCircle size={28} className="text-[#10b981]" />}
                {notification.type === "warning" && <AlertTriangle size={28} className="text-amber-500" />}
                {notification.type === "error" && <AlertTriangle size={28} className="text-rose-500" />}
              </div>

              <h3 className="text-lg font-black text-gray-900 tracking-tight">
                {notification.title}
              </h3>
              <p className="text-xs font-semibold text-gray-500 mt-1 leading-relaxed px-1">
                {notification.message}
              </p>

              <button
                onClick={() => {
                  setNotification((prev) => ({ ...prev, show: false }));
                  if (notification.action) notification.action();
                }}
                className={`mt-5 w-full py-3.5 rounded-xl font-bold text-xs text-white shadow-md transition-all active:scale-95 ${
                  notification.type === "success" ? "bg-[#10b981] shadow-emerald-500/10" : "bg-black shadow-gray-900/10"
                }`}
              >
                {notification.type === "success" ? "Maza Aya!" : "Okay, Got It"}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TagCard({ icon, title, value }: any) {
  return (
    <div className="px-5 py-3 rounded-xl bg-white/5 border border-white/10 text-white flex items-center gap-2.5 flex-1 min-w-[125px] justify-center backdrop-blur-md shadow-lg">
      <div className="shrink-0">{icon}</div>
      <div className="text-left">
        <p className="text-[9px] text-white/40 uppercase font-black tracking-widest">{title}</p>
        <h3 className="font-black text-base tracking-tight text-white mt-0.5">{value}</h3>
      </div>
    </div>
  );
}

function SectionTitle({ icon, title }: any) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-[#fafafa] flex items-center justify-center border border-gray-200/50 shadow-sm">
        {icon}
      </div>
      <h2 className="text-lg font-black text-gray-900 tracking-tight">{title}</h2>
    </div>
  );
}

function InputBox({ label, icon, placeholder, value, onChange, type = "text", disabled = false }: any) {
  return (
    <div className="w-full text-left">
      <label className="text-[11px] font-black text-gray-500 tracking-wider uppercase px-1">{label}</label>
      <motion.div 
        whileFocus={{ scale: 1.001 }}
        className="mt-2 flex items-center gap-3 bg-[#fafafa] px-4 py-4 rounded-xl border border-gray-200 focus-within:border-black focus-within:bg-white transition-all shadow-sm focus-within:shadow-md"
      >
        <div className="text-gray-400 shrink-0 scale-105">{icon}</div>
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.value)}
          className="bg-transparent outline-none w-full text-sm font-bold text-[#111111] disabled:text-gray-400 placeholder:text-gray-400/80 tracking-wide"
        />
      </motion.div>
    </div>
  );
}
