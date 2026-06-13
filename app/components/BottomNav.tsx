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

export default function BottomNav() {

  const pathname = usePathname();

  const activeClass =
    "flex flex-col items-center text-blue-600 text-xs font-semibold";

  const normalClass =
    "flex flex-col items-center text-gray-500 text-xs";

  return (
    <div
      className="
        fixed
        bottom-0
        left-0
        right-0
        bg-white
        border-t
        py-3
        flex
        justify-around
        md:hidden
        z-50
        shadow-lg
      "
    >

      {/* HOME */}
      <Link
        href="/dashboard"
        className={
          pathname === "/dashboard"
            ? activeClass
            : normalClass
        }
      >

        <Home size={22} />

        <span className="mt-1">
          Home
        </span>

      </Link>

      {/* CLASSES */}
      <Link
        href="/dashboard/class"
        className={
          pathname.includes("/dashboard/class")
            ? activeClass
            : normalClass
        }
      >

        <Users size={22} />

        <span className="mt-1">
          Classes
        </span>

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

        <span className="mt-1">
          Attendance
        </span>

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

        <span className="mt-1">
          Fees
        </span>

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

        <span className="mt-1">
          Settings
        </span>

      </Link>
    </div>
  );
}
