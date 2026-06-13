"use client";

import { usePathname } from "next/navigation";

import {
  Bell,
  Search,
} from "lucide-react";

export default function Header() {

  const pathname = usePathname();

  // PAGE TITLE
  const getTitle = () => {

    if (
      pathname.includes("/attendance")
    ) {
      return "Attendance 📋";
    }

    if (
      pathname.includes("/fees")
    ) {
      return "Fees Management 💳";
    }

    if (
      pathname.includes("/settings")
    ) {
      return "Settings ⚙️";
    }

    if (
      pathname.includes("/class")
    ) {
      return "Classes 📚";
    }

    return "EduTrack 🚀";
  };

  // PAGE SUBTITLE
  const getSubtitle = () => {

    if (
      pathname.includes("/attendance")
    ) {
      return "Manage student attendance";
    }

    if (
      pathname.includes("/fees")
    ) {
      return "Track fees & payments";
    }

    if (
      pathname.includes("/settings")
    ) {
      return "Manage application settings";
    }

    if (
      pathname.includes("/class")
    ) {
      return "Manage classes & students";
    }

    return "Tuition Management SaaS";
  };

  return (
    <div
      className="
        bg-gradient-to-r
        from-indigo-700
        via-blue-600
        to-cyan-500
        p-6
        text-white
        rounded-b-[40px]
        shadow-2xl
        relative
        overflow-hidden
      "
    >

      {/* BLUR CIRCLES */}
      <div
        className="
          absolute
          -top-10
          -right-10
          w-40
          h-40
          bg-white/10
          rounded-full
          blur-3xl
        "
      />

      <div
        className="
          absolute
          bottom-0
          left-0
          w-32
          h-32
          bg-cyan-300/10
          rounded-full
          blur-2xl
        "
      />

      {/* CONTENT */}
      <div className="flex items-center justify-between relative z-10">

        {/* LEFT */}
        <div>

          <h1 className="text-4xl font-black tracking-tight">

            {getTitle()}
          </h1>

          <p className="text-white/80 mt-2 text-sm">

            {getSubtitle()}
          </p>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-3">

          {/* SEARCH */}
          <button
            className="
              w-12
              h-12
              bg-white/15
              rounded-2xl
              flex
              items-center
              justify-center
              backdrop-blur-xl
              hover:bg-white/20
              transition-all
              active:scale-95
            "
          >

            <Search size={20} />

          </button>

          {/* NOTIFICATIONS */}
          <button
            className="
              w-12
              h-12
              bg-white/15
              rounded-2xl
              flex
              items-center
              justify-center
              relative
              backdrop-blur-xl
              hover:bg-white/20
              transition-all
              active:scale-95
            "
          >

            <Bell size={20} />

            {/* BADGE */}
            <span
              className="
                absolute
                top-2
                right-2
                min-w-[18px]
                h-[18px]
                px-1
                rounded-full
                bg-red-500
                text-[10px]
                font-bold
                flex
                items-center
                justify-center
                shadow-lg
              "
            >

              3
            </span>
          </button>
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-3 gap-4 mt-8">

        <div
          className="
            bg-white/10
            backdrop-blur-xl
            rounded-3xl
            p-4
            text-center
            border
            border-white/10
          "
        >

          <h2 className="text-3xl font-black">
            12
          </h2>

          <p className="text-white/70 text-sm mt-1">
            Classes
          </p>
        </div>

        <div
          className="
            bg-white/10
            backdrop-blur-xl
            rounded-3xl
            p-4
            text-center
            border
            border-white/10
          "
        >

          <h2 className="text-3xl font-black">
            320
          </h2>

          <p className="text-white/70 text-sm mt-1">
            Students
          </p>
        </div>

        <div
          className="
            bg-white/10
            backdrop-blur-xl
            rounded-3xl
            p-4
            text-center
            border
            border-white/10
          "
        >

          <h2 className="text-3xl font-black">
            91%
          </h2>

          <p className="text-white/70 text-sm mt-1">
            Attendance
          </p>
        </div>
      </div>
    </div>
  );
}
