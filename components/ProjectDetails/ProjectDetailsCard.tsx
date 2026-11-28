"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Heart,
  HeartOff,
  BookOpen,
  GraduationCap,
  Clock,
  Users,
  Sparkles,
  FolderGit2,
  UserCheck,
  Mail,
  ExternalLink,
  Layers,
} from "lucide-react";
import { ProjectItem } from "@/types/projectitem";

type ProjectDetailsCardProps = {
  project: ProjectItem;
  onWishlistToggle: () => void;
};

const ProjectDetailsCard = ({ project, onWishlistToggle }: ProjectDetailsCardProps) => {
  const isWishlisted = !!project.is_wishlisted;
  const imgSrc = `/wids-2025/images/projects/project_image_${project.id}.jpg`;
  const tags = [
    project.project_type,
    project.project_domain_1,
    project.project_domain_2,
  ].filter((t): t is string => Boolean(t && t.trim().length > 0));

  const mentorInitials = (project.mentor?.name || "M")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const durationDisplay = project.duration_weeks
    ? String(project.duration_weeks).toLowerCase().includes("week")
      ? project.duration_weeks
      : `${project.duration_weeks} Weeks`
    : "Flexible";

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
      <div className="rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#1a0c32]/90 via-[#120626]/90 to-[#0a0216]/95 p-6 sm:p-10 shadow-2xl relative overflow-hidden backdrop-blur-xl">
        {/* Ambient background glow */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          {/* Metadata badges */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-3 py-1 rounded-full font-bold bg-pink-500/20 text-pink-300 border border-pink-400/30">
              Project #{project.id}
            </span>
            {project.project_type && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold bg-purple-500/20 text-purple-200 border border-purple-400/30">
                <Sparkles size={12} className="text-purple-300" />
                {project.project_type}
              </span>
            )}
            {project.project_domain_1 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold bg-cyan-500/15 text-cyan-200 border border-cyan-400/30">
                <Layers size={12} className="text-cyan-300" />
                {project.project_domain_1}
              </span>
            )}
          </div>

          {/* Main Title (Full Width) */}
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-100 via-fuchsia-100 to-purple-200 leading-tight">
            {project.project_title}
          </h1>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {tags.map((tag, i) => (
                <span
                  key={i}
                  className="px-3 py-1 text-xs font-medium rounded-full bg-pink-500/10 text-pink-300 border border-pink-400/20"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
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
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080214] via-transparent to-transparent opacity-60" />
            </div>

            {project.project_image_drive_link && (
              <div className="px-5 py-3 border-t border-pink-500/15 bg-[#0e0420]/90 flex items-center justify-between text-xs">
                <span className="text-zinc-400">High-Resolution Asset Preview</span>
                <a
                  href={project.project_image_drive_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-pink-300 hover:text-white transition font-medium underline"
                >
                  <span>Open Drive Image</span>
                  <ExternalLink size={13} />
                </a>
              </div>
            )}
          </div>

          {/* Project Mentor Details (Placed here where top of description was) */}
          <div className="rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#160a2c]/80 via-[#100422]/80 to-[#0a0216]/90 p-6 sm:p-7 shadow-xl space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-pink-500/15">
              <UserCheck size={18} className="text-pink-400" />
              <h3 className="text-xs font-bold text-pink-300 uppercase tracking-wider">
                Project Mentor Details
              </h3>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-700 flex items-center justify-center font-extrabold text-white text-base shadow-md shrink-0 border border-pink-300/30">
                {mentorInitials}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-base sm:text-lg font-bold text-pink-100 truncate">
                  {project.mentor?.name || "Mentor to be announced"}
                </h4>
                {project.mentor?.email && (
                  <a
                    href={`mailto:${project.mentor.email}`}
                    className="inline-flex items-center gap-1.5 text-xs text-pink-300 hover:text-white mt-1 transition truncate max-w-full"
                    title={`Email ${project.mentor.email}`}
                  >
                    <Mail size={13} className="shrink-0" />
                    <span className="truncate underline font-mono">{project.mentor.email}</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ==================================================== */}
        {/* RIGHT COLUMN: Wishlist CTA, Prerequisites, Key Specs */}
        {/* ==================================================== */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1. Primary Action: Wishlist Card (Hero CTA) */}
          <div className="rounded-3xl border border-pink-500/30 bg-gradient-to-br from-[#200e38]/90 via-[#16082c]/90 to-[#0d031c]/95 p-6 shadow-2xl space-y-4">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-lg font-bold text-white">Interested in this project?</h3>
              <p className="text-xs text-zinc-300 leading-relaxed">
                Add this project to your Wishlist to order your preferences and submit your Statement of Purpose (SOP).
              </p>
            </div>

            <button
              type="button"
              onClick={onWishlistToggle}
              className={`w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-bold rounded-full transition-all duration-300 shadow-lg ${
                isWishlisted
                  ? "bg-red-950/50 hover:bg-red-900/60 text-red-200 border border-red-500/40 shadow-[0_0_25px_rgba(239,68,68,0.25)] hover:scale-[1.01]"
                  : "bg-gradient-to-r from-pink-500 via-fuchsia-600 to-purple-600 text-white shadow-[0_0_30px_rgba(236,72,153,0.4)] hover:brightness-110 hover:scale-[1.01]"
              }`}
            >
              {isWishlisted ? (
                <>
                  <HeartOff size={18} className="text-red-300" />
                  <span>Remove from Wishlist</span>
                </>
              ) : (
                <>
                  <Heart size={18} className="fill-white/20 text-white" />
                  <span>Add to Wishlist</span>
                </>
              )}
            </button>
          </div>

          {/* 2. Prerequisites & Requirements Card (Moved here where mentor details used to be) */}
          <div className="rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#160a2c]/80 via-[#100422]/80 to-[#0a0216]/90 p-6 shadow-xl space-y-3.5">
            <div className="flex items-center gap-2 pb-3 border-b border-pink-500/15">
              <GraduationCap size={18} className="text-purple-400" />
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

          {/* 3. Bento Key Specifications Grid */}
          <div className="rounded-3xl border border-pink-500/20 bg-gradient-to-br from-[#160a2c]/80 via-[#100422]/80 to-[#0a0216]/90 p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-pink-500/15">
              <Layers size={18} className="text-cyan-400" />
              <h3 className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
                Key Project Details
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Stat 1: Duration */}
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
                  <Clock size={14} className="text-cyan-400" />
                  <span>Duration</span>
                </div>
                <div className="font-bold text-sm text-pink-100">
                  {durationDisplay}
                </div>
              </div>

              {/* Stat 2: Mentees */}
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
                  <Users size={14} className="text-emerald-400" />
                  <span>Team Size</span>
                </div>
                <div className="font-bold text-sm text-pink-100">
                  {project.number_of_mentees ? `${project.number_of_mentees} Mentees` : "TBD"}
                </div>
              </div>

              {/* Stat 3: Project Type */}
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
                  <Sparkles size={14} className="text-amber-400" />
                  <span>Category</span>
                </div>
                <div className="font-bold text-sm text-pink-100 truncate">
                  {project.project_type || "Standard"}
                </div>
              </div>

              {/* Stat 4: Domain */}
              <div className="rounded-2xl border border-pink-500/15 bg-black/30 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-zinc-400 font-medium">
                  <FolderGit2 size={14} className="text-fuchsia-400" />
                  <span>Domain</span>
                </div>
                <div className="font-bold text-sm text-pink-100 truncate">
                  {project.project_domain_1 || "General"}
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
        <div className="flex items-center gap-3 pb-4 border-b border-pink-500/15">
          <BookOpen size={22} className="text-pink-400" />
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
