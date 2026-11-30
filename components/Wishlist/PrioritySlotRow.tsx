"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ProjectItem } from "@/types/projectitem";
import { X, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getProjectImageUrl } from "@/lib/image";

interface PrioritySlotRowProps {
  slotNumber: number; // 1 to 5
  project: ProjectItem | null;
  sopText: string;
  onSopChange: (sop: string) => void;
  onClearSlot: () => void;
  availableProjects?: ProjectItem[];
  onSelectProject?: (project: ProjectItem) => void;
}

const rankBadges: Record<number, { title: string; color: string; border: string; bg: string }> = {
  1: {
    title: "1st Preference",
    color: "text-amber-300",
    border: "border-amber-400/40",
    bg: "bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-transparent",
  },
  2: {
    title: "2nd Preference",
    color: "text-cyan-300",
    border: "border-cyan-400/40",
    bg: "bg-gradient-to-r from-cyan-500/20 via-blue-500/10 to-transparent",
  },
  3: {
    title: "3rd Preference",
    color: "text-fuchsia-300",
    border: "border-fuchsia-400/40",
    bg: "bg-gradient-to-r from-fuchsia-500/20 via-pink-500/10 to-transparent",
  },
  4: {
    title: "4th Preference",
    color: "text-violet-300",
    border: "border-violet-400/40",
    bg: "bg-gradient-to-r from-violet-500/20 via-purple-500/10 to-transparent",
  },
  5: {
    title: "5th Preference",
    color: "text-purple-300",
    border: "border-purple-400/40",
    bg: "bg-gradient-to-r from-purple-500/20 via-indigo-500/10 to-transparent",
  },
};

