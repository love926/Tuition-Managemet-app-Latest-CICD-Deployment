"use client";

import { useState } from "react";
import {
  Eye,
  EyeOff,
  GraduationCap,
  Mail,
  Lock,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Custom Alert Modal State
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

  const showAlert = (type: "success" | "error", title: string, message: string) => {
    setModal({ show: true, type, title, message });
  };

  // LOGIN LOGIC
  const handleLogin = async () => {
    if (!email || !password) {
      showAlert("error", "Missing Fields", "Jani, please fill all fields to log in.");
      return;
    }

    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email, password);

      showAlert("success", "Login Successful", "Welcome back! Redirecting to your portal...");
      
      setTimeout(() => {
        router.push("/dashboard");
      }, 2200);

    } catch (error) {
      showAlert("error", "Invalid Credentials", "Wrong email or password. Please try again, boss.");
    } finally {
      setLoading(false);
    }
  };

  // FORGOT PASSWORD
  const handleForgotPassword = async () => {
    if (!email) {
      showAlert("error", "Email Required", "Kindly enter your email address in the field first.");
      return;
    }
    
    try {
      await sendPasswordResetEmail(auth, email);
      showAlert("success", "Link Sent", `Password reset link has been successfully sent to ${email}`);
    } catch (error) {
      showAlert("error", "Failed", "Could not send reset email. Please check the email address.");
    }
  };

  return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center px-4 py-8 relative overflow-hidden selection:bg-cyan-500/30">
      
      {/* Background Animated Blobs - Mobile friendly sizes */}
      <motion.div 
        animate={{
          scale: [1, 1.1, 1],
          x: [0, 10, 0],
          y: [0, -10, 0],
        }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-[-100px] left-[-100px] w-64 h-64 md:w-96 md:h-96 bg-cyan-500/20 rounded-full blur-3xl pointer-events-none z-0" 
      />
      <motion.div 
        animate={{
          scale: [1, 1.15, 1],
          x: [0, -15, 0],
          y: [0, 15, 0],
        }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-[-100px] right-[-100px] w-64 h-64 md:w-96 md:h-96 bg-purple-500/20 rounded-full blur-3xl pointer-events-none z-0" 
      />

      {/* Main Login Card Wrapper */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative w-full max-w-md bg-white/10 backdrop-blur-2xl border border-white/10 rounded-[28px] md:rounded-[35px] p-5 sm:p-6 md:p-8 shadow-2xl text-white z-10 my-auto"
      >
        
        {/* Logo Animation */}
        <div className="flex justify-center mb-6">
          <motion.div 
            whileHover={{ scale: 1.05, rotate: 5 }}
            whileTap={{ scale: 0.95 }}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] sm:rounded-3xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-xl cursor-pointer"
          >
            <GraduationCap size={34} className="sm:w-10 sm:h-10" />
          </motion.div>
        </div>

        {/* Title */}
        <div className="text-center mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-wide bg-clip-text text-transparent bg-gradient-to-r from-white via-white to-white/70">
            EduTrack
          </h1>
          <p className="text-white/60 mt-1.5 text-xs sm:text-base font-medium">Smart Teacher Management Portal</p>
        </div>

        {/* Email Input */}
        <div className="mb-4 sm:mb-5">
          <label className="text-xs sm:text-sm text-white/70 block mb-2 font-medium">Email Address</label>
          <div className="relative">
            <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300" />
            <motion.input
              whileFocus={{ scale: 1.005, borderColor: "rgba(34, 211, 238, 1)" }}
              type="email"
              placeholder="teacher@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 py-3.5 sm:py-4 outline-none text-white placeholder:text-white/30 text-sm focus:shadow-[0_0_15px_rgba(34,211,238,0.15)] transition-all"
            />
          </div>
        </div>

        {/* Password Input */}
        <div className="mb-4">
          <label className="text-xs sm:text-sm text-white/70 block mb-2 font-medium">Password</label>
          <div className="relative">
            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-300" />
            <motion.input
              whileFocus={{ scale: 1.005, borderColor: "rgba(34, 211, 238, 1)" }}
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-12 py-3.5 sm:py-4 outline-none text-white placeholder:text-white/30 text-sm focus:shadow-[0_0_15px_rgba(34,211,238,0.15)] transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white/60 hover:text-cyan-300 transition-colors p-1"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {/* Remember & Forgot Links */}
        <div className="flex flex-row items-center justify-between gap-2 mb-6 text-xs sm:text-sm">
          <label className="flex items-center gap-2 text-white/60 cursor-pointer select-none group">
            <input type="checkbox" className="accent-cyan-400 rounded transition-transform group-hover:scale-105" />
            <span className="group-hover:text-white/80 transition-colors">Remember me</span>
          </label>
          <button
            onClick={handleForgotPassword}
            className="text-cyan-300 hover:text-cyan-200 text-right transition-colors font-medium"
          >
            Forgot Password?
          </button>
        </div>

        {/* Login Button */}
        <motion.button
          whileHover={{ scale: 1.01, boxShadow: "0px 8px 20px rgba(6, 182, 212, 0.35)" }}
          whileTap={{ scale: 0.99 }}
          onClick={handleLogin}
          disabled={loading}
          className="w-full py-3.5 sm:py-4 rounded-2xl font-bold text-sm sm:text-lg bg-gradient-to-r from-cyan-400 to-blue-600 shadow-xl disabled:opacity-60 transition-opacity flex items-center justify-center"
        >
          {loading ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Please Wait...
            </span>
          ) : (
            "Login"
          )}
        </motion.button>

        {/* Footer */}
        <div className="text-center text-white/50 text-[11px] sm:text-sm mt-5 sm:mt-6 break-words font-light tracking-wide">
          Powered By <span className="font-semibold text-white/70">Ali Tahir</span>
        </div>
      </motion.div>

      {/* --- PREMIUM MOBILE-RESPONSIVE MODAL LAYER --- */}
      <AnimatePresence>
        {modal.show && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ 
                scale: 1, 
                opacity: 1, 
                y: 0,
                transition: { type: "spring", bounce: 0.35, duration: 0.45 }
              }}
              exit={{ scale: 0.92, opacity: 0, y: 15, transition: { duration: 0.15 } }}
              className="w-full max-w-[340px] sm:max-w-sm bg-[#0d1125] border border-white/10 rounded-[24px] p-5 sm:p-6 text-center shadow-[0_20px_50px_rgba(0,0,0,0.6)] relative overflow-hidden"
            >
              {/* Dynamic neon top light band */}
              <div
                className={`absolute top-0 left-0 right-0 h-[3px] ${
                  modal.type === "success" 
                    ? "bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_2px_12px_rgba(16,185,129,0.6)]" 
                    : "bg-gradient-to-r from-rose-500 to-red-400 shadow-[0_2px_12px_rgba(244,63,94,0.6)]"
                }`}
              />

              {/* Status Icon Pop Animation */}
              <div className="flex justify-center mb-4 mt-1">
                {modal.type === "success" ? (
                  <motion.div 
                    initial={{ scale: 0.6, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.05, type: "spring", stiffness: 250 }}
                    className="p-3.5 bg-emerald-500/10 rounded-full text-emerald-400 border border-emerald-500/20"
                  >
                    <CheckCircle2 size={36} className="sm:w-10 sm:h-10" />
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ scale: 0.6, rotate: 20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.05, type: "spring", stiffness: 250 }}
                    className="p-3.5 bg-rose-500/10 rounded-full text-rose-400 border border-rose-500/20"
                  >
                    <XCircle size={36} className="sm:w-10 sm:h-10" />
                  </motion.div>
                )}
              </div>

              {/* Card Details */}
              <h3 className="text-xl sm:text-2xl font-black text-white mb-2 tracking-wide">
                {modal.title}
              </h3>
              
              <p className="text-white/60 text-xs sm:text-sm leading-relaxed mb-5 px-1">
                {modal.message}
              </p>

              {/* Action Close Button */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setModal((prev) => ({ ...prev, show: false }))}
                className={`w-full py-3 rounded-xl font-bold text-xs sm:text-sm transition-all text-white shadow-md ${
                  modal.type === "success"
                    ? "bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-950/50"
                    : "bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 shadow-rose-950/50"
                }`}
              >
                {modal.type === "success" ? "Done" : "Try Again"}
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
