"use client";

import React from "react";
import Link from "next/link";
import { Users, Calendar, BarChart2, ArrowRight } from "lucide-react";

interface DavBannerProps {
  variant?: "card" | "hero";
}

const DavBanner: React.FC<DavBannerProps> = ({ variant = "card" }) => {
  const isCard = variant === "card";

  const content = (
    <section
      className="relative overflow-hidden rounded-2xl border border-[rgba(190,160,255,0.22)] px-6 py-7 sm:px-10 sm:py-9 lg:px-14"
      style={{
        background: `
          radial-gradient(60% 120% at 0% 100%, rgba(224, 90, 165, 0.55), transparent 60%),
          radial-gradient(50% 90% at 45% 30%, rgba(130, 60, 170, 0.45), transparent 70%),
          radial-gradient(40% 80% at 100% 80%, rgba(70, 60, 190, 0.45), transparent 70%),
          linear-gradient(120deg, #24133a, #1a1540 60%, #161a45)
        `,
      }}
    >
      {/* Subtle starry backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `
            radial-gradient(1.5px 1.5px at 8% 25%, rgba(255,255,255,0.5) 50%, transparent 51%),
            radial-gradient(1.5px 1.5px at 48% 18%, rgba(255,255,255,0.4) 50%, transparent 51%),
            radial-gradient(1.5px 1.5px at 66% 55%, rgba(255,255,255,0.4) 50%, transparent 51%),
            radial-gradient(1.5px 1.5px at 92% 30%, rgba(255,255,255,0.5) 50%, transparent 51%),
            radial-gradient(1px 1px at 30% 70%, rgba(255,255,255,0.35) 50%, transparent 51%),
            radial-gradient(1px 1px at 80% 75%, rgba(255,255,255,0.35) 50%, transparent 51%)
          `,
        }}
      />

      {/* Sparkle stars */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute text-[#f6a7d4] opacity-75"
        style={{ left: "2%", top: "62%" }}
        width="22"
        height="22"
        viewBox="0 0 24 24"
      >
        <path
          fill="currentColor"
          d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z"
        />
      </svg>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute text-[#f6a7d4] opacity-75"
        style={{ left: isCard ? "50%" : "58%", top: isCard ? "22%" : "18%" }}
        width={isCard ? 26 : 24}
        height={isCard ? 26 : 24}
        viewBox="0 0 24 24"
      >
        <path
          fill="currentColor"
          d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z"
        />
      </svg>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute text-[#f6a7d4] opacity-75"
        style={{ right: isCard ? "5%" : "4%", top: isCard ? "58%" : "60%" }}
        width="18"
        height="18"
        viewBox="0 0 24 24"
      >
        <path
          fill="currentColor"
          d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z"
        />
      </svg>

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-6">
        <div className="text-left">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <img
              src="/WiDS/images/dav/dav-logo.png"
              alt="DAV logo"
              className="h-11 sm:h-[60px] w-auto flex-none drop-shadow-[0_0_12px_rgba(255,255,255,0.25)]"
            />
            <h1 className="m-0 text-3xl sm:text-4xl lg:text-[48px] font-extrabold tracking-tight text-[#f4f1ff] leading-[1.1]">
              DAV WiDS Project
            </h1>
          </div>

          <div className="mt-6 flex flex-wrap gap-3.5">
            <div className="flex items-center gap-2.5 rounded-[10px] border border-[rgba(190,160,255,0.2)] bg-[#0f0b1f]/65 px-3.5 py-2">
              <Users size={20} className="text-[#f07bbd] shrink-0" />
              <div className="leading-tight">
                <b className="block text-[13px] font-bold text-[#f4f1ff]">Mentors</b>
                <span className="block text-xs text-[#b3a9d6]">DAV Team</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-[10px] border border-[rgba(190,160,255,0.2)] bg-[#0f0b1f]/65 px-3.5 py-2">
              <Calendar size={20} className="text-[#f07bbd] shrink-0" />
              <div className="leading-tight">
                <b className="block text-[13px] font-bold text-[#f4f1ff]">Duration</b>
                <span className="block text-xs text-[#b3a9d6]">
                  {isCard ? "4 weeks" : "4 weeks (both tracks)"}
                </span>
              </div>
            </div>

            {isCard && (
              <div className="flex items-center gap-2.5 rounded-[10px] border border-[rgba(190,160,255,0.2)] bg-[#0f0b1f]/65 px-3.5 py-2">
                <BarChart2 size={20} className="text-[#f07bbd] shrink-0" />
                <div className="leading-tight">
                  <b className="block text-[13px] font-bold text-[#f4f1ff]">Tracks</b>
                  <span className="block text-xs text-[#b3a9d6]">Beginner · Advanced</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {isCard && (
          <span className="inline-flex items-center gap-2 rounded-[10px] bg-white px-5 py-3 text-[15px] font-bold text-[#2a1640] shadow-lg transition-all duration-200 group-hover:bg-[#f07bbd] group-hover:text-white">
            <span>Explore tracks</span>
            <ArrowRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        )}
      </div>
    </section>
  );

  if (isCard) {
    return (
      <Link
        href="/DAV-project"
        aria-label="Open DAV WiDS Project"
        className="group block w-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_50px_-20px_rgba(224,90,165,0.55)] rounded-2xl"
      >
        {content}
      </Link>
    );
  }

  return content;
};

export default DavBanner;
