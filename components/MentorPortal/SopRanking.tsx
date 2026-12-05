"use client";

import { useCallback, useEffect, useMemo, useState, type DragEvent } from "react";
import { API_URL } from "@/lib/constants";

type Project = {
  id: number;
  project_title: string;
  project_domain_1?: string | null;
  preference_count?: number;
};

type Applicant = {
  user_id: number;
  user_name: string;
  user_email?: string | null;
  user_roll_no?: string | null;
  preference_rank: number | null;
  sop: string;
};

type MentorRanking = { student_id: number; rank: number | null };

const apiFetch = async (path: string, init: RequestInit = {}) => {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.detail || data?.error || `Request failed (${response.status})`);
  }
  return data;
};

const getDraggedId = (event: DragEvent) => Number(event.dataTransfer.getData("text/plain"));

function ApplicantCard({
  applicant,
  selected,
  mentorRank,
  onSelect,
  onDragStart,
  onDrop,
  onRemove,
}: {
  applicant: Applicant;
  selected: boolean;
  mentorRank?: number;
  onSelect: () => void;
  onDragStart: (event: DragEvent) => void;
  onDrop?: (event: DragEvent) => void;
  onRemove?: () => void;
}) {
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={onDrop ? (event) => event.preventDefault() : undefined}
      onDrop={onDrop}
      className={`rounded-xl border p-3 transition ${selected ? "border-pink-300 bg-pink-500/15" : "border-white/10 bg-white/[0.04] hover:border-pink-400/40"} cursor-grab active:cursor-grabbing`}
    >
      <div className="flex items-start gap-2">
        {mentorRank !== undefined && (
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-pink-500/20 text-sm font-bold text-pink-200">{mentorRank}</span>
        )}
        <button type="button" onClick={onSelect} className="min-w-0 flex-1 text-left">
          <span className="block truncate font-semibold text-white">{applicant.user_name || "Unnamed applicant"}</span>
          <span className="mt-1 block text-xs text-slate-400">Roll: {applicant.user_roll_no || "—"}</span>
          <span className="mt-1 inline-flex rounded-full border border-purple-400/20 bg-purple-500/10 px-2 py-0.5 text-[11px] text-purple-200">
            Mentee preference: {applicant.preference_rank ? `#${applicant.preference_rank}` : "—"}
          </span>
        </button>
        {onRemove && <button type="button" onClick={onRemove} aria-label={`Remove ${applicant.user_name} from mentor ranking`} className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white">Remove</button>}
      </div>
    </div>
  );
}

