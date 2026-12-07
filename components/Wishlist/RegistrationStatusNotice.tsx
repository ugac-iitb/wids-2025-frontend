"use client";

import React from "react";
import { Clock, Lock } from "lucide-react";
import { REGISTRATION_CLOSED_MESSAGE } from "@/lib/registrationWindow";

export const RegistrationCountdownBanner: React.FC<{
  formattedRemaining: string;
  deadlineLabel?: string;
  message?: string;
  compact?: boolean;
}> = ({ formattedRemaining, deadlineLabel = "11:59 PM IST", message, compact = false }) => {
  return (
    <div
      className={`mx-auto flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 rounded-2xl border border-amber-400/45 bg-gradient-to-r from-amber-500/15 via-pink-500/15 to-purple-500/15 px-5 ${
        compact ? "py-3" : "py-4"
      } text-center shadow-[0_0_25px_rgba(245,158,11,0.2)] backdrop-blur-md`}
    >
      <div className="flex items-center gap-2 text-amber-200 text-xs sm:text-sm font-semibold">
        <Clock size={16} className="text-amber-300 shrink-0 animate-pulse" />
        <span>{message || `Mentee applications close at ${deadlineLabel}`}</span>
      </div>
      <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/40 bg-black/40 px-4 py-1 font-mono text-base sm:text-lg font-extrabold tracking-wider text-amber-300">
        <span>{formattedRemaining}</span>
        <span className="text-[11px] font-sans font-medium uppercase tracking-wide text-amber-200/80">
          left
        </span>
      </div>
    </div>
  );
};

export const RegistrationClosedNotice: React.FC = () => {
  return (
    <section className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#090514] via-[#140828] to-[#070210] px-6 pt-24 text-center text-white">
      <div className="max-w-lg rounded-2xl border border-pink-500/30 bg-[#120726]/85 p-8 sm:p-10 shadow-[0_0_40px_rgba(236,72,153,0.2)]">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-pink-400/35 bg-pink-500/15 text-pink-300">
          <Lock size={26} />
        </div>
        <h1 className="bg-gradient-to-r from-pink-300 via-fuchsia-300 to-purple-300 bg-clip-text text-2xl sm:text-3xl font-extrabold text-transparent leading-snug">
          {REGISTRATION_CLOSED_MESSAGE}
        </h1>
      </div>
    </section>
  );
};
