"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Mail,
  MessageCircle,
  Search,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { API_URL } from "@/lib/constants";

type MentorProjectSummary = {
  id: number;
  project_title: string;
  project_domain_1?: string | null;
  project_domain_2?: string | null;
  number_of_mentees?: number | null;
  allocated_count?: number;
  whatsapp_link?: string;
};

type AllocatedProjectInfo = {
  id: number;
  project_title: string;
  project_domain_1?: string | null;
  project_domain_2?: string | null;
  difficulty?: string | null;
  project_type?: string | null;
  duration_weeks?: string | number | null;
  weekly_hours?: string | number | null;
  number_of_mentees?: number | null;
  allocated_count: number;
  whatsapp_link?: string;
  mentor_name?: string;
  co_mentor?: { name?: string; email?: string } | null;
};

type AllocatedMentee = {
  user_id: number;
  user_name: string;
  user_email: string;
  user_roll_no: string;
  contact_number?: string;
  sop: string;
  preference_rank: number | null;
  submitted_at: string | null;
  allocated_at: string;
};

const apiFetch = async (path: string) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.detail || data?.error || `Request failed (${response.status})`);
  }
  return data;
};

export default function FinalAllocatedMentees() {
  const [projects, setProjects] = useState<MentorProjectSummary[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [projectInfo, setProjectInfo] = useState<AllocatedProjectInfo | null>(null);
  const [mentees, setMentees] = useState<AllocatedMentee[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingMentees, setLoadingMentees] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoadingProjects(true);
        const res = await apiFetch("/api/mentor/projects");
        if (!active) return;
        const list: MentorProjectSummary[] = Array.isArray(res?.projects) ? res.projects : [];
        setProjects(list);
        if (list.length > 0) {
          setSelectedProjectId(list[0].id);
        }
      } catch (err: any) {
        if (!active) return;
        setError(err?.message || "Failed to load your projects.");
      } finally {
        if (active) setLoadingProjects(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedProjectId) return;
    let active = true;
    (async () => {
      try {
        setLoadingMentees(true);
        setError(null);
        const res = await apiFetch(`/api/mentor/project/${selectedProjectId}/allocations`);
        if (!active) return;
        const list: AllocatedMentee[] = Array.isArray(res?.mentees) ? res.mentees : [];
        setProjectInfo(res?.project || null);
        setMentees(list);
        setSelectedUserId(list.length > 0 ? list[0].user_id : null);
      } catch (err: any) {
        if (!active) return;
        setError(err?.message || "Failed to load allocated mentees for this project.");
        setMentees([]);
        setSelectedUserId(null);
      } finally {
        if (active) setLoadingMentees(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedProjectId]);

  const filteredMentees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mentees;
    return mentees.filter(
      (m) =>
        m.user_name.toLowerCase().includes(q) ||
        m.user_roll_no.toLowerCase().includes(q) ||
        m.user_email.toLowerCase().includes(q) ||
        m.sop.toLowerCase().includes(q)
    );
  }, [mentees, searchQuery]);

  const activeMentee = useMemo(
    () =>
      filteredMentees.find((m) => m.user_id === selectedUserId) ||
      filteredMentees[0] ||
      null,
    [filteredMentees, selectedUserId]
  );

  const handleCopy = async (text: string, key: string, successLabel: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success(successLabel);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  };

  const handleExportCsv = () => {
    if (!mentees.length) return;
    const escapeCell = (val: string | number | null | undefined) => {
      const s = String(val ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };
    const header = ["S.No", "Name", "Roll Number", "Email", "Contact Number", "Mentee Preference #", "SOP"];
    const rows = mentees.map((m, idx) => [
      idx + 1,
      m.user_name,
      m.user_roll_no,
      m.user_email,
      m.contact_number ?? "",
      m.preference_rank ?? "",
      m.sop,
    ]);
    const csv = [header, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `project_${selectedProjectId}_allocated_mentees.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loadingProjects) {
    return (
      <section className="min-h-[75vh] flex flex-col items-center justify-center px-4 py-24 text-center space-y-4">
        <div className="h-10 w-10 rounded-full border-4 border-pink-500 border-t-transparent animate-spin" />
        <p className="text-sm text-pink-200/80">Loading your assigned projects...</p>
      </section>
    );
  }

  if (projects.length === 0) {
    return (
      <section className="min-h-[75vh] flex items-center justify-center px-4 py-24">
        <div className="max-w-lg w-full rounded-3xl border border-pink-500/25 bg-[#120726]/90 p-8 text-center space-y-3 shadow-2xl">
          <Users className="h-10 w-10 text-pink-300 mx-auto" />
          <h2 className="text-2xl font-bold text-white">No Assigned Projects Found</h2>
          <p className="text-sm text-zinc-300">
            No active project was found under your mentor account. Please contact the Analytics Club Convenors if you believe this is an error.
          </p>
        </div>
      </section>
    );
  }

  const allEmails = mentees
    .map((m) => m.user_email)
    .filter(Boolean)
    .join(", ");

  return (
    <section className="min-h-screen bg-gradient-to-b from-[#090514] via-[#120724] to-[#070210] px-4 pb-20 pt-28 text-[#f1e8f8] md:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Top Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-pink-500/25 bg-gradient-to-br from-[#190b30]/90 via-[#110524]/90 to-[#0a0216]/95 p-6 sm:p-8 shadow-2xl space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Final Allocations
                </span>
                {projectInfo && (
                  <span className="rounded-full border border-pink-400/30 bg-pink-500/15 px-3 py-1 text-xs font-bold text-pink-200">
                    Project #{projectInfo.id}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                {projectInfo?.project_title ||
                  projects.find((p) => p.id === selectedProjectId)?.project_title ||
                  "Mentor Portal — Allocated Mentees"}
              </h1>
            </div>

            {projects.length > 1 && (
              <div className="w-full lg:w-96 shrink-0">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-pink-300 mb-1.5">
                  Select Project ({projects.length})
                </label>
                <select
                  value={selectedProjectId ?? ""}
                  onChange={(e) => setSelectedProjectId(Number(e.target.value))}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#0d041c] px-4 py-2.5 text-sm text-white focus:border-pink-400 focus:outline-none"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} — {p.project_title} ({p.allocated_count ?? 0} allocated)
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Stats & WhatsApp Group Bar */}
          {projectInfo && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-pink-500/15">
              <div className="rounded-2xl border border-pink-500/20 bg-black/30 px-4 py-3 flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink-500/15 text-pink-300">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold">
                    Allocated Mentees
                  </div>
                  <div className="text-base font-bold text-white">
                    {projectInfo.allocated_count}
                    {projectInfo.number_of_mentees
                      ? ` / ${projectInfo.number_of_mentees} Seats`
                      : ""}
                  </div>
                </div>
              </div>

              <div className="md:col-span-2 rounded-2xl border border-emerald-500/25 bg-emerald-950/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-semibold">
                      Project WhatsApp Group
                    </div>
                    {projectInfo.whatsapp_link ? (
                      <a
                        href={projectInfo.whatsapp_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs sm:text-sm font-mono text-emerald-200 hover:text-white underline truncate block"
                      >
                        {projectInfo.whatsapp_link}
                      </a>
                    ) : (
                      <span className="text-xs text-zinc-400">No WhatsApp link recorded</span>
                    )}
                  </div>
                </div>
                {projectInfo.whatsapp_link && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          projectInfo.whatsapp_link || "",
                          "wa",
                          "WhatsApp group link copied!"
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                    >
                      {copiedKey === "wa" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      Copy
                    </button>
                    <a
                      href={projectInfo.whatsapp_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:brightness-110 transition"
                    >
                      Open
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.div>

        {error && (
          <div className="rounded-2xl border border-red-500/30 bg-red-950/30 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {/* Search & Quick Export Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, roll no, email, or SOP keyword..."
              className="w-full rounded-xl border border-pink-500/25 bg-[#120726]/90 pl-10 pr-4 py-2.5 text-sm text-white placeholder-zinc-400 focus:border-pink-400 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!allEmails}
              onClick={() => handleCopy(allEmails, "emails", "All mentee emails copied!")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-500/30 bg-pink-500/10 px-4 py-2.5 text-xs font-semibold text-pink-200 hover:bg-pink-500/20 disabled:opacity-40 transition"
            >
              {copiedKey === "emails" ? <Check className="h-3.5 w-3.5" /> : <Mail className="h-3.5 w-3.5" />}
              Copy All Emails
            </button>
            <button
              type="button"
              disabled={mentees.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-purple-500/35 bg-purple-500/15 px-4 py-2.5 text-xs font-semibold text-purple-200 hover:bg-purple-500/25 disabled:opacity-40 transition"
            >
              <Download className="h-3.5 w-3.5" />
              Download CSV
            </button>
          </div>
        </div>

        {/* Allocated Mentees List + SOP Viewer */}
        {loadingMentees ? (
          <div className="rounded-3xl border border-pink-500/20 bg-[#120726]/70 p-16 text-center space-y-3">
            <div className="mx-auto h-9 w-9 rounded-full border-4 border-pink-500 border-t-transparent animate-spin" />
            <p className="text-sm text-pink-200/80">Loading allocated mentees...</p>
          </div>
        ) : filteredMentees.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-pink-500/25 bg-[#120726]/60 p-12 text-center space-y-2">
            <p className="text-base font-semibold text-pink-100">
              {mentees.length === 0
                ? "No mentees were allocated to this project."
                : "No allocated mentees match your search."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Allocated Mentees List */}
            <div className="lg:col-span-5 space-y-3 lg:max-h-[75vh] lg:overflow-y-auto lg:pr-1">
              {filteredMentees.map((mentee, idx) => {
                const isSelected = activeMentee?.user_id === mentee.user_id;
                return (
                  <div
                    key={mentee.user_id}
                    onClick={() => setSelectedUserId(mentee.user_id)}
                    className={`cursor-pointer rounded-2xl border p-4 transition-all ${
                      isSelected
                        ? "border-pink-400/70 bg-gradient-to-br from-pink-500/20 via-fuchsia-950/40 to-purple-950/50 shadow-[0_0_24px_rgba(236,72,153,0.2)]"
                        : "border-pink-500/20 bg-[#120726]/80 hover:border-pink-400/45 hover:bg-[#190b33]/90"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-pink-500/20 px-1.5 text-[11px] font-bold text-pink-300">
                            {idx + 1}
                          </span>
                          <h3 className="text-sm sm:text-base font-bold text-white truncate">
                            {mentee.user_name}
                          </h3>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-zinc-300 font-mono">
                          {mentee.user_roll_no && <span>{mentee.user_roll_no}</span>}
                          <span className="text-pink-300/90 break-all">{mentee.user_email}</span>
                          {mentee.contact_number && (
                            <span className="text-zinc-400">{mentee.contact_number}</span>
                          )}
                        </div>
                      </div>
                      {mentee.preference_rank && (
                        <span className="shrink-0 rounded-full border border-cyan-400/35 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
                          Pref #{mentee.preference_rank}
                        </span>
                      )}
                    </div>

                    <p className="mt-2.5 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {mentee.sop ? mentee.sop : "No SOP text recorded."}
                    </p>

                    {/* Mobile Inline SOP Expand */}
                    {isSelected && (
                      <div className="mt-3 pt-3 border-t border-pink-500/20 lg:hidden">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-pink-300 mb-1 flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5" /> Statement of Purpose
                        </div>
                        <p className="text-xs sm:text-sm text-zinc-100 whitespace-pre-line leading-relaxed">
                          {mentee.sop || "No Statement of Purpose available for this mentee."}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right Column (Desktop): Full Mentee Details & Complete SOP */}
            <div className="hidden lg:block lg:col-span-7 sticky top-28">
              {activeMentee && (
                <div className="rounded-3xl border border-pink-500/25 bg-gradient-to-br from-[#190b30]/90 via-[#110524]/90 to-[#0a0216]/95 p-7 shadow-2xl space-y-6">
                  <div className="flex items-start justify-between gap-4 pb-5 border-b border-pink-500/15">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {activeMentee.user_roll_no && (
                          <span className="rounded-full border border-purple-400/35 bg-purple-500/20 px-3 py-0.5 text-xs font-mono font-bold text-purple-200 uppercase">
                            {activeMentee.user_roll_no}
                          </span>
                        )}
                        {activeMentee.preference_rank && (
                          <span className="rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3 py-0.5 text-xs font-semibold text-cyan-200">
                            Mentee Preference #{activeMentee.preference_rank}
                          </span>
                        )}
                      </div>
                      <h2 className="text-2xl font-extrabold text-white">
                        {activeMentee.user_name}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <a
                          href={`mailto:${activeMentee.user_email}`}
                          className="inline-flex items-center gap-1.5 text-sm font-mono text-pink-300 hover:text-white underline"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          {activeMentee.user_email}
                        </a>
                        {activeMentee.contact_number && (
                          <span className="text-sm font-mono text-zinc-300">
                            {activeMentee.contact_number}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-pink-300 flex items-center gap-1.5">
                      <FileText className="h-4 w-4" />
                      Statement of Purpose (SOP)
                    </h3>
                    <div className="rounded-2xl border border-pink-500/15 bg-black/35 p-5 max-h-[50vh] overflow-y-auto">
                      <p className="text-sm sm:text-base text-zinc-100 leading-relaxed whitespace-pre-line">
                        {activeMentee.sop ||
                          "No Statement of Purpose text recorded for this mentee."}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
