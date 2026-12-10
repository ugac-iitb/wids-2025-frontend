"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ProjectItem } from "@/types/projectitem";
import { getProjectImageUrl } from "@/lib/image";
import { useFinalAlloc } from "@/lib/registrationWindow";

type ProjectDetailsCardProps = {
  project: ProjectItem;
  onWishlistToggle?: () => void;
  actionSlot?: React.ReactNode;
};

const ProjectDetailsCard = ({
  project,
  onWishlistToggle,
  actionSlot,
}: ProjectDetailsCardProps) => {
  const isWishlisted = !!project.is_wishlisted;
  const isFinalAlloc = useFinalAlloc();
  const [imgSrc, setImgSrc] = useState<string>(() => getProjectImageUrl(project));

  useEffect(() => {
    setImgSrc(getProjectImageUrl(project));
  }, [project.project_image_drive_link, project.project_image, project.id]);

  const durationDisplay = project.duration_weeks
    ? String(project.duration_weeks).toLowerCase().includes("week")
      ? project.duration_weeks
      : `${project.duration_weeks} Weeks`
    : "Flexible";

  const formatWeeklyCommitment = (val?: string | number | null): string => {
    if (val === null || val === undefined) return "Flexible";
    const s = String(val).trim().replace(/\.+$/, "");
    if (!s) return "Flexible";
    const lower = s.toLowerCase();
    if (lower.includes("week")) return s;
    if (lower.includes("hour") || lower.includes("hr")) return `${s} / week`;
    return `${s} hrs / week`;
  };

  const weeklyCommitmentDisplay = formatWeeklyCommitment(
    project.weekly_time_commitment ?? project.weekly_hours
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="w-full max-w-7xl space-y-8 text-left"
    >
      {/* ---------------------------------------------------- */}
      {/* 1. HERO HEADER (FULL WIDTH)                          */}
      {/* ---------------------------------------------------- */}
      <div className="rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#1a0c32]/90 via-[#120626]/90 to-[#0a0216]/95 p-6 sm:p-10 shadow-2xl relative overflow-hidden backdrop-blur-xl space-y-5">
        {/* Ambient background glow */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          {/* Metadata badges on top (Project ID, Category, and Domains) */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-full font-bold bg-pink-500/20 text-pink-300 border border-pink-400/30">
              Project #{project.id}
            </span>
            {project.project_type && (
              <span className="px-3 py-1 rounded-full font-semibold bg-purple-500/20 text-purple-200 border border-purple-400/30">
                {project.project_type}
              </span>
            )}
            {project.project_domain_1 && (
              <span className="px-3 py-1 rounded-full font-semibold bg-cyan-500/15 text-cyan-200 border border-cyan-400/30">
                {project.project_domain_1}
              </span>
            )}
            {project.project_domain_2 && (
              <span className="px-3 py-1 rounded-full font-semibold bg-pink-500/15 text-pink-200 border border-pink-400/30">
                {project.project_domain_2}
              </span>
            )}
          </div>

          {/* Main Title (Full Width) */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-100 via-fuchsia-100 to-purple-200 leading-tight pt-1">
            {project.project_title}
          </h1>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* 2. TWO-COLUMN BALANCED SECTION                       */}
      {/* ---------------------------------------------------- */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ==================================================== */}
        {/* LEFT COLUMN: Image Showcase + Project Mentor Details */}
        {/* ==================================================== */}
        <div className="lg:col-span-7 space-y-6">
          {/* Project Visual Showcase */}
          <div className="rounded-3xl border border-pink-500/20 bg-[#080214] overflow-hidden shadow-xl relative group">
            <div className="relative w-full h-72 sm:h-96 bg-black flex items-center justify-center">
              <Image
                src={imgSrc}
                alt={project.project_title}
                fill
                priority
                unoptimized
                onError={() => setImgSrc("/WiDS/images/placeholder.png")}
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080214] via-transparent to-transparent opacity-60" />
            </div>
          </div>

          {/* Pre-Requisites & Requirements Card */}
          <div className="rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#160a2c]/80 via-[#100422]/80 to-[#0a0216]/90 p-6 sm:p-7 shadow-xl space-y-3.5">
            <div className="pb-3 border-b border-pink-500/15">
              <h3 className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                Pre-Requisites &amp; Requirements
              </h3>
            </div>

            {project.pre_requisites && project.pre_requisites.trim() ? (
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-4">
                <p className="text-zinc-200 text-sm leading-relaxed whitespace-pre-line">
                  {project.pre_requisites}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-pink-500/20 bg-purple-950/20 p-4 text-center">
                <p className="text-xs sm:text-sm text-pink-200 font-medium">
                  No strict prerequisites specified. Open to enthusiastic mentees willing to learn.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ==================================================== */}
        {/* RIGHT COLUMN: Wishlist CTA, Mentor Details, Key Specs */}
        {/* ==================================================== */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Primary Action Card (Wishlist toggle or custom action slot e.g. WhatsApp invite) */}
          {actionSlot ? (
            actionSlot
          ) : !isFinalAlloc ? (
            <div className="rounded-3xl border border-pink-500/30 bg-gradient-to-br from-[#200e38]/90 via-[#16082c]/90 to-[#0d031c]/95 p-6 shadow-2xl">
              <button
                type="button"
                onClick={onWishlistToggle}
                className={`w-full inline-flex items-center justify-center px-6 py-3.5 text-sm sm:text-base font-bold rounded-full transition-all duration-300 shadow-lg ${
                  isWishlisted
                    ? "bg-red-950/50 hover:bg-red-900/60 text-red-200 border border-red-500/40 shadow-[0_0_25px_rgba(239,68,68,0.25)] hover:scale-[1.01]"
                    : "bg-gradient-to-r from-pink-500 via-fuchsia-600 to-purple-600 text-white shadow-[0_0_30px_rgba(236,72,153,0.4)] hover:brightness-110 hover:scale-[1.01]"
                }`}
              >
                {isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
              </button>
            </div>
          ) : null}

          {/* 2. Project Mentor Details Card */}
          <div className="rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#160a2c]/80 via-[#100422]/80 to-[#0a0216]/90 p-6 shadow-xl space-y-3">
            <div className="pb-3 border-b border-pink-500/15">
              <h3 className="text-xs font-bold text-pink-300 uppercase tracking-wider">
                Project Mentor Details
              </h3>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <h4 className="text-base sm:text-lg font-bold text-pink-100">
                  {project.mentor?.name || "Mentor to be announced"}
                </h4>
                {project.mentor?.email && (
                  <a
                    href={`mailto:${project.mentor.email}`}
                    className="text-xs text-pink-300 hover:text-white underline font-mono transition block"
                  >
                    {project.mentor.email}
                  </a>
                )}
              </div>

              {project.co_mentor?.name &&
                project.co_mentor.name.trim() !== "" &&
                project.co_mentor.name !== project.mentor?.name && (
                  <div className="space-y-1 pt-2.5 border-t border-pink-500/10">
                    <div className="text-[10px] font-semibold text-purple-300 uppercase tracking-wider">
                      Co-Mentor
                    </div>
                    <h4 className="text-base sm:text-lg font-bold text-pink-100">
                      {project.co_mentor.name}
                    </h4>
                    {project.co_mentor.email && (
                      <a
                        href={`mailto:${project.co_mentor.email}`}
                        className="text-xs text-pink-300 hover:text-white underline font-mono transition block"
                      >
                        {project.co_mentor.email}
                      </a>
                    )}
                  </div>
                )}
            </div>
          </div>

          {/* 3. Key Specifications Grid */}
          <div className="rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#160a2c]/80 via-[#100422]/80 to-[#0a0216]/90 p-6 shadow-xl space-y-4">
            <div className="pb-3 border-b border-pink-500/15">
              <h3 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                Key Project Details
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Stat 1: Duration */}
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-3.5 space-y-1">
                <div className="text-xs text-zinc-400 font-medium">
                  Duration
                </div>
                <div className="font-bold text-sm text-pink-100">
                  {durationDisplay}
                </div>
              </div>

              {/* Stat 2: Mentees */}
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-3.5 space-y-1">
                <div className="text-xs text-zinc-400 font-medium">
                  Team Size
                </div>
                <div className="font-bold text-sm text-pink-100">
                  {project.number_of_mentees ? `${project.number_of_mentees} Mentees` : "TBD"}
                </div>
              </div>

              {/* Stat 3: Project Type */}
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-3.5 space-y-1">
                <div className="text-xs text-zinc-400 font-medium">
                  Category
                </div>
                <div className="font-bold text-sm text-pink-100 truncate">
                  {project.project_type || "Standard"}
                </div>
              </div>

              {/* Stat 4: Weekly Time Commitment */}
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-3.5 space-y-1">
                <div className="text-xs text-zinc-400 font-medium">
                  Weekly Commitment
                </div>
                <div className="font-bold text-sm text-pink-100 leading-snug">
                  {weeklyCommitmentDisplay}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* 3. FULL-WIDTH PROJECT OVERVIEW & DESCRIPTION        */}
      {/* (Right below common horizontal line of both columns) */}
      {/* ---------------------------------------------------- */}
      <div className="w-full rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#160a2c]/85 via-[#100422]/85 to-[#0a0216]/95 p-6 sm:p-10 shadow-2xl space-y-4">
        <div className="pb-4 border-b border-pink-500/15">
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-wide">
            Project Overview &amp; Description
          </h2>
        </div>
        <p className="text-zinc-200 text-sm sm:text-base lg:text-lg leading-relaxed whitespace-pre-line font-normal">
          {project.project_description || "No project description provided."}
        </p>
      </div>
    </motion.div>
  );
};

export default ProjectDetailsCard;
