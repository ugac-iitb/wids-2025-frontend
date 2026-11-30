"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ProjectItem } from "@/types/projectitem";
import { getProjectImageUrl } from "@/lib/image";
import {
  HeartOff,
  GripVertical,
  FileText,
  CheckCircle2,
  ArrowLeftRight,
} from "lucide-react";

interface WishlistProjectCardProps {
  project: ProjectItem;
  sop?: string;
  preferenceRank?: number | null; // 1 to 5 if currently in SOP preference slots
  onRemove: () => void;
  isSwapSource?: boolean;
  isSwapTarget?: boolean;
  onSwapClick?: () => void;
  isDragging?: boolean;
  isDragOverTarget?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  onDragEnd?: () => void;
  onTouchStart?: (e: React.TouchEvent) => void;
  onTouchMove?: (e: React.TouchEvent) => void;
  onTouchEnd?: (e: React.TouchEvent) => void;
  onTouchCancel?: (e: React.TouchEvent) => void;
  dataIndex?: number;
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
  preferenceRank,
  onRemove,
  isSwapSource,
  isSwapTarget,
  onSwapClick,
  isDragging,
  isDragOverTarget,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onTouchCancel,
  dataIndex,
}) => {
  const { id, project_title, project_type, project_domain_1, project_domain_2 } = project;
  const [imgSrc, setImgSrc] = useState<string>(() => getProjectImageUrl(project));

  useEffect(() => {
    setImgSrc(getProjectImageUrl(project));
  }, [project.project_image_drive_link, project.project_image, project.id]);

  const sopSnippet = getSopPreview(sop);
  const hasSop = sop && sop.trim().length > 0;

  const tags = [project_type, project_domain_1, project_domain_2].filter(
    (t): t is string => Boolean(t && t.trim().length > 0)
  );

  return (
    <div
      data-wishlist-index={dataIndex}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchCancel}
      onContextMenu={(e) => {
        if (isDragging) e.preventDefault();
      }}
      style={{ touchAction: isDragging ? "none" : "auto" }}
      className={`flex flex-col h-full overflow-hidden rounded-2xl select-none
                 bg-gradient-to-br from-[#180d2c]/95 via-[#130724]/90 to-[#0a0316]/95
                 border transition-all duration-300 group relative
                 ${
                   isDragging
                     ? "opacity-95 scale-[1.05] -rotate-2 -translate-y-4 shadow-[0_30px_60px_rgba(236,72,153,0.6),0_10px_25px_rgba(0,0,0,0.8)] ring-4 ring-pink-400 z-50 cursor-grabbing bg-[#25103f] border-pink-300"
                     : isDragOverTarget
                     ? "scale-[0.97] border-pink-400 ring-2 ring-pink-400/80 shadow-[0_0_35px_rgba(236,72,153,0.45)] bg-[#1e0c33] transition-transform duration-200"
                     : isSwapSource
                     ? "border-amber-400 ring-2 ring-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.45)] cursor-grab active:cursor-grabbing"
                     : isSwapTarget
                     ? "border-pink-400/80 ring-1 ring-pink-400/50 shadow-[0_0_25px_rgba(236,72,153,0.3)] hover:scale-[1.01] cursor-grab active:cursor-grabbing"
                     : preferenceRank
                     ? "border-pink-500/60 shadow-[0_0_30px_rgba(236,72,153,0.35)] ring-1 ring-pink-400/40 hover:-translate-y-1.5 hover:shadow-[0_15px_30px_rgba(236,72,153,0.3)] cursor-grab active:cursor-grabbing"
                     : "border-pink-500/20 shadow-lg hover:border-pink-400/50 hover:-translate-y-1.5 hover:shadow-[0_15px_30px_rgba(236,72,153,0.25)] cursor-grab active:cursor-grabbing"
                 }`}
    >
      {/* Drop Target Indicator Overlay */}
      {isDragOverTarget && (
        <div className="absolute inset-0 z-30 pointer-events-none rounded-2xl border-2 border-dashed border-pink-400 bg-pink-500/15 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="px-4 py-2 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-white font-bold text-xs shadow-xl flex items-center gap-2 animate-bounce">
            <ArrowLeftRight size={14} />
            <span>Release to move here</span>
          </div>
        </div>
      )}

      {/* Floating Pickup Indicator while dragging */}
      {isDragging && (
        <div className="absolute top-2 right-2 z-40 px-2.5 py-1 rounded-full bg-pink-500/90 text-white font-bold text-[11px] shadow-md flex items-center gap-1.5 animate-pulse">
          <GripVertical size={12} />
          <span>Moving #{preferenceRank || "Card"}</span>
        </div>
      )}

      {/* Top Banner: Preference indicator & Drag to rearrange */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#0c0418]/90 border-b border-pink-500/15 text-xs shrink-0">
        <div className="flex items-center gap-1.5 text-pink-300/80 font-medium">
          <GripVertical size={14} className="text-pink-400/60 shrink-0" />
          <span className="hidden sm:inline">Drag to rearrange</span>
          <span className="sm:hidden text-[11px]">Hold &amp; drag</span>
        </div>

        {preferenceRank ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-xs bg-gradient-to-r from-pink-500/25 to-purple-500/25 text-pink-200 border border-pink-400/40 shadow-sm">
            <CheckCircle2 size={12} className="text-pink-300" />
            Preference #{preferenceRank}
          </span>
        ) : (
          <span className="text-zinc-500 text-[11px]">Wishlist</span>
        )}
      </div>

      {/* Image Area (Consistent Height) */}
      <div className="relative w-full p-3 flex items-center justify-center bg-[#070210] shrink-0">
        <div className="relative w-full h-40 sm:h-44 overflow-hidden rounded-xl">
          <Link href={`/projects/${id}`} aria-label={`Open project: ${project_title}`} className="block h-full">
            <Image
              src={imgSrc}
              alt={project_title || "Project image"}
              fill
              unoptimized
              onError={() => setImgSrc("/WiDS/images/placeholder.png")}
              className="object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </Link>
        </div>
      </div>

      {/* Content Area (Consistent Heights for Equal Card Sizing) */}
      <div className="flex flex-col flex-1 px-5 py-4 text-center justify-between">
        <div className="space-y-2">
          {/* Title with Fixed Height so 1-line and 2-line titles occupy exact same space */}
          <div className="h-14 flex items-center justify-center">
            <h3 className="line-clamp-2 text-base sm:text-lg font-semibold text-pink-100 group-hover:text-pink-300 transition-colors leading-snug">
              <Link href={`/projects/${id}`} className="hover:text-pink-300 transition-colors">
                {project_title}
              </Link>
            </h3>
          </div>

          {/* Mentor Name (Consistent Height) */}
          <p className="h-5 flex items-center justify-center text-xs sm:text-sm text-purple-200 font-medium truncate">
            {project.mentor_name || project.mentor?.name || "Mentor to be announced"}
          </p>

          {/* Tags (Consistent Height) */}
          <div className="h-7 flex items-center justify-center gap-1.5 overflow-hidden">
            {tags.slice(0, 3).map((tag, i) => (
              <span
                key={i}
                className="px-2.5 py-0.5 text-[11px] font-medium rounded-full bg-pink-500/10 text-pink-300 border border-pink-400/20 truncate max-w-[130px]"
              >
                {tag}
              </span>
            ))}
          </div>

          {/* SOP Status Badge (Consistent Height) */}
          <div className="h-8 flex items-center justify-center pt-1">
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
        </div>

        <div>
          {/* Divider */}
          <div className="border-t border-pink-500/15 mx-auto w-2/3 my-2.5"></div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between gap-2 pt-1">
            {/* Swap Button */}
            {onSwapClick && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSwapClick();
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs rounded-full transition shadow-sm ${
                  isSwapSource
                    ? "bg-amber-400 text-black border border-amber-300 ring-2 ring-amber-300 font-bold animate-pulse"
                    : isSwapTarget
                    ? "bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white border border-pink-300 ring-2 ring-pink-300 shadow-[0_0_20px_rgba(236,72,153,0.9)] font-extrabold animate-pulse hover:scale-105"
                    : "bg-purple-950/60 text-purple-200 hover:text-white hover:bg-pink-500/20 border border-pink-500/30 font-medium"
                }`}
                title={
                  isSwapSource
                    ? "Click to cancel swap"
                    : isSwapTarget
                    ? "Click to swap preferences with this project"
                    : "Swap preference with another project"
                }
              >
                <ArrowLeftRight size={13} className={isSwapTarget ? "animate-bounce" : ""} />
                <span>
                  {isSwapSource
                    ? "Cancel Swap"
                    : isSwapTarget
                    ? "Swap with this"
                    : "Swap"}
                </span>
              </button>
            )}

            {/* Remove from Wishlist Button */}
            <button
              type="button"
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
    </div>
  );
};

export default WishlistProjectCard;
