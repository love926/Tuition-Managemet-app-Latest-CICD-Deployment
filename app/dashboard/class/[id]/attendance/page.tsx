"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { collection, onSnapshot } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";

import {
  ArrowLeft,
  GraduationCap,
  Phone,
  BadgeCheck,
  ClipboardCheck,
  Sparkles,
  Users,
} from "lucide-react";

import { db } from "@/lib/firebase";

export default function AttendancePage() {
  const params = useParams();
  const router = useRouter();
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  // 1. LISTEN FOR AUTH STATE TO GET THE TEACHER ID
  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
      } else {
        router.push("/login");
      }
    });

    return () => unsubscribe();
  }, [router]);

  // 2. REAL-TIME DATA LISTENER WITH THE CORRECT PATH
  useEffect(() => {
    if (!user || !params.id) return;

    // CORRECT NESTED PATH: teachers -> {teacherId} -> classes -> {classId} -> students
    const studentsRef = collection(
      db,
      "teachers",
      user.uid,
      "classes",
      String(params.id),
      "students"
    );

    // REAL-TIME DATA LISTENER 🚀
    const unsubscribe = onSnapshot(
      studentsRef,
      (snapshot) => {
        const studentsData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));
        
        // --- SORTING STUDENTS BY ROLL NUMBER (FIXED TYPESCRIPT ERROR) ---
        const sortedStudents = studentsData.sort((a: any, b: any) => {
          return Number(a.rollNumber || 0) - Number(b.rollNumber || 0);
        });
        
        setStudents(sortedStudents);
        setLoading(false);
      },
      (error) => {
        console.error("Real-time listener error: ", error);
        setLoading(false);
      }
    );

    // Cleanup listener on component unmount
    return () => unsubscribe();
  }, [params.id, user]);

  return (
    <div className="min-h-screen bg-[#edf4ff] overflow-x-hidden">
      {/* HEADER */}
      <div
        className="
          relative
          overflow-hidden
          bg-gradient-to-br
          from-[#312e81]
          via-[#2563eb]
          to-[#06b6d4]
          px-4
          md:px-6
          pt-8
          pb-24
          md:pb-28
          rounded-b-[40px]
          md:rounded-b-[55px]
          shadow-2xl
        "
      >
        {/* GLOW */}
        <div
          className="
            absolute
            top-0
            right-0
            w-[220px]
            md:w-[350px]
            h-[220px]
            md:h-[350px]
            bg-white/10
            blur-3xl
            rounded-full
          "
        />

        {/* TOP */}
        <div
          className="
            flex
            items-center
            justify-between
            relative
            z-10
            gap-3
          "
        >
          {/* BACK */}
          <Link href={`/dashboard/class/${params.id}`}>
            <button
              className="
                min-w-[48px]
                w-12
                h-12
                md:w-14
                md:h-14
                rounded-3xl
                bg-white/15
                backdrop-blur-xl
                flex
                items-center
                justify-center
                text-white
                hover:scale-105
                transition-all
              "
            >
              <ArrowLeft />
            </button>
          </Link>

          {/* TITLE */}
          <div className="text-center flex-1">
            <div
              className="
                flex
                items-center
                gap-2
                md:gap-3
                justify-center
              "
            >
              <ClipboardCheck
                size={28}
                className="
                  text-white
                  md:w-[38px]
                  md:h-[38px]
                "
              />
              <h1
                className="
                  text-2xl
                  md:text-5xl
                  font-black
                  text-white
                "
              >
                Attendance
              </h1>
            </div>

            <p
              className="
                text-white/80
                mt-3
                text-sm
                md:text-lg
                font-medium
              "
            >
              Manage Students Beautifully
            </p>
          </div>

          <div className="w-12 md:w-14"></div>
        </div>

        {/* TOTAL STUDENTS CARD */}
        <div
          className="
            mt-10
            relative
            z-10
          "
        >
          <div
            className="
              bg-white/15
              backdrop-blur-xl
              rounded-[30px]
              md:rounded-[35px]
              p-5
              md:p-7
              text-white
              shadow-2xl
              flex
              flex-col
              sm:flex-row
              items-start
              sm:items-center
              justify-between
              gap-5
            "
          >
            {/* LEFT */}
            <div>
              <h2
                className="
                  text-xl
                  md:text-2xl
                  font-bold
                  text-white/90
                "
              >
                Total Students
              </h2>
              <h1
                className="
                  text-5xl
                  md:text-7xl
                  font-black
                  mt-2
                "
              >
                {students.length}
              </h1>
            </div>

            {/* RIGHT ICON */}
            <div
              className="
                w-20
                h-20
                md:w-28
                md:h-28
                rounded-[28px]
                md:rounded-[35px]
                bg-white/15
                flex
                items-center
                justify-center
                backdrop-blur-xl
              "
            >
              <Users
                size={40}
                className="
                  md:w-[60px]
                  md:h-[60px]
                "
              />
            </div>
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div className="px-4 md:px-5 -mt-14 relative z-20">
        {/* LOADING */}
        {loading ? (
          <div
            className="
              bg-white
              rounded-[30px]
              md:rounded-[40px]
              p-8
              md:p-14
              shadow-xl
              text-center
            "
          >
            <h2
              className="
                text-2xl
                md:text-3xl
                font-black
                text-gray-700
              "
            >
              Loading Students...
            </h2>
          </div>
        ) : students.length === 0 ? (
          <div
            className="
              bg-white
              rounded-[30px]
              md:rounded-[40px]
              p-8
              md:p-14
              shadow-xl
              text-center
            "
          >
            <Sparkles
              size={55}
              className="
                mx-auto
                text-cyan-500
              "
            />
            <h2
              className="
                text-2xl
                md:text-4xl
                font-black
                text-gray-800
                mt-6
              "
            >
              No Students Found
            </h2>
            <p
              className="
                text-gray-500
                mt-4
                text-sm
                md:text-lg
              "
            >
              Add students first
            </p>
          </div>
        ) : (
          <div className="space-y-5 md:space-y-6">
            {students.map((student) => (
              <Link
                key={student.id}
                href={`/dashboard/student-attendance/${params.id}/${student.id}`}
                className="block"
              >
                <div
                  className="
                    bg-white
                    rounded-[30px]
                    md:rounded-[38px]
                    p-5
                    md:p-6
                    shadow-xl
                    hover:scale-[1.02]
                    hover:shadow-2xl
                    transition-all
                    duration-300
                    cursor-pointer
                    border
                    border-white
                  "
                >
                  <div
                    className="
                      flex
                      flex-col
                      xl:flex-row
                      xl:items-center
                      justify-between
                      gap-5
                    "
                  >
                    {/* LEFT */}
                    <div
                      className="
                        flex
                        flex-col
                        sm:flex-row
                        sm:items-center
                        gap-5
                      "
                    >
                      {/* IMAGE BOX */}
                      <div
                        className="
                          w-20
                          h-20
                          md:w-24
                          md:h-24
                          rounded-[24px]
                          md:rounded-[30px]
                          bg-gradient-to-br
                          from-[#312e81]
                          via-[#2563eb]
                          to-[#06b6d4]
                          flex
                          items-center
                          justify-center
                          text-white
                          shadow-xl
                        "
                      >
                        <GraduationCap size={36} />
                      </div>

                      {/* INFO */}
                      <div className="flex-1">
                        <h2
                          className="
                            text-2xl
                            md:text-3xl
                            font-black
                            text-gray-800
                            break-words
                          "
                        >
                          {student.fullName}
                        </h2>

                        <div
                          className="
                            flex
                            gap-3
                            flex-wrap
                            mt-4
                          "
                        >
                          <span
                            className="
                              bg-blue-100
                              text-blue-700
                              px-4
                              py-2
                              rounded-full
                              text-xs
                              md:text-sm
                              font-bold
                            "
                          >
                            Roll # {student.rollNumber}
                          </span>

                          <span
                            className="
                              bg-green-100
                              text-green-700
                              px-4
                              py-2
                              rounded-full
                              text-xs
                              md:text-sm
                              font-bold
                              flex
                              items-center
                              gap-2
                              break-all
                            "
                          >
                            <Phone size={14} />
                            {student.personalWhatsApp || student.phone || "N/A"}
                          </span>
                        </div>

                        <div
                          className="
                            flex
                            gap-3
                            mt-4
                            flex-wrap
                          "
                        >
                          <span
                            className="
                              bg-indigo-100
                              text-indigo-700
                              px-4
                              py-2
                              rounded-full
                              text-xs
                              md:text-sm
                              font-bold
                            "
                          >
                            {student.status || "Active"}
                          </span>

                          <span
                            className="
                              bg-yellow-100
                              text-yellow-700
                              px-4
                              py-2
                              rounded-full
                              text-xs
                              md:text-sm
                              font-bold
                              flex
                              items-center
                              gap-2
                            "
                          >
                            <BadgeCheck size={14} />
                            {student.feeStatus || "Unpaid"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* RIGHT */}
                    <div className="w-full sm:w-auto xl:self-center">
                      <button
                        className="
                          w-full
                          sm:w-auto
                          bg-gradient-to-r
                          from-[#312e81]
                          via-[#2563eb]
                          to-[#06b6d4]
                          text-white
                          px-6
                          md:px-7
                          py-4
                          rounded-2xl
                          font-black
                          text-sm
                          md:text-base
                          shadow-xl
                          hover:scale-105
                          transition-all
                        "
                      >
                        View Attendance
                      </button>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
