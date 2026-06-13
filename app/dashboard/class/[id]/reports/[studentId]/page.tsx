"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { doc, getDoc, collection, getDocs, onSnapshot, query, collectionGroup } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { jsPDF } from "jspdf";
import {
  ArrowLeft,
  Download,
  GraduationCap,
  BadgeCheck,
  ClipboardCheck,
  BookOpen,
  FileText,
  Sparkles,
  BarChart3,
  Trophy,
  TrendingUp,
} from "lucide-react";

export default function StudentReportPage() {
  const params = useParams();
  const router = useRouter();

  const classId = (params?.classId || params?.id) as string;
  const studentId = params?.studentId as string;

  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<any>(null);
  const [settings, setSettings] = useState<any>(null);
  const [quizzesList, setQuizzesList] = useState<any[]>([]);

  useEffect(() => {
    if (!classId || !studentId) {
      console.error("Missing parameters:", { classId, studentId });
      setLoading(false);
      return;
    }

    let unsubscribeReports: any;

    const fetchData = async () => {
      try {
        const classesQuery = query(collectionGroup(db, "classes"));
        const classesSnapshot = await getDocs(classesQuery);
        
        const targetClassDoc = classesSnapshot.docs.find(doc => doc.id === classId);

        if (!targetClassDoc) {
          console.error("Class document not found in database.");
          setStudent(null);
          setLoading(false);
          return;
        }

        const classData = targetClassDoc.data();
        const teacherId = classData.teacherId;

        if (!teacherId) {
          console.error("teacherId missing inside class document.");
          setStudent(null);
          setLoading(false);
          return;
        }

        const studentRef = doc(db, "teachers", teacherId, "classes", classId, "students", studentId);
        const studentSnap = await getDoc(studentRef);

        if (!studentSnap.exists()) {
          setStudent(null);
          setLoading(false);
          return;
        }

        const studentData = studentSnap.data();

        const attendanceSnapshot = await getDocs(
          collection(db, "teachers", teacherId, "classes", classId, "attendance")
        );

        const studentAttendance = attendanceSnapshot.docs.filter((attendanceDoc) => {
          return attendanceDoc.data().studentId === studentId;
        });

        const presentCount = studentAttendance.filter(
          (item) => item.data().status === "Present"
        ).length;

        const absentCount = studentAttendance.filter(
          (item) => item.data().status === "Absent"
        ).length;

        const totalDays = studentAttendance.length;
        const attendancePercentage =
          totalDays > 0 ? Math.round((presentCount / totalDays) * 100) : 0;

        unsubscribeReports = onSnapshot(
          collection(db, "teachers", teacherId, "classes", classId, "monthlyReports"),
          (snapshot) => {
            const loadQuizData = async () => {
              const studentReport = snapshot.docs.find((reportDoc) => {
                return reportDoc.data().studentId === studentId;
              });

              const reportData = studentReport?.data() || {};

              const quizSnapshot = await getDocs(
                collection(db, "teachers", teacherId, "classes", classId, "quizzes")
              );

              const studentQuizzes = quizSnapshot.docs.filter((quizDoc) => {
                return quizDoc.data().studentId === studentId;
              });

              const formattedQuizzes = studentQuizzes.map((q) => {
                const qData = q.data();
                const obtained = Number(qData.marks || 0);
                const total = Number(qData.totalMarks || 100);
                const pct = total > 0 ? Math.round((obtained / total) * 100) : 0;
                return {
                  id: q.id,
                  title: qData.title || "Quiz",
                  marks: obtained,
                  totalMarks: total,
                  percentage: pct,
                  date: qData.date || "N/A"
                };
              });

              // 🔥 JANI YAHAN SEQUENCE WISE SORTING HO RHI HAA (Pehla Quiz Pehle, Than Second)
              const sortedQuizzes = formattedQuizzes.sort((a, b) => {
                if (a.date === "N/A") return 1;
                if (b.date === "N/A") return -1;
                return new Date(a.date).getTime() - new Date(b.date).getTime();
              });

              setQuizzesList(sortedQuizzes);

              const quizTotal = studentQuizzes.reduce(
                (total: number, quizDoc: any) =>
                  total + Number(quizDoc.data().totalMarks || 0),
                0
              );

              const quizObtained = studentQuizzes.reduce(
                (total: number, quizDoc: any) =>
                  total + Number(quizDoc.data().marks || 0),
                0
              );

              const percentage = quizTotal > 0 ? Math.round((quizObtained / quizTotal) * 100) : 0;

              let calculatedGrade = "F";
              if (percentage >= 90) calculatedGrade = "A+";
              else if (percentage >= 80) calculatedGrade = "A";
              else if (percentage >= 70) calculatedGrade = "B";
              else if (percentage >= 60) calculatedGrade = "C";
              else if (percentage >= 50) calculatedGrade = "D";

              setStudent({
                id: studentSnap.id,
                ...studentData,
                attendancePercentage,
                presentCount,
                absentCount,
                quizObtained,
                quizTotal,
                quizPercentage: percentage,
                grade: calculatedGrade,
                homeworkStatus: reportData?.homework || "No Homework",
                teacherRemarks: reportData?.remarks || "No Remarks",
                feeStatus: studentData?.feeStatus || "Unknown",
                // Behavioral fields populated from DB safely
                discipline: reportData?.discipline || studentData?.discipline || "Excellent",
                punctuality: reportData?.punctuality || studentData?.punctuality || "Good",
                behavior: reportData?.behavior || studentData?.behavior || "Excellent",
                participation: reportData?.participation || studentData?.participation || "Active",
                learningProgress: reportData?.learningProgress || studentData?.learningProgress || "Improving",
                reportMonth: reportData?.month || "Current Month"
              });

              setLoading(false);
            };

            loadQuizData();
          },
          (error) => {
            console.error("Snapshot error:", error);
            setLoading(false);
          }
        );

        const settingsRef = doc(db, "settings", "school");
        const settingsSnap = await getDoc(settingsRef);
        if (settingsSnap.exists()) {
          setSettings(settingsSnap.data());
        }

      } catch (error) {
        console.error("Error fetching data:", error);
        setLoading(false);
      }
    };

    fetchData();

    return () => {
      if (unsubscribeReports) unsubscribeReports();
    };
  }, [classId, studentId]);

  const downloadPDF = () => {
    if (!student) return;
    
    // Standard A4 Portrait Format (210mm width x 297mm height)
    const pdf = new jsPDF("p", "mm", "a4"); 

    // --- COLOR PALETTE ---
    const navy = [11, 33, 72];       // Deep Corporate Navy Blue
    const gold = [197, 168, 128];    // Premium Elegant Gold
    const bgLight = [248, 249, 250]; // Soft Off-White Background
    const white = [255, 255, 255];
    const borderLight = [230, 235, 240];
    const textDark = [33, 37, 41];
    const textMuted = [108, 117, 125];

    // Indicator Colors
    const green = [40, 167, 69];
    const blue = [0, 123, 255];
    const orange = [253, 126, 20];
    const purple = [111, 66, 193];

    // Page Dimensions (A4 Portrait)
    const pageWidth = 210;
    const pageHeight = 297;

    // 1. Base Canvas Background
    pdf.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
    pdf.rect(0, 0, pageWidth, pageHeight, "F");

    // Outer Wrapper Luxury Border
    pdf.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    pdf.setLineWidth(1);
    pdf.roundedRect(10, 10, pageWidth - 20, pageHeight - 20, 6, 6, "D");

    // ==========================================
    // HEADER SECTION
    // ==========================================
    
    // School Crest / Logo Motif Symbol (Centered at X: 22)
    pdf.setDrawColor(gold[0], gold[1], gold[2]);
    pdf.setLineWidth(0.8);
    pdf.lines([[10, -4], [10, 4], [0, 14], [-10, 8], [-10, -8], [10, -4]], 22, 18, [1, 1], "D");

    // Inner Filled Shield
    pdf.setFillColor(navy[0], navy[1], navy[2]);
    pdf.lines([[8, -4], [8, 4], [0, 11], [-8, 7], [-8, -7], [8, -4]], 24, 20, [1, 1], "F");
    
    // Est. Text below crest
    pdf.setTextColor(navy[0], navy[1], navy[2]);
    pdf.setFontSize(6);
    pdf.setFont("helvetica", "bold");
    pdf.text("EST. 2020", 28, 44);

    // School Brand Titles
    pdf.setTextColor(navy[0], navy[1], navy[2]);
    pdf.setFontSize(26);
    pdf.setFont("times", "bold"); 
    pdf.text(settings?.schoolName || "EduTrack School", 50, 26);

    pdf.setTextColor(gold[0], gold[1], gold[2]);
    pdf.setFontSize(12);
    pdf.setFont("helvetica", "bold");
    pdf.text("Premium Student Analytics Report", 50, 33);

    // Elegant Dividers Around Center Title
    pdf.setDrawColor(gold[0], gold[1], gold[2]);
    pdf.setLineWidth(0.4);
    pdf.line(15, 48, 55, 48);
    pdf.line(155, 48, 195, 48);
    
    pdf.setTextColor(navy[0], navy[1], navy[2]);
    pdf.setFontSize(11);
    pdf.setFont("helvetica", "bold");
    pdf.text("MONTHLY PERFORMANCE REPORT", 60, 49.5);

    // ==========================================
    // STUDENT INFO CARD (Full Width Grid)
    // ==========================================
    const infoY = 56;
    const containerWidth = pageWidth - 30; // 180mm

    pdf.setFillColor(white[0], white[1], white[2]);
    pdf.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    pdf.setLineWidth(0.5);
    pdf.roundedRect(15, infoY, containerWidth, 38, 4, 4, "FD");

    // Grid Splitting Vertical lines
    pdf.line(75, infoY, 75, infoY + 38);
    pdf.line(135, infoY, 135, infoY + 38);

    // Column 1: Identity
    pdf.setFontSize(9); pdf.setFont("helvetica", "normal"); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Student Name", 22, infoY + 9);
    pdf.setFontSize(13); pdf.setFont("helvetica", "bold"); pdf.setTextColor(navy[0], navy[1], navy[2]);
    pdf.text(student.fullName || "Ali Tahir", 22, infoY + 17);
    pdf.setFontSize(9); pdf.setFont("helvetica", "normal"); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Class / Section", 22, infoY + 26);
    pdf.setFontSize(11); pdf.setFont("helvetica", "bold"); pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    pdf.text(student.classSection || "Grade 5 / A", 22, infoY + 32);

    // Column 2: Roll & Month
    pdf.setFontSize(9); pdf.setFont("helvetica", "normal"); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Roll Number", 82, infoY + 9);
    pdf.setFontSize(12); pdf.setFont("helvetica", "bold"); pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    pdf.text(`${student.rollNumber || "1"}`, 82, infoY + 17);
    pdf.setFontSize(9); pdf.setFont("helvetica", "normal"); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Month", 82, infoY + 26);
    pdf.setFontSize(11); pdf.setFont("helvetica", "bold"); pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    pdf.text(student.reportMonth || "May 2025", 82, infoY + 32);

    // Column 3: Stats Overview
    pdf.setFontSize(9); pdf.setFont("helvetica", "normal"); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Attendance", 142, infoY + 9);
    pdf.setFontSize(12); pdf.setFont("helvetica", "bold"); pdf.setTextColor(green[0], green[1], green[2]);
    pdf.text(`${student.attendancePercentage || 100}%`, 142, infoY + 17);
    pdf.setFontSize(9); pdf.setFont("helvetica", "normal"); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Quiz Status", 142, infoY + 26);
    pdf.setFontSize(11); pdf.setFont("helvetica", "bold"); pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    pdf.text(`${student.quizObtained || 0} / ${student.quizTotal || 0}`, 142, infoY + 32);

    // ==========================================
    // ACADEMIC & STATUS METRICS (Side-by-Side)
    // ==========================================
    const metricsY = 102;
    const blockWidth = (containerWidth - 8) / 2; // ~86mm each

    // 1. Performance Highlight Orange Box (Left Side)
    pdf.setFillColor(orange[0], orange[1], orange[2]);
    pdf.roundedRect(15, metricsY, blockWidth, 38, 4, 4, "F");
    pdf.setTextColor(white[0], white[1], white[2]);
    pdf.setFontSize(10); pdf.setFont("helvetica", "bold");
    pdf.text("Quiz Academic Score", 23, metricsY + 10);
    pdf.setFontSize(22); pdf.setFont("helvetica", "bold");
    pdf.text(`${student.quizObtained || 0} / ${student.quizTotal || 0}`, 23, metricsY + 26);
    
    // Performance Tag Badge inside orange box
    pdf.setFillColor(255, 255, 255, 0.2);
    pdf.roundedRect(15 + blockWidth - 26, metricsY + 13, 18, 12, 1.5, 1.5, "F");
    pdf.setFontSize(9); pdf.setFont("helvetica", "bold");
    pdf.text(`${student.quizPercentage || 0}%`, 15 + blockWidth - 23, metricsY + 21.5);

    // 2. Status Badges Group (Right Side)
    pdf.setFillColor(white[0], white[1], white[2]);
    pdf.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    pdf.roundedRect(15 + blockWidth + 8, metricsY, blockWidth, 38, 4, 4, "FD");
    
    pdf.setFontSize(9); pdf.setFont("helvetica", "bold"); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Fee Status:", 15 + blockWidth + 14, metricsY + 12);
    pdf.setFillColor(230, 245, 233); pdf.roundedRect(15 + blockWidth + 56, metricsY + 6, 28, 8, 1, 1, "F");
    pdf.setTextColor(green[0], green[1], green[2]); pdf.text(student.feeStatus || "Paid", 15 + blockWidth + 58, metricsY + 12);

    pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Homework:", 15 + blockWidth + 14, metricsY + 27);
    pdf.setFillColor(243, 230, 250); pdf.roundedRect(15 + blockWidth + 56, metricsY + 21, 28, 8, 1, 1, "F");
    pdf.setTextColor(purple[0], purple[1], purple[2]); pdf.text("No Arrears", 15 + blockWidth + 59, metricsY + 27);

    // ==========================================
    // CORE BEHAVIORAL INDICATORS (Grid of 3x2)
    // ==========================================
    const indicatorsY = 148;
    const cardW = (containerWidth - 10) / 3; // ~56mm each
    const cardH = 26;   
    const rowGap = 6;
    const colGap = 5;

    const behavioralFields = [
      { label: "Discipline", val: student.discipline || "Excellent", color: green },
      { label: "Punctuality", val: student.punctuality || "Good", color: blue },
      { label: "Homework", val: student.homeworkStatus || "No Homework", color: orange },
      { label: "Behavior", val: student.behavior || "Excellent", color: green },
      { label: "Participation", val: student.participation || "Active", color: purple },
      { label: "Learning", val: student.learningProgress || "Improving", color: blue }
    ];

    behavioralFields.forEach((item, index) => {
      const row = Math.floor(index / 3);
      const col = index % 3;
      const cardX = 15 + (col * (cardW + colGap));
      const cardY = indicatorsY + (row * (cardH + rowGap));

      pdf.setFillColor(white[0], white[1], white[2]);
      pdf.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
      pdf.roundedRect(cardX, cardY, cardW, cardH, 2, 2, "FD");
      
      // Top colored indicator line
      pdf.setFillColor(item.color[0], item.color[1], item.color[2]);
      pdf.rect(cardX, cardY, cardW, 1.5, "F");

      pdf.setFontSize(8.5); pdf.setFont("helvetica", "bold"); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
      pdf.text(item.label, cardX + 5, cardY + 9);
      
      pdf.setFontSize(10); pdf.setFont("helvetica", "bold"); pdf.setTextColor(item.color[0], item.color[1], item.color[2]);
      pdf.text(item.val, cardX + 5, cardY + 19);
    });

    // ==========================================
    // LOWER DATA BOARDS (Analytics & Comments Stacked)
    // ==========================================
    const analyticsY = 210; 
    const lowerHeight = 36;

    // Analytics Block (Full Width)
    pdf.setFillColor(white[0], white[1], white[2]);
    pdf.setDrawColor(borderLight[0], borderLight[1], borderLight[2]);
    pdf.roundedRect(15, analyticsY, containerWidth, lowerHeight, 4, 4, "FD");
    pdf.setFontSize(10); pdf.setFont("helvetica", "bold"); pdf.setTextColor(navy[0], navy[1], navy[2]);
    pdf.text("Monthly Quiz Analytics Graph", 22, analyticsY + 8);
    
    // Graph Box
    pdf.setFillColor(15, 23, 42); 
    pdf.roundedRect(22, analyticsY + 12, containerWidth - 14, 20, 2, 2, "F");
    
    // Dynamic bars generation inside PDF from array
    const maxBars = Math.min(quizzesList.length, 3);
    const barSpacing = (containerWidth - 40) / Math.max(maxBars, 1);
    
    for (let i = 0; i < maxBars; i++) {
      const q = quizzesList[i];
      const barX = 40 + (i * barSpacing);
      const barH = (q.percentage / 100) * 14; // max height 14mm
      const barY = (analyticsY + 28) - barH;
      const barColor = q.percentage >= 60 ? green : orange;

      pdf.setFillColor(barColor[0], barColor[1], barColor[2]);
      pdf.rect(barX, barY, 12, barH, "F");
      
      pdf.setTextColor(200, 200, 200); pdf.setFontSize(7);
      pdf.text(`Quiz ${i + 1}`, barX + 1, analyticsY + 30);
    }

    // Remarks Block (Full Width stacked below)
    const remarksY = analyticsY + lowerHeight + 6; // 252
    pdf.setFillColor(white[0], white[1], white[2]);
    pdf.roundedRect(15, remarksY, containerWidth, 32, 4, 4, "FD"); 
    pdf.setFontSize(10); pdf.setFont("helvetica", "bold"); pdf.setTextColor(navy[0], navy[1], navy[2]);
    pdf.text("Teacher Remarks", 22, remarksY + 8);
    
    pdf.setDrawColor(240, 240, 240);
    pdf.line(22, remarksY + 16, pageWidth - 22, remarksY + 16);
    pdf.line(22, remarksY + 24, pageWidth - 22, remarksY + 24);

    pdf.setTextColor(textDark[0], textDark[1], textDark[2]);
    pdf.setFontSize(9); pdf.setFont("helvetica", "normal");
    const remarksText = student.teacherRemarks || "No Remarks provided. Student shows focus, stable discipline, and regular participation throughout standard academic parameters.";
    const splitRemarks = pdf.splitTextToSize(remarksText, containerWidth - 14); 
    pdf.text(splitRemarks, 22, remarksY + 14);

    // ==========================================
    // SIGNATURES & FOOTER AUTHORIZATION
    // ==========================================
    const signatureY = remarksY + 38;

    // Class Teacher Signature Line
    pdf.setDrawColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.setLineWidth(0.3);
    pdf.line(20, signatureY, 80, signatureY);
    
    pdf.setTextColor(navy[0], navy[1], navy[2]);
    pdf.setFont("times", "italic"); pdf.setFontSize(11);
    pdf.text("Jahanzaib", 42, signatureY - 4);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Class Teacher Signature", 35, signatureY + 4);

    // Principal Signature Line
    pdf.line(pageWidth - 80, signatureY, pageWidth - 20, signatureY);
    pdf.setTextColor(navy[0], navy[1], navy[2]);
    pdf.setFont("times", "italic"); pdf.setFontSize(11);
    pdf.text("Pervaiz Rao", pageWidth - 56, signatureY - 4);
    pdf.setFont("helvetica", "normal"); pdf.setFontSize(8); pdf.setTextColor(textMuted[0], textMuted[1], textMuted[2]);
    pdf.text("Principal Authorization Stamp", pageWidth - 65, signatureY + 4);

    // Bottom Center Greeting
    pdf.setFontSize(8.5); pdf.setFont("times", "italic"); pdf.setTextColor(gold[0], gold[1], gold[2]);
    pdf.text("Thank you for being a part of EduTrack School Family.", (pageWidth / 2) - 36, signatureY + 12);

    // Save PDF
    pdf.save(`${student.fullName || "Student"}-Premium-Report.pdf`);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#edf4ff] px-4 text-center">
        <h1 className="text-2xl md:text-4xl font-black text-indigo-950 animate-pulse">Loading Report...</h1>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#edf4ff] px-4 text-center gap-4">
        <h1 className="text-2xl md:text-4xl font-black text-red-600">Student Not Found</h1>
        <button 
          onClick={() => router.back()} 
          className="mt-2 bg-indigo-600 text-white px-6 py-2 rounded-full font-bold shadow-md hover:bg-indigo-700 transition"
        >
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#edf4ff] overflow-x-hidden text-slate-900">
      {/* HEADER */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#312e81] via-[#2563eb] to-[#06b6d4] px-4 md:px-6 pt-8 pb-24 md:pb-32 rounded-b-[40px] md:rounded-b-[55px] shadow-[0_20px_80px_rgba(37,99,235,0.35)]">
        <div className="flex items-center justify-between relative z-10 gap-3">
          <button onClick={() => router.back()} className="min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-3xl bg-white/15 flex items-center justify-center text-white transition hover:bg-white/25">
            <ArrowLeft />
          </button>
          <div className="text-center flex-1">
            <div className="flex items-center gap-2 md:gap-3 justify-center">
              <FileText size={28} className="text-white md:w-[38px] md:h-[38px]" />
              <h1 className="text-2xl md:text-5xl font-black text-white">Student Report</h1>
            </div>
            <p className="text-white/80 mt-3 text-sm md:text-lg">Performance Analytics</p>
          </div>
          {/* Download Report Button Integrations inside top Bar */}
          <button onClick={downloadPDF} className="min-w-[48px] w-12 h-12 md:w-14 md:h-14 rounded-3xl bg-white text-blue-600 flex items-center justify-center transition hover:bg-slate-100 shadow-md">
            <Download size={20} />
          </button>
        </div>

        {/* STUDENT METADATA */}
        <div className="mt-10 relative z-10">
          <div className="bg-white/10 backdrop-blur-2xl rounded-[30px] md:rounded-[40px] p-5 md:p-8">
            <div className="flex flex-col lg:flex-row items-start lg:items-center gap-6">
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-[28px] md:rounded-[35px] bg-white/10 flex items-center justify-center text-white">
                <GraduationCap size={42} />
              </div>
              <div className="flex-1">
                <h1 className="text-3xl md:text-5xl font-black text-white break-words">{student.fullName}</h1>
                <div className="flex gap-3 mt-5 flex-wrap">
                  <span className="bg-white/15 text-white px-5 py-2 rounded-full font-bold text-sm md:text-base">
                    Roll # {student.rollNumber}
                  </span>
                  <span className="bg-green-400/20 text-green-100 px-5 py-2 rounded-full font-bold text-sm md:text-base">
                    {student.attendancePercentage}% Attendance
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CARDS SECTION */}
      <div className="px-4 md:px-5 -mt-14 relative z-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* ATTENDANCE CARD */}
          <div 
            onClick={() => router.push(`/dashboard/student-attendance/${classId}/${studentId}`)}
            className="bg-white rounded-[30px] md:rounded-[35px] p-5 md:p-7 shadow-xl border-2 border-transparent hover:border-blue-500 hover:scale-[1.02] active:scale-[0.99] transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-gradient-to-r from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-md">
                  <ClipboardCheck size={28} />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-slate-950 group-hover:text-blue-600 transition-colors">Attendance</h2>
                  <p className="text-slate-800 font-bold text-xs md:text-sm">Click to view full history ↗</p>
                </div>
              </div>
            </div>
            <div className="mt-8">
              <div className="flex justify-between gap-3">
                <span className="font-bold text-slate-900 text-sm md:text-base">Attendance %</span>
                <span className="font-black text-blue-600 text-sm md:text-base">{student.attendancePercentage}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-5 mt-4 overflow-hidden shadow-inner">
                <div style={{ width: `${student.attendancePercentage}%` }} className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-500" />
              </div>
              <div className="flex justify-between mt-5 gap-3 flex-wrap">
                <p className="text-sm md:text-base text-slate-950 font-bold">Present: <span className="font-black text-green-600 bg-green-50 px-2 py-0.5 rounded-md border border-green-200">{student.presentCount}</span></p>
                <p className="text-sm md:text-base text-slate-950 font-bold">Absent: <span className="font-black text-red-600 bg-red-50 px-2 py-0.5 rounded-md border border-red-200">{student.absentCount}</span></p>
              </div>
            </div>
          </div>

          {/* FEES CARD */}
          <div className="bg-white rounded-[30px] md:rounded-[35px] p-5 md:p-7 shadow-xl">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-gradient-to-r from-green-600 to-emerald-500 flex items-center justify-center text-white shadow-md">
                <BadgeCheck size={28} />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-950">Fee Status</h2>
                <p className="text-slate-800 font-bold text-xs md:text-sm">Monthly Payment Status</p>
              </div>
            </div>
            <div className="mt-8">
              <div className="inline-flex px-6 py-3 rounded-2xl font-black text-base md:text-lg bg-emerald-100 text-emerald-800 border-2 border-emerald-300 shadow-sm break-words">
                {student.feeStatus}
              </div>
            </div>
          </div>

          {/* ANIMATED QUIZ CARD */}
          <div className="relative overflow-hidden bg-gradient-to-br from-amber-500 via-orange-500 to-yellow-500 rounded-[30px] md:rounded-[35px] p-5 md:p-7 shadow-2xl text-white transform hover:scale-[1.03] transition-all duration-300 group">
            <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-white/10 rounded-full blur-2xl group-hover:bg-white/20 transition-all" />
            
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-lg animate-bounce duration-1000">
                  <Trophy size={30} className="drop-shadow" />
                </div>
                <div>
                  <h2 className="text-2xl md:text-3xl font-black text-white drop-shadow-sm">Quiz Marks</h2>
                  <p className="text-amber-100 font-semibold text-xs md:text-sm">Academic Performance Spark</p>
                </div>
              </div>
              <div className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full backdrop-blur-sm border border-white/20">
                Live Stats
              </div>
            </div>
            
            <div className="mt-8 relative z-10 flex items-baseline justify-between gap-2 flex-wrap">
              <h1 className="text-5xl md:text-7xl font-black text-white drop-shadow-md tracking-tight animate-pulse">
                {student.quizObtained}<span className="text-2xl md:text-3xl text-amber-100/70 font-bold">/{student.quizTotal}</span>
              </h1>
              <div className="bg-black/10 px-4 py-2 rounded-2xl border border-white/10 text-right">
                <span className="text-lg font-black block">{student.quizPercentage || 0}%</span>
                <span className="text-[10px] text-amber-100 uppercase font-extrabold tracking-wider">Total Score</span>
              </div>
            </div>
          </div>

          {/* HOMEWORK CARD */}
          <div className="bg-white rounded-[30px] md:rounded-[35px] p-5 md:p-7 shadow-xl">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-3xl bg-gradient-to-r from-purple-600 to-pink-500 flex items-center justify-center text-white shadow-md">
                <Sparkles size={28} />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-950">Homework</h2>
                <p className="text-slate-800 font-bold text-xs md:text-sm">Homework Completion Status</p>
              </div>
            </div>
            <div className="mt-8">
              <div className="inline-flex px-6 py-3 rounded-2xl font-black text-base md:text-lg bg-purple-100 text-purple-800 border-2 border-purple-300 shadow-sm break-words">
                {student.homeworkStatus}
              </div>
            </div>
          </div>
        </div>

        {/* DYNAMIC MONTHLY QUIZZES GRAPH SECTION + QUIZ TREND VISUALIZATION */}
        <div className="mt-6 bg-white rounded-[30px] md:rounded-[35px] p-6 md:p-8 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-4 mb-6 border-slate-200 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center shadow-sm">
                <BarChart3 size={24} />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-black text-slate-950">Monthly Quiz Analytics</h2>
                <p className="text-slate-800 font-bold text-xs md:text-sm">Detailed breakout and score trend</p>
              </div>
            </div>
            {quizzesList.length > 0 && (
              <div className="flex items-center gap-2 bg-amber-50 text-amber-800 border border-amber-200 px-4 py-2 rounded-2xl text-xs md:text-sm font-black self-start sm:self-auto">
                <TrendingUp size={18} /> Quiz Trend Active
              </div>
            )}
          </div>

          {quizzesList.length === 0 ? (
            <p className="text-slate-500 text-center py-6 font-bold text-sm md:text-base">No quiz records found for this student.</p>
          ) : (
            <div className="space-y-8">
              {/* BRAND NEW VISUAL QUIZ TREND GRAPH */}
              <div className="bg-slate-950 p-6 rounded-[24px] shadow-inner border border-slate-800">
                <h4 className="text-white text-xs md:text-sm font-black uppercase tracking-wider mb-6 flex items-center gap-2 text-slate-400">
                  <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" /> Graphical Score Progress
                </h4>
                
                {/* Visual Chart Container */}
                <div className="h-48 flex items-end justify-between gap-3 pt-6 border-b border-slate-800 pb-2 overflow-x-auto scrollbar-thin">
                  {quizzesList.map((quiz) => (
                    <div key={`trend-${quiz.id}`} className="flex-1 min-w-[50px] flex flex-col items-center group relative h-full justify-end">
                      
                      {/* Floating Indicator Tooltip */}
                      <div className="absolute opacity-0 group-hover:opacity-100 bottom-[calc(var(--bar-height)+8px)] bg-white text-slate-950 text-[10px] md:text-xs font-black px-2 py-1 rounded-lg transition-all duration-200 shadow-md whitespace-nowrap z-30 pointer-events-none transform -translate-y-1" style={{ '--bar-height': `${quiz.percentage}%` } as any}>
                        {quiz.percentage}%
                      </div>

                      {/* Bar Column */}
                      <div 
                        style={{ height: `${Math.max(quiz.percentage, 8)}%` }}
                        className={`w-full max-w-[32px] rounded-t-xl transition-all duration-500 relative cursor-pointer ${
                          quiz.percentage >= 80 ? 'bg-gradient-to-t from-emerald-600 to-green-400' :
                          quiz.percentage >= 50 ? 'bg-gradient-to-t from-amber-600 to-orange-400' :
                          'bg-gradient-to-t from-rose-600 to-red-400'
                        }`}
                      />
                      
                      <span className="text-[10px] text-slate-400 font-black mt-3 text-center truncate w-full px-1">{quiz.title}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* LIST BREAKDOWN */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {quizzesList.map((quiz) => (
                  <div key={quiz.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex justify-between items-center">
                    <div>
                      <h4 className="font-black text-slate-900 text-base">{quiz.title}</h4>
                      <p className="text-slate-500 font-bold text-xs mt-1">Date: {quiz.date}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-black text-lg text-slate-900 block">{quiz.marks}/{quiz.totalMarks}</span>
                      <span className={`inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-full mt-1 ${
                        quiz.percentage >= 80 ? 'bg-green-100 text-green-800' :
                        quiz.percentage >= 50 ? 'bg-orange-100 text-orange-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {quiz.percentage}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* BEHAVIORAL INDICATORS (3x2 Grid) */}
        <div className="mt-6 bg-white rounded-[30px] md:rounded-[35px] p-6 md:p-8 shadow-xl">
          <div className="flex items-center gap-3 border-b pb-4 mb-6 border-slate-200">
            <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center shadow-sm">
              <BookOpen size={24} />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-black text-slate-950">Behavioral Indicators</h2>
              <p className="text-slate-800 font-bold text-xs md:text-sm">Class conduct evaluation metrics</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: "Discipline", val: student.discipline, color: "border-green-500 bg-green-50/50 text-green-700" },
              { label: "Punctuality", val: student.punctuality, color: "border-blue-500 bg-blue-50/50 text-blue-700" },
              { label: "Homework Status", val: student.homeworkStatus, color: "border-orange-500 bg-orange-50/50 text-orange-700" },
              { label: "General Behavior", val: student.behavior, color: "border-emerald-500 bg-emerald-50/50 text-emerald-700" },
              { label: "Class Participation", val: student.participation, color: "border-purple-500 bg-purple-50/50 text-purple-700" },
              { label: "Learning Progress", val: student.learningProgress, color: "border-cyan-500 bg-cyan-50/50 text-cyan-700" }
            ].map((item, idx) => (
              <div key={idx} className={`border-2 rounded-2xl p-4 transition-all ${item.color}`}>
                <span className="text-xs font-bold uppercase tracking-wider block opacity-70">{item.label}</span>
                <span className="text-lg font-black mt-1 block">{item.val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* TEACHER REMARKS */}
        <div className="mt-6 bg-white rounded-[30px] md:rounded-[35px] p-6 md:p-8 shadow-xl mb-12">
          <div className="flex items-center gap-3 border-b pb-4 mb-4 border-slate-200">
            <div className="w-11 h-11 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center shadow-sm">
              <Sparkles size={24} />
            </div>
            <div>
              <h2 className="text-2xl md:text-3xl font-black text-slate-950">Teacher Remarks</h2>
              <p className="text-slate-800 font-bold text-xs md:text-sm">Final monthly review summary</p>
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 mt-4">
            <p className="text-slate-800 font-medium leading-relaxed text-sm md:text-base italic">
              "{student.teacherRemarks}"
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