const PrioritySlotRow: React.FC<PrioritySlotRowProps> = ({
  slotNumber,
  project,
  sopText,
  onSopChange,
  onClearSlot,
  availableProjects = [],
  onSelectProject,
}) => {
  const badgeInfo = rankBadges[slotNumber] || rankBadges[1];
  const charCount = (sopText || "").length;
  const wordCount = (sopText || "").trim() ? (sopText || "").trim().split(/\s+/).length : 0;

  return (
    <div
      className={`rounded-2xl border transition-all duration-300 overflow-hidden bg-gradient-to-br from-[#120726]/90 via-[#0e0420]/80 to-[#070212]/95 shadow-xl ${
        project
          ? `${badgeInfo.border} shadow-[0_4px_25px_rgba(236,72,153,0.15)]`
          : "border-pink-500/20 hover:border-pink-500/40"
      }`}
    >
      {/* Slot Header Bar */}
      <div className={`flex items-center justify-between px-5 py-2.5 border-b border-pink-500/15 ${badgeInfo.bg}`}>
        <div className="flex items-center gap-2.5">
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center font-extrabold text-sm border ${badgeInfo.border} ${badgeInfo.color} bg-black/40 shadow-sm`}
          >
            {slotNumber}
          </span>
          <span className={`font-bold text-sm tracking-wide ${badgeInfo.color}`}>
            {badgeInfo.title}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {project ? (
            <button
              type="button"
              onClick={onClearSlot}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold text-pink-300/80 hover:text-white bg-pink-950/40 hover:bg-pink-900/60 border border-pink-500/30 transition shadow-sm"
              title="Remove from this preference slot (keeps project in wishlist)"
            >
              <X size={13} />
              <span>Remove from Preference</span>
            </button>
          ) : (
            <span className="text-xs text-zinc-500 italic">Empty preference slot</span>
          )}
        </div>
      </div>

      {/* Main Grid: Left Slot (Project Card) + Right (SOP Writing Space in front) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-6 items-stretch">
        {/* LEFT COLUMN: Project Slot Space (Occupied or Blank) */}
        <div className="lg:col-span-5 flex flex-col justify-center">
          <AnimatePresence mode="popLayout">
            {project ? (
              /* Occupied Slot Card */
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                transition={{ type: "spring", damping: 25, stiffness: 280 }}
                className="flex flex-col h-full rounded-xl overflow-hidden border border-pink-500/30 bg-[#0d041a] p-4 space-y-3 shadow-md relative group"
              >
                <div className="flex gap-3.5 items-start">
                  <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-lg overflow-hidden shrink-0 border border-pink-500/20 bg-black">
                    <Image
                      src={getProjectImageUrl(project)}
                      alt={project.project_title}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <h4 className="line-clamp-2 text-sm sm:text-base font-bold text-pink-100 hover:text-pink-300 transition-colors">
                      <Link href={`/projects/${project.id}`}>{project.project_title}</Link>
                    </h4>
                    <p className="text-xs text-purple-200 mt-1 truncate">
                      {project.mentor_name || project.mentor?.name || "Mentor"}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {project.project_type && (
                        <span className="px-2 py-0.5 text-[10px] rounded-full bg-pink-500/10 text-pink-300 border border-pink-400/20">
                          {project.project_type}
                        </span>
                      )}
                      {project.project_domain_1 && (
                        <span className="px-2 py-0.5 text-[10px] rounded-full bg-purple-500/10 text-purple-300 border border-purple-400/20 truncate max-w-[140px]">
                          {project.project_domain_1}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-pink-500/10 flex items-center justify-between text-xs text-zinc-400">
                  <span className="text-[11px] text-pink-300/70">
                    Reorder or swap in Wishlist above to change preference
                  </span>
                  <Link
                    href={`/projects/${project.id}`}
                    className="text-pink-400 hover:text-pink-300 underline text-xs ml-auto"
                  >
                    View Details
                  </Link>
                </div>
              </motion.div>
            ) : (
              /* Blank Space */
              <motion.div
                key={`empty-slot-${slotNumber}`}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-center justify-center p-6 sm:p-8 rounded-xl border-2 border-dashed border-pink-500/30 bg-purple-950/20 text-center min-h-[160px]"
              >
                <p className="text-sm sm:text-base font-bold text-pink-100">
                  Preference #{slotNumber} Slot Empty
                </p>
                <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                  Rearrange or swap projects in your Wishlist above to fill this preference.
                </p>

                {availableProjects.length > 0 && onSelectProject && (
                  <div className="mt-3.5">
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const selectedId = Number(e.target.value);
                        const found = availableProjects.find((p) => p.id === selectedId);
                        if (found) onSelectProject(found);
                      }}
                      className="text-xs px-3 py-1.5 rounded-lg bg-[#180a30] border border-pink-500/30 text-pink-200 focus:outline-none focus:ring-1 focus:ring-pink-500"
                    >
                      <option value="" disabled>
                        Or select from wishlist...
                      </option>
                      {availableProjects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.project_title.slice(0, 45)}...
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* RIGHT COLUMN: SOP Writing Space (in front of the blank space) */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between text-xs text-pink-200">
            <label className="font-semibold flex items-center gap-1.5 text-sm text-pink-200">
              <FileText size={15} className="text-pink-400" />
              <span>Statement of Purpose (SOP)</span>
            </label>
            <div className="flex items-center gap-2 text-zinc-400 text-xs">
              <span>{wordCount} words</span>
              <span>•</span>
              <span className={charCount > 20000 ? "text-red-400 font-bold" : ""}>
                {charCount.toLocaleString()} / 20,000 chars
              </span>
            </div>
          </div>

          <AnimatePresence mode="popLayout">
            <motion.div
              key={project ? project.id : `empty-sop-${slotNumber}`}
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25 }}
              className="flex-1 flex flex-col"
            >
              <textarea
                disabled={!project}
                value={project ? sopText : ""}
                onChange={(e) => onSopChange(e.target.value)}
                placeholder={
                  project
                    ? `Write your Statement of Purpose (SOP) for "${project.project_title}"...\nExplain why you are passionate about this project, your relevant coursework or background, and what you aim to learn/build.`
                    : `Add a project to Preference #${slotNumber} in your Wishlist above to write your SOP.`
                }
                rows={5}
                className={`w-full rounded-xl border p-3.5 text-sm transition focus:outline-none resize-y min-h-[140px] leading-relaxed ${
                  project
                    ? "bg-[#0c0418] border-pink-500/30 text-[#f1e8f8] placeholder-zinc-500 focus:border-pink-400 focus:ring-2 focus:ring-pink-500/30"
                    : "bg-black/30 border-zinc-800 text-zinc-600 placeholder-zinc-600 cursor-not-allowed"
                }`}
              />
            </motion.div>
          </AnimatePresence>

          <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
            <span className="text-[11px] text-zinc-400">
              SOP is preserved even if you remove project from preference.
            </span>
            {project && charCount > 0 && (
              <span className="text-[11px] text-emerald-400 font-medium">
                Draft Saved
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrioritySlotRow;