export default function SopRanking() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<number | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [rankedIds, setRankedIds] = useState<number[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const rankedApplicants = useMemo(
    () => rankedIds.map((id) => applicants.find((applicant) => applicant.user_id === id)).filter((item): item is Applicant => Boolean(item)),
    [rankedIds, applicants],
  );
  const unrankedApplicants = useMemo(
    () => applicants.filter((applicant) => !rankedIds.includes(applicant.user_id)),
    [applicants, rankedIds],
  );
  const selectedApplicant = applicants.find((applicant) => applicant.user_id === selectedId) || null;
  const isDirty = rankedIds.length !== savedIds.length || rankedIds.some((id, index) => id !== savedIds[index]);

  useEffect(() => {
    let active = true;
    apiFetch("/api/mentor/projects")
      .then((data) => {
        if (!active) return;
        const rows: Project[] = data.projects || [];
        setProjects(rows);
        setProjectId(rows[0]?.id ?? null);
      })
      .catch((err) => active && setError(err.message || "Could not load projects."))
      .finally(() => active && setLoadingProjects(false));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    setLoadingApplicants(true);
    setError("");
    setStatus("");
    setSelectedId(null);
    Promise.all([
      apiFetch(`/api/mentor/project/${projectId}/sops`),
      apiFetch(`/api/mentor/project/${projectId}/my_rankings`),
    ])
      .then(([sopData, rankingData]) => {
        if (!active) return;
        const rows: Applicant[] = (sopData.sops || []).map((row: any) => ({
          user_id: Number(row.user_id),
          user_name: row.user_name || "Unnamed applicant",
          user_email: row.user_email,
          user_roll_no: row.user_roll_no,
          preference_rank: row.preference_rank ?? null,
          sop: row.sop || "",
        }));
        const rankRows: MentorRanking[] = rankingData.rankings || [];
        const ordered = rankRows
          .filter((row) => rows.some((applicant) => applicant.user_id === Number(row.student_id)))
          .sort((a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER))
          .map((row) => Number(row.student_id));
        setApplicants(rows);
        setRankedIds(ordered);
        setSavedIds(ordered);
        setStatus(`${rows.length} applicant${rows.length === 1 ? "" : "s"} loaded`);
      })
      .catch((err) => active && setError(err.message || "Could not load applicants."))
      .finally(() => active && setLoadingApplicants(false));
    return () => { active = false; };
  }, [projectId]);

  const startDrag = (event: DragEvent, id: number) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(id));
  };

  const addAtEnd = (event: React.DragEvent) => {
    event.preventDefault();
    const id = getDraggedId(event);
    if (id && applicants.some((applicant) => applicant.user_id === id)) {
      setRankedIds((current) => current.includes(id) ? current : [...current, id]);
      setSelectedId(id);
    }
  };

  const placeBefore = (event: DragEvent, targetId: number) => {
    event.preventDefault();
    const draggedId = getDraggedId(event);
    if (!draggedId || draggedId === targetId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const dropAfter = event.clientY >= bounds.top + bounds.height / 2;
    setRankedIds((current) => {
      const next = current.filter((id) => id !== draggedId);
      const targetIndex = next.indexOf(targetId);
      const insertIndex = targetIndex < 0 ? next.length : targetIndex + (dropAfter ? 1 : 0);
      next.splice(insertIndex, 0, draggedId);
      return next;
    });
    setSelectedId(draggedId);
  };

  const removeFromRanking = (id: number) => setRankedIds((current) => current.filter((item) => item !== id));

  const saveRanking = useCallback(async () => {
    if (!projectId || !isDirty) return;
    setSaving(true);
    setError("");
    setStatus("Saving ranking…");
    try {
      await apiFetch(`/api/mentor/project/${projectId}/rankings`, {
        method: "POST",
        body: JSON.stringify({ rankings: rankedIds.map((user_id, index) => ({ user_id, rank: index + 1 })) }),
      });
      setSavedIds(rankedIds);
      setStatus("Ranking saved");
    } catch (err: any) {
      setError(err.message || "Could not save the ranking.");
      setStatus("Changes not saved");
    } finally {
      setSaving(false);
    }
  }, [projectId, rankedIds, isDirty]);

  const currentProject = projects.find((project) => project.id === projectId);

  return (
    <section className="min-h-screen bg-gradient-to-b from-[#090514] via-[#140828] to-[#090514] px-4 py-24 text-white md:px-8">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-pink-300">Mentor workspace</p>
            <h1 className="text-3xl font-extrabold sm:text-4xl">SOP review &amp; ranking</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">Review each applicant’s SOP, then build your own project ranking.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="sr-only" htmlFor="ranking-project">Project</label>
            <select id="ranking-project" value={projectId ?? ""} onChange={(event) => setProjectId(Number(event.target.value) || null)} disabled={loadingProjects || projects.length === 0} className="min-w-64 rounded-xl border border-white/15 bg-[#180d2a] px-4 py-3 text-sm text-white outline-none focus:border-pink-400">
              {loadingProjects && <option value="">Loading projects…</option>}
              {!loadingProjects && projects.length === 0 && <option value="">No projects available</option>}
              {projects.map((project) => <option key={project.id} value={project.id}>{project.project_title}</option>)}
            </select>
            <button type="button" onClick={saveRanking} disabled={!isDirty || saving || loadingApplicants} className="rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-pink-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45">
              {saving ? "Saving…" : isDirty ? "Save ranking" : "Ranking saved"}
            </button>
          </div>
        </div>

        {currentProject && <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-slate-300"><span className="rounded-full border border-pink-400/25 bg-pink-500/10 px-3 py-1.5 text-pink-200">{currentProject.project_title}</span>{currentProject.project_domain_1 && <span className="rounded-full border border-white/10 px-3 py-1.5">{currentProject.project_domain_1}</span>}<span>{applicants.length} applicants</span></div>}
        {error && <div role="alert" className="mb-4 rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>}

        <div className="grid gap-4 xl:grid-cols-[minmax(230px,0.9fr)_minmax(320px,1.2fr)_minmax(260px,1fr)]">
          <section className="flex min-h-[640px] flex-col rounded-2xl border border-white/10 bg-[#10091c]/80 p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold">Applicants</h2><p className="text-xs text-slate-400">Drag a card into your ranking</p></div><span className="rounded-lg bg-white/5 px-2 py-1 text-xs text-slate-300">{unrankedApplicants.length}</span></div>
            <div className="flex-1 space-y-2 overflow-y-auto pr-1" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { const id = getDraggedId(event); if (rankedIds.includes(id)) removeFromRanking(id); }}>
              {loadingApplicants ? <p className="py-8 text-center text-sm text-slate-400">Loading applicants…</p> : unrankedApplicants.length === 0 ? <p className="rounded-xl border border-dashed border-white/10 p-5 text-center text-sm text-slate-500">All applicants are ranked.</p> : unrankedApplicants.map((applicant) => <ApplicantCard key={applicant.user_id} applicant={applicant} selected={selectedId === applicant.user_id} onSelect={() => setSelectedId(applicant.user_id)} onDragStart={(event) => startDrag(event, applicant.user_id)} />)}
            </div>
            <p className="mt-3 border-t border-white/10 pt-3 text-[11px] text-slate-500">Mentee preference is the applicant’s choice order for projects.</p>
          </section>

          <section className="flex min-h-[640px] flex-col rounded-2xl border border-pink-400/20 bg-[#10091c]/80 p-4 shadow-xl">
            <div className="mb-3"><h2 className="font-bold">SOP reader</h2><p className="text-xs text-slate-400">Select an applicant in either list</p></div>
            {selectedApplicant ? <div className="mb-3 rounded-xl border border-white/10 bg-white/[0.04] p-3"><h3 className="font-semibold">{selectedApplicant.user_name}</h3><p className="mt-1 text-xs text-slate-400">Roll: {selectedApplicant.user_roll_no || "—"} · Mentee preference: {selectedApplicant.preference_rank ? `#${selectedApplicant.preference_rank}` : "—"}</p></div> : <div className="mb-3 rounded-xl border border-dashed border-white/10 p-3 text-sm text-slate-500">Choose an applicant to read their SOP.</div>}
            <article className="flex-1 overflow-y-auto rounded-xl border border-white/10 bg-[#090610]/70 p-4 text-sm leading-7 text-slate-200 whitespace-pre-wrap">
              {selectedApplicant ? selectedApplicant.sop || "No SOP text was submitted for this project." : <span className="text-slate-600">The selected statement of purpose will appear here.</span>}
            </article>
          </section>

          <section className="flex min-h-[640px] flex-col rounded-2xl border border-purple-400/20 bg-[#10091c]/80 p-4 shadow-xl" onDragOver={(event) => event.preventDefault()} onDrop={addAtEnd}>
            <div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold">Your ranking</h2><p className="text-xs text-slate-400">Drag to reorder · drop applicants here to add</p></div><span className="rounded-lg bg-purple-500/10 px-2 py-1 text-xs text-purple-200">{rankedApplicants.length}</span></div>
            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {loadingApplicants ? <p className="py-8 text-center text-sm text-slate-400">Loading ranking…</p> : rankedApplicants.length === 0 ? <div className="rounded-xl border border-dashed border-purple-300/20 p-6 text-center text-sm text-slate-400">Drop an applicant here to start your ranking.</div> : rankedApplicants.map((applicant, index) => <ApplicantCard key={applicant.user_id} applicant={applicant} selected={selectedId === applicant.user_id} mentorRank={index + 1} onSelect={() => setSelectedId(applicant.user_id)} onDragStart={(event) => startDrag(event, applicant.user_id)} onDrop={(event) => placeBefore(event, applicant.user_id)} onRemove={() => removeFromRanking(applicant.user_id)} />)}
            </div>
            <div aria-live="polite" className={`mt-3 border-t border-white/10 pt-3 text-xs ${isDirty ? "text-amber-200" : "text-emerald-300"}`}>{isDirty ? "Unsaved ranking changes" : status}</div>
          </section>
        </div>
      </div>
    </section>
  );
}
