"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Sparkles,
  AlertCircle,
  ArrowRight,
  LogIn,
} from "lucide-react";
import { API_URL, FINAL_ALLOC, clientID, redirectURI } from "@/lib/constants";
import { authEvents } from "@/app/utils/authEvent";
import { ProjectItem } from "@/types/projectitem";
import ProjectDetailsCard from "@/components/ProjectDetails/ProjectDetailsCard";

type AllocationResponse = {
  ok: boolean;
  final_alloc?: boolean;
  allocated: boolean;
  has_submitted: boolean;
  project: ProjectItem | null;
};

const authUrl = `https://gymkhana.iitb.ac.in/profiles/oauth/authorize/?client_id=${clientID}&response_type=code&scope=basic%20profile%20ldap%20program&redirect_uri=${encodeURIComponent(
  redirectURI
)}&state=some_state`;

const Allocation = () => {
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AllocationResponse | null>(null);

  const loadAllocation = useCallback(async () => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("access_token") : null;

    if (!token) {
      setIsLoggedIn(false);
      setData(null);
      setLoading(false);
      return;
    }

    setIsLoggedIn(true);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_URL}/api/allocation`, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "true",
        },
      });
      if (res.status === 401 || res.status === 403) {
        setIsLoggedIn(false);
        setData(null);
        setLoading(false);
        return;
      }
      if (!res.ok) {
        throw new Error(`Failed to load allocation (HTTP ${res.status})`);
      }
      const json: AllocationResponse = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err?.message || "Unable to fetch your allocation details right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllocation();
    const unsubscribe = authEvents.subscribe(() => {
      loadAllocation();
    });
    return unsubscribe;
  }, [loadAllocation]);

  const isFeatureEnabled = data?.final_alloc ?? Boolean(FINAL_ALLOC);

  if (loading) {
    return (
      <section className="min-h-screen bg-[#080214] pt-28 pb-20 px-4 sm:px-8 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="mx-auto h-10 w-10 rounded-full border-2 border-pink-500 border-t-transparent animate-spin" />
          <p className="text-sm text-pink-200/80 font-medium">
            Loading your WiDS 6.0 allocation...
          </p>
        </div>
      </section>
    );
  }

  if (!isLoggedIn) {
    return (
      <section className="min-h-screen bg-[#080214] pt-28 pb-20 px-4 sm:px-8 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-xl rounded-3xl border border-pink-500/25 bg-gradient-to-br from-[#190b30]/90 via-[#110524]/90 to-[#090216]/95 p-8 sm:p-10 text-center shadow-2xl space-y-6"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-500/15 border border-pink-400/30 text-pink-300">
            <LogIn className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-pink-200 via-fuchsia-200 to-purple-200">
              Final Project Allocation
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              Sign in with your IIT Bombay SSO account to view your WiDS 6.0 project allocation and WhatsApp group link.
            </p>
          </div>
          <a
            href={authUrl}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-8 py-3.5 text-sm sm:text-base font-semibold text-white shadow-[0_0_25px_rgba(236,72,153,0.45)] hover:scale-105 active:scale-95 transition-all duration-300"
          >
            Login with IITB SSO
            <ArrowRight className="h-4 w-4" />
          </a>
        </motion.div>
      </section>
    );
  }

  if (!isFeatureEnabled) {
    return (
      <section className="min-h-screen bg-[#080214] pt-28 pb-20 px-4 sm:px-8 flex items-center justify-center">
        <div className="w-full max-w-xl rounded-3xl border border-pink-500/25 bg-[#120626]/90 p-8 sm:p-10 text-center shadow-2xl space-y-4">
          <h1 className="text-2xl font-bold text-pink-100">
            Final Allocations Not Published Yet
          </h1>
          <p className="text-sm sm:text-base text-zinc-300">
            Final project allocations will appear here once released by the WiDS team.
          </p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="min-h-screen bg-[#080214] pt-28 pb-20 px-4 sm:px-8 flex items-center justify-center">
        <div className="w-full max-w-xl rounded-3xl border border-red-500/30 bg-[#1a0822]/90 p-8 text-center shadow-2xl space-y-4">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto" />
          <h2 className="text-xl font-bold text-red-200">Could Not Load Allocation</h2>
          <p className="text-sm text-zinc-300">{error}</p>
          <button
            type="button"
            onClick={loadAllocation}
            className="rounded-full bg-pink-600 hover:bg-pink-500 px-6 py-2.5 text-sm font-semibold text-white transition"
          >
            Retry
          </button>
        </div>
      </section>
    );
  }

  if (data?.allocated && data.project) {
    const whatsappLink = (data.project.whatsapp_link || "").trim();

    const whatsappActionCard = (
      <div className="rounded-3xl border border-emerald-400/35 bg-gradient-to-br from-[#092920]/90 via-[#0d202b]/90 to-[#0c0720]/95 p-6 shadow-2xl space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
            <MessageCircle className="h-5 w-5" />
          </span>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Mandatory Next Step
            </div>
            <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
              Join Project WhatsApp Group
            </h3>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
          Please join the official WhatsApp group for your allocated project right away to connect with your mentor(s) and receive kickoff instructions.
        </p>

        {whatsappLink ? (
          <div className="space-y-2.5">
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-bold rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-slate-950 shadow-[0_0_28px_rgba(16,185,129,0.45)] hover:brightness-110 hover:scale-[1.01] active:scale-[0.99] transition-all duration-300"
            >
              <MessageCircle className="h-4 w-4" />
              Join WhatsApp Group
              <ExternalLink className="h-4 w-4" />
            </a>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-center text-[11px] font-mono text-emerald-300/90 hover:text-emerald-200 underline break-all"
            >
              {whatsappLink}
            </a>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-400/30 bg-amber-950/30 p-3.5 text-xs text-amber-200">
            The WhatsApp group invite link is being updated. Please check back shortly or reach out to your mentor via email below.
          </div>
        )}
      </div>
    );

    return (
      <section className="min-h-screen bg-[#080214] pt-28 pb-20 px-4 sm:px-8 flex flex-col items-center">
        <div className="w-full max-w-7xl space-y-6">
          {/* Status Banner */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-emerald-400/30 bg-gradient-to-r from-emerald-950/50 via-[#150a2c]/90 to-pink-950/40 p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 border border-emerald-400/35 text-emerald-300">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  WiDS 6.0 Allocation Confirmed
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-white">
                  Congratulations! You have been allocated Project #{data.project.id}.
                </h2>
              </div>
            </div>
          </motion.div>

          {/* Full Project Details Card with WhatsApp Group Invite */}
          <ProjectDetailsCard project={data.project} actionSlot={whatsappActionCard} />
        </div>
      </section>
    );
  }

  // User submitted SOPs & preferences, but was not allocated any project
  if (data?.has_submitted) {
    return (
      <section className="min-h-screen bg-[#080214] pt-28 pb-20 px-4 sm:px-8 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-2xl rounded-3xl border border-pink-500/30 bg-gradient-to-br from-[#1b0c34]/95 via-[#120626]/95 to-[#090216]/95 p-8 sm:p-10 text-center shadow-2xl space-y-6"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-300">
            <AlertCircle className="h-7 w-7" />
          </div>
          <div className="space-y-3">
            <span className="inline-block rounded-full border border-pink-400/30 bg-pink-500/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-pink-300">
              WiDS 6.0 Allocation Status
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              No Project Allocated
            </h1>
            <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
              We received your SOP submission, however you have not been allocated a project in this round. Please contact the{" "}
              <span className="font-semibold text-pink-300">
                Analytics Club Convenors
              </span>{" "}
              for further assistance regarding your allocation.
            </p>
          </div>
          <div>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-8 py-3.5 text-sm sm:text-base font-semibold text-white shadow-[0_0_25px_rgba(236,72,153,0.45)] hover:scale-105 active:scale-95 transition-all duration-300"
            >
              Contact Analytics Club Convenors
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </section>
    );
  }

  // Fallback for logged-in users with no SOP submission found
  return (
    <section className="min-h-screen bg-[#080214] pt-28 pb-20 px-4 sm:px-8 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl rounded-3xl border border-pink-500/25 bg-gradient-to-br from-[#190b30]/90 via-[#110524]/90 to-[#090216]/95 p-8 sm:p-10 text-center shadow-2xl space-y-6"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-500/15 border border-pink-400/30 text-pink-300">
          <AlertCircle className="h-7 w-7" />
        </div>
        <div className="space-y-3">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            No Allocation Found
          </h1>
          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            No project allocation or submitted SOP application was found for your account. If you believe this is a mistake or had submitted SOPs, please reach out to the Analytics Club Convenors.
          </p>
        </div>
        <div>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-8 py-3.5 text-sm sm:text-base font-semibold text-white shadow-[0_0_25px_rgba(236,72,153,0.45)] hover:scale-105 active:scale-95 transition-all duration-300"
          >
            Go to Contact Us
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </motion.div>
    </section>
  );
};

export default Allocation;
