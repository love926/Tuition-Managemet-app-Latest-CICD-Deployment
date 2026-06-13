"use client";

import Link from "next/link";

import { usePathname } from "next/navigation";

import {
  Home,
  Users,
  ClipboardCheck,
  Wallet,
  Settings,
} from "lucide-react";

export default function Sidebar() {

  const pathname = usePathname();

  const activeClass =
    `
      flex
      items-center
      gap-3
      px-4
      py-4
      rounded-2xl
      bg-gradient-to-r
      from-indigo-600
      to-blue-500
      text-white
      shadow-lg
      font-semibold
    `;

  const normalClass =
    `
      flex
      items-center
      gap-3
      px-4
      py-4
      rounded-2xl
      hover:bg-gray-100
      text-gray-600
      transition-all
      font-medium
    `;

  return (
    <div
      className="
        w-72
        h-screen
        bg-white
        border-r
        p-5
        hidden
        md:flex
        flex-col
        shadow-sm
      "
    >

      {/* LOGO */}
      <div className="mb-10">

        <h1
          className="
            text-5xl
            font-black
            bg-gradient-to-r
            from-indigo-600
            to-blue-500
            bg-clip-text
            text-transparent
          "
        >
          EduTrack
        </h1>

        <p className="text-gray-500 mt-2">
          Tuition Management SaaS
        </p>
      </div>

      {/* NAVIGATION */}
      <div className="space-y-3">

        {/* DASHBOARD */}
        <Link
          href="/dashboard"
          className={
            pathname === "/dashboard"
              ? activeClass
              : normalClass
          }
        >

          <Home size={22} />

          Dashboard
        </Link>

        {/* CLASS */}
        <Link
          href="/dashboard/class"
          className={
            pathname.includes("/dashboard/class")
              ? activeClass
              : normalClass
          }
        >

          <Users size={22} />

          Classes
        </Link>

        {/* ATTENDANCE */}
        <Link
          href="/dashboard/attendance"
          className={
            pathname.includes("/dashboard/attendance")
              ? activeClass
              : normalClass
          }
        >

          <ClipboardCheck size={22} />

          Attendance
        </Link>

        {/* FEES */}
        <Link
          href="/dashboard/fees"
          className={
            pathname.includes("/dashboard/fees")
              ? activeClass
              : normalClass
          }
        >

          <Wallet size={22} />

          Fees
        </Link>

        {/* SETTINGS */}
        <Link
          href="/dashboard/settings"
          className={
            pathname.includes("/dashboard/settings")
              ? activeClass
              : normalClass
          }
        >

          <Settings size={22} />

          Settings
        </Link>
      </div>

      {/* FOOTER */}
      <div className="mt-auto">

        <div
          className="
            bg-gradient-to-r
            from-indigo-600
            to-blue-500
            rounded-3xl
            p-5
            text-white
            shadow-xl
          "
        >

          <h2 className="text-xl font-bold">
            EduTrack Pro 🚀
          </h2>

          <p className="text-sm text-white/80 mt-2">
            Manage attendance, fees,
            reports & students easily.
          </p>
        </div>
      </div>
    </div>
  );
}
