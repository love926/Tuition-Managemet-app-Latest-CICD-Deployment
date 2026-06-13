"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  collection, 
  onSnapshot, 
  doc, 
  updateDoc, 
  addDoc, 
  serverTimestamp 
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getAuth } from "firebase/auth";
import {
  MoreVertical,
  ArrowLeft,
  Search,
  Wallet,
  CheckCircle2,
  TrendingUp,
  AlertCircle,
  X,
  Sparkles,
} from "lucide-react";
import BottomNav from "../../../components/BottomNav";

export default function SingleFeesPage() {
  const router = useRouter();
  const params = useParams();
  const classId = params.id;

  const auth = getAuth();
  const teacherId = auth.currentUser?.uid || "P0ftJwpbMOTOipuWogqJbUSNz3L2";

  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  // Custom UI Modals & Toast States 💎
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "" }>({
    message: "",
    type: "",
  });

  // Helper helper function to trigger luxury toasts
  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast({ message: "", type: "" });
    }, 4000);
  };

  // REAL TIME FETCH 🔥 (ROLL NO WISE SORTED)
  useEffect(() => {
    if (!classId || !teacherId) return;

    const unsubscribe = onSnapshot(
      collection(
        db,
        "teachers",
        String(teacherId),
        "classes",
        String(classId),
        "students"
      ),
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        // --- SORTING RESOLVED HERE BY ADDING (a: any, b: any) ---
        const sortedData = data.sort((a: any, b: any) => {
          const rollA = Number(a.rollNumber) || 0;
          const rollB = Number(b.rollNumber) || 0;
          return rollA - rollB;
        });

        setStudents(sortedData);
      },
      (error) => {
        console.log("Fees load error: ", error);
      }
    );

    return () => unsubscribe();
  }, [classId, teacherId]);

  // OPEN PREMIUM MODAL INSTEAD OF PROMPT
  const openPaymentModal = (student: any) => {
    setSelectedStudent(student);
    setCustomAmount(String(Number(student.monthlyFee) || 1500));
    setIsModalOpen(true);
  };

  // PAYMENT LOGIC TRIGGERED FROM CUSTOM MODAL 🔥
  const handleFeePaymentSubmit = async () => {
    if (!selectedStudent) return;

    try {
      setLoading(true);

      if (customAmount.trim() === "") {
        showToast("Please enter a valid amount", "error");
        setLoading(false);
        return;
      }

      const defaultFee = Number(selectedStudent.monthlyFee) || 1500;
      const paidAmount = Number(customAmount);
      const remaining = defaultFee - paidAmount;
      let feeStatus = "Unpaid";

      if (remaining <= 0) {
        feeStatus = "Paid";
      } else if (paidAmount > 0) {
        feeStatus = "Partial";
      }

      // 1️⃣ UPDATE STUDENT'S FEE DATA IN FIREBASE
      const studentDocRef = doc(
        db,
        "teachers",
        String(teacherId),
        "classes",
        String(classId),
        "students",
        selectedStudent.id
      );

      await updateDoc(studentDocRef, {
        paidFee: paidAmount,
        remainingFee: remaining,
        feeStatus,
      });

      // 2️⃣ ADD NOTIFICATION LOG
      const notificationsRef = collection(
        db,
        "teachers",
        String(teacherId),
        "classes",
        String(classId),
        "notifications"
      );

      let notificationMessage = "";
      if (feeStatus === "Paid") {
        notificationMessage = `🎉 Full Fee Received: PKR ${paidAmount} has been paid by ${selectedStudent.fullName} (Roll #${selectedStudent.rollNumber}).`;
      } else if (feeStatus === "Partial") {
        notificationMessage = `⚠️ Partial Fee Received: PKR ${paidAmount} paid by ${selectedStudent.fullName} (Roll #${selectedStudent.rollNumber}). Remaining Balance: PKR ${remaining}.`;
      } else {
        notificationMessage = `🛑 Fee status updated to Unpaid for ${selectedStudent.fullName} (Roll #${selectedStudent.rollNumber}).`;
      }

      await addDoc(notificationsRef, {
        title: "Fee Status Update",
        message: notificationMessage,
        type: "fee",
        studentId: selectedStudent.id,
        createdAt: serverTimestamp(),
      });

      setIsModalOpen(false);
      showToast("Fee Updated & Notification Generated Successfully 🎉", "success");
    } catch (error) {
      console.log(error);
      showToast("Payment Upgradation Failed!", "error");
    } finally {
      setLoading(false);
    }
  };

  // FILTER LOGIC
  const filteredStudents = students.filter((student) =>
    student.fullName?.toLowerCase().includes(search.toLowerCase())
  );

  // STATS COUNTERS
  const paidStudents = students.filter((student) => student.feeStatus === "Paid").length;
  const unpaidStudents = students.filter((student) => student.feeStatus !== "Paid").length;

  // CASH SUMMARIES
  const totalCollection = students.reduce((acc, student) => acc + Number(student.paidFee || 0), 0);
  const pendingCollection = students.reduce(
    (acc, student) => acc + Number(student.remainingFee ?? student.monthlyFee ?? 1500),
    0
  );

  return (
    <div className="min-h-screen bg-[#f4f7fb] pb-32 overflow-x-hidden relative">
      
      {/* BEAUTIFUL CUSTOM TOAST NOTIFICATION */}
      {toast.message && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md animate-bounce">
          <div className={`p-4 rounded-2xl shadow-2xl backdrop-blur-xl flex items-center gap-3 border ${
            toast.type === "success" 
              ? "bg-emerald-500/90 text-white border-emerald-400" 
              : "bg-rose-500/90 text-white border-rose-400"
          }`}>
            <Sparkles className="shrink-0" />
            <p className="text-sm font-bold tracking-wide">{toast.message}</p>
          </div>
        </div>
      )}

      {/* HEADER */}
      <div className="bg-gradient-to-r from-yellow-500 via-orange-500 to-amber-500 rounded-b-[35px] md:rounded-b-[45px] p-4 md:p-6 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl" />
        
        {/* TOP NAVBAR AREA */}
        <div className="flex items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-3 md:gap-4 min-w-0">
            <button
              onClick={() => router.back()}
              className="min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white/15 flex items-center justify-center backdrop-blur-xl transition-transform active:scale-95"
            >
              <ArrowLeft />
            </button>

            <div className="min-w-0">
              <h1 className="text-2xl md:text-4xl font-black break-words">Fees Management</h1>
              <p className="text-white/80 mt-1 text-sm md:text-base">Manage class fees</p>
            </div>
          </div>

          <button className="min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-white/15 flex items-center justify-center backdrop-blur-xl">
            <Search />
          </button>
        </div>

        {/* TOP GRID OVERVIEW STATS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 relative z-10">
          <div className="bg-white/10 rounded-[24px] md:rounded-3xl p-4 text-center backdrop-blur-xl">
            <h2 className="text-3xl md:text-4xl font-black">{students.length}</h2>
            <p className="text-white/70 text-sm md:text-base mt-1">Students</p>
          </div>

          <div className="bg-white/10 rounded-[24px] md:rounded-3xl p-4 text-center backdrop-blur-xl">
            <h2 className="text-3xl md:text-4xl font-black">{paidStudents}</h2>
            <p className="text-white/70 text-sm md:text-base mt-1">Paid</p>
          </div>

          <div className="bg-white/10 rounded-[24px] md:rounded-3xl p-4 text-center backdrop-blur-xl">
            <h2 className="text-3xl md:text-4xl font-black">{unpaidStudents}</h2>
            <p className="text-white/70 text-sm md:text-base mt-1">Pending</p>
          </div>
        </div>
      </div>

      {/* CONTENT INNER CONTAINER */}
      <div className="p-4 md:p-5">
        {/* SEARCH FILTER BAR */}
        <div className="bg-white rounded-[24px] md:rounded-[30px] p-4 shadow-sm flex items-center gap-3 mb-6">
          <Search className="text-gray-400 shrink-0" />
          <input
            type="text"
            placeholder="Search student..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full outline-none bg-transparent text-sm md:text-base"
          />
        </div>

        {/* PKR CASH SUMMARY CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-[24px] md:rounded-[30px] p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="min-w-[56px] w-14 h-14 rounded-2xl bg-green-100 flex items-center justify-center">
                <TrendingUp className="text-green-600" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl md:text-2xl font-black text-gray-800 break-words">
                  PKR {totalCollection}
                </h2>
                <p className="text-gray-500 text-sm md:text-base mt-1">Total Collection</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-[24px] md:rounded-[30px] p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="min-w-[56px] w-14 h-14 rounded-2xl bg-red-100 flex items-center justify-center">
                <Wallet className="text-red-600" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl md:text-2xl font-black text-gray-800 break-words">
                  PKR {pendingCollection}
                </h2>
                <p className="text-gray-500 text-sm md:text-base mt-1">Pending Fees</p>
              </div>
            </div>
          </div>
        </div>

        {/* MAIN STUDENTS LIST CARD CONTAINER */}
        <div className="bg-white rounded-[28px] md:rounded-[35px] p-4 md:p-5 shadow-sm">
          <div className="space-y-5">
            {filteredStudents.map((student, index) => (
              <div
                key={student.id}
                className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5 bg-gray-50 rounded-[24px] md:rounded-[25px] p-4"
              >
                {/* PROFILE SECTIONS */}
                <div className="flex items-start sm:items-center gap-4 min-w-0">
                  <div className="min-w-[32px] text-center font-bold text-gray-500">
                    {index + 1}
                  </div>

                  <img
                    src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                      student.fullName || "Student"
                    )}&background=4f46e5&color=fff&size=100`}
                    alt="avatar"
                    className="w-14 h-14 md:w-16 md:h-16 rounded-2xl object-cover shrink-0"
                  />

                  <div className="min-w-0">
                    <h2 className="text-base md:text-lg font-bold text-gray-800 break-words">
                      {student.fullName}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">Roll # {student.rollNumber}</p>
                    <p className="text-xs md:text-sm text-gray-400 mt-1 break-words">
                      Fee: PKR {student.monthlyFee || 1500}
                    </p>
                  </div>
                </div>

                {/* INTERACTIVE CONTROLS SECTION */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full xl:w-auto">
                  <button
                    disabled={loading}
                    onClick={() => openPaymentModal(student)}
                    className={`px-5 py-3 rounded-full font-bold text-sm transition-all flex items-center justify-center gap-2 w-full sm:w-auto active:scale-95 duration-200 shadow-sm ${
                      student.feeStatus === "Paid"
                        ? "bg-green-100 text-green-700 hover:bg-green-200"
                        : student.feeStatus === "Partial"
                        ? "bg-yellow-100 text-yellow-700 hover:bg-yellow-200"
                        : "bg-red-100 text-red-600 hover:bg-red-200"
                    }`}
                  >
                    {student.feeStatus === "Paid" ? (
                      <CheckCircle2 size={16} />
                    ) : (
                      <AlertCircle size={16} />
                    )}
                    {student.feeStatus || "Unpaid"}
                  </button>

                  <button className="min-w-[44px] w-full sm:w-11 h-11 rounded-2xl bg-gray-100 flex items-center justify-center transition-colors hover:bg-gray-200">
                    <MoreVertical className="text-gray-500" />
                  </button>
                </div>
              </div>
            ))}
            
            {filteredStudents.length === 0 && (
              <p className="text-center text-gray-400 py-4 text-sm">No students found.</p>
            )}
          </div>
        </div>
      </div>

      {/* LUXURY SLIDE-UP DIALOG OVERLAY MODAL (Replaces the ugly Prompt) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop Blur overlay */}
          <div 
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-md transition-opacity"
            onClick={() => setIsModalOpen(false)}
          />

          {/* Premium Form Card Box */}
          <div className="bg-white w-full max-w-md rounded-[32px] p-6 shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-black text-gray-800">Collect Student Fee</h3>
                <p className="text-xs text-gray-500 mt-0.5">{selectedStudent?.fullName}</p>
              </div>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="w-9 h-9 bg-gray-100 rounded-xl flex items-center justify-center text-gray-500 active:scale-90 transition-transform"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 mb-5">
              <span className="text-xs text-amber-700 font-bold block uppercase tracking-wider">Standard Base Fee</span>
              <span className="text-2xl font-black text-amber-600">PKR {selectedStudent?.monthlyFee || 1500}</span>
            </div>

            <div className="space-y-2 mb-6">
              <label className="text-xs font-bold text-gray-600 block px-1">Enter Received Amount</label>
              <div className="bg-gray-50 border-2 border-gray-100 focus-within:border-orange-400 rounded-2xl px-4 py-3 transition-colors flex items-center gap-2">
                <span className="font-extrabold text-gray-400 text-sm">PKR</span>
                <input 
                  type="number" 
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-transparent outline-none font-bold text-gray-800 text-lg"
                />
              </div>
            </div>

            {/* Action Triggers */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-1/2 py-3.5 bg-gray-100 text-gray-600 font-bold text-sm rounded-xl active:scale-95 transition-transform"
              >
                Keep It
              </button>
              <button
                disabled={loading}
                onClick={handleFeePaymentSubmit}
                className="w-1/2 py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black text-sm rounded-xl active:scale-95 transition-transform shadow-md shadow-orange-500/20 disabled:opacity-50"
              >
                {loading ? "Processing..." : "Update Fee"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FIXED MOBILE FOOTER NAVIGATION BAR */}
      <BottomNav />
    </div>
  );
}
