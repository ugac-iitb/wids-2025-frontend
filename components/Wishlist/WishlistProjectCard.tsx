"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ProjectItem } from "@/types/projectitem";
import { HeartOff, GripVertical, FileText, CheckCircle2 } from "lucide-react";

interface WishlistProjectCardProps {
  project: ProjectItem;
  sop?: string;
  priorityRank?: number | null; // 1 to 5 if currently in SOP priority slots
  onRemove: () => void;
  onAssignToPriority?: (rank: number) => void;
  isDragging?: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: (e: React.DragEvent) => void;
}

export function getSopPreview(sop: string | undefined | null): string {
  if (!sop || !sop.trim()) return "No SOP";
  const trimmed = sop.trim();
  if (trimmed.length > 15) {
    return trimmed.slice(0, 15) + "...";
  }
  return trimmed;
}

const WishlistProjectCard: React.FC<WishlistProjectCardProps> = ({
  project,
  sop,
  priorityRank,
  onRemove,
  onAssignToPriority,
  isDragging,
  onDragStart,
  onDragOver,
  onDrop,
}) => {
  const { id, project_title, project_type, project_domain_1, project_domain_2 } = project;
  const safeSrc = `/wids-2025/images/projects/project_image_${id}.jpg`;
  const sopSnippet = getSopPreview(sop);
  const hasSop = sop && sop.trim().length > 0;

  const tags = [project_type, project_domain_1, project_domain_2].filter(
    (t): t is string => Boolean(t && t.trim().length > 0)
  );

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`flex flex-col overflow-hidden rounded-2xl cursor-grab active:cursor-grabbing select-none
                 bg-gradient-to-br from-[#180d2c]/90 via-[#130724]/80 to-[#0a0316]/95
                 border transition-all duration-300 group relative
                 ${
                   priorityRank
                     ? "border-pink-500/60 shadow-[0_0_30px_rgba(236,72,153,0.35)] ring-1 ring-pink-400/40"
                     : "border-pink-500/20 shadow-lg hover:border-pink-400/50 hover:shadow-[0_0_25px_rgba(236,72,153,0.25)]"
                 }
                 ${isDragging ? "opacity-40 scale-95" : "hover:-translate-y-1.5"}`}
    >
      {/* Top Banner: Priority indicator or Drag Grip */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#0c0418]/90 border-b border-pink-500/15 text-xs">
        <div className="flex items-center gap-1.5 text-pink-300/80 font-medium">
          <GripVertical size={14} className="text-pink-400/60" />
          <span>Drag to reorder / slot</span>
        </div>

        {priorityRank ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-xs bg-gradient-to-r from-pink-500/25 to-purple-500/25 text-pink-200 border border-pink-400/40 shadow-sm">
            <CheckCircle2 size={12} className="text-pink-300" />
            Priority #{priorityRank}
          </span>
        ) : (
          <span className="text-zinc-500 text-[11px]">Wishlist</span>
        )}
      </div>

      {/* Image Area */}
      <div className="relative w-full p-3 flex items-center justify-center bg-[#070210]">
        <div className="relative w-full h-40 sm:h-44 overflow-hidden rounded-xl">
          <Link href={`/projects/${id}`} aria-label={`Open project: ${project_title}`} className="block h-full">
            <Image
              src={safeSrc}
              alt={project_title || "Project image"}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </Link>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex flex-col flex-1 px-5 py-4 space-y-3 text-center">
        <h3 className="line-clamp-2 text-base sm:text-lg font-semibold text-pink-100 group-hover:text-pink-300 transition-colors">
          <Link href={`/projects/${id}`} className="hover:text-pink-300 transition-colors">
            {project_title}
          </Link>
        </h3>

        <p className="text-xs sm:text-sm text-purple-200 font-medium">
          {project.mentor_name || project.mentor?.name || "Mentor"}
        </p>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {tags.map((tag, i) => (
              <span
                key={i}
                className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-pink-500/10 text-pink-300 border border-pink-400/20"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* SOP Status Badge (Crucial Specification) */}
        <div className="pt-2">
          {hasSop ? (
            <div
              title={sop}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-pink-500/15 text-pink-200 border border-pink-400/30 shadow-sm max-w-full truncate"
            >
              <FileText size={13} className="text-pink-400 shrink-0" />
              <span className="truncate">SOP: &ldquo;{sopSnippet}&rdquo;</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-zinc-800/80 text-zinc-400 border border-zinc-700/60">
              <FileText size={13} className="text-zinc-500 shrink-0" />
              <span>No SOP</span>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="border-t border-pink-500/15 mx-auto w-2/3 my-2"></div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {/* Quick slot assign (accessibility & touch devices) */}
          {onAssignToPriority && (
            <div className="flex items-center gap-1 text-xs">
              <span className="text-zinc-400 text-[11px] hidden sm:inline">Slot:</span>
              {[1, 2, 3, 4, 5].map((slotNum) => (
                <button
                  key={slotNum}
                  onClick={(e) => {
                    e.stopPropagation();
                    onAssignToPriority(slotNum);
                  }}
                  className={`w-6 h-6 rounded-full text-[11px] font-bold transition flex items-center justify-center ${
                    priorityRank === slotNum
                      ? "bg-pink-500 text-white shadow-sm"
                      : "bg-purple-950/60 text-purple-300 hover:bg-pink-500/20 border border-pink-500/30"
                  }`}
                  title={`Assign to Priority #${slotNum}`}
                >
                  {slotNum}
                </button>
              ))}
            </div>
          )}

          {/* Remove from Wishlist Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full
                       text-red-300 hover:text-red-200 bg-red-950/30 hover:bg-red-900/40 border border-red-500/30 transition"
            title="Remove from wishlist"
          >
            <HeartOff size={13} />
            <span className="hidden sm:inline">Remove</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default WishlistProjectCard;
