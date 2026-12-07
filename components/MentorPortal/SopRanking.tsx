"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type TouchEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { API_URL } from "@/lib/constants";
import { SOP_RANKING_CLOSED_MESSAGE, useSopRankingWindow } from "@/lib/registrationWindow";
import { RegistrationCountdownBanner } from "@/components/Wishlist/RegistrationStatusNotice";

type Project = {
  id: number;
  project_title: string;
  project_domain_1?: string | null;
  preference_count?: number;
  number_of_mentees?: number | null;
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
type RankingSource = {
  mentor_id: number;
  mentor_name: string;
  role: string;
  submitted: boolean;
  rankings: MentorRanking[];
};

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
    const error = new Error(data?.detail || data?.error || `Request failed (${response.status})`) as Error & { code?: string };
    error.code = data?.error;
    throw error;
  }
  return data;
};

const getDraggedId = (event: DragEvent) => Number(event.dataTransfer.getData("text/plain"));

const validateWhatsappLink = (raw: string): { normalized: string; error: string } => {
  const trimmed = (raw || "").trim();
  if (!trimmed) {
    return { normalized: "", error: "WhatsApp group link is required before submitting." };
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    const validHost =
      host === "chat.whatsapp.com" ||
      host === "wa.me" ||
      host === "www.whatsapp.com" ||
      host === "api.whatsapp.com" ||
      host.endsWith(".whatsapp.com");
    if (!validHost || !parsed.pathname.replace(/\//g, "")) {
      return {
        normalized: "",
        error: "Please enter a valid WhatsApp group invite link (e.g. https://chat.whatsapp.com/...).",
      };
    }
    return { normalized: candidate, error: "" };
  } catch {
    return {
      normalized: "",
      error: "Please enter a valid WhatsApp group invite link (e.g. https://chat.whatsapp.com/...).",
    };
  }
};

type DropTarget =
  | { kind: "ranked-card"; targetId: number; dropAfter: boolean }
  | { kind: "ranked-zone" }
  | { kind: "unranked-zone" }
  | null;

function ApplicantCard({
  applicant,
  selected,
  mentorRank,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onTouchStart,
  onRemove,
  disabled = false,
  isDragging = false,
  isDragOverTarget = false,
  dropIndicator = null,
}: {
  applicant: Applicant;
  selected: boolean;
  mentorRank?: number;
  onSelect: () => void;
  onDragStart: (event: DragEvent) => void;
  onDragOver?: (event: DragEvent<HTMLDivElement>) => void;
  onDrop?: (event: DragEvent) => void;
  onDragEnd?: () => void;
  onTouchStart?: (event: TouchEvent<HTMLDivElement>) => void;
  onRemove?: () => void;
  disabled?: boolean;
  isDragging?: boolean;
  isDragOverTarget?: boolean;
  dropIndicator?: "before" | "after" | null;
}) {
  return (
    <motion.div
      layout
      animate={
        isDragging
          ? { scale: 1.05, y: -12, rotate: -2, zIndex: 40 }
          : isDragOverTarget
          ? { scale: 0.97, y: 0, rotate: 0, zIndex: 10 }
          : { scale: 1, y: 0, rotate: 0, zIndex: 1 }
      }
      whileHover={!isDragging && !disabled ? { y: -4 } : {}}
      transition={{
        type: "spring",
        damping: 24,
        stiffness: 300,
      }}
      className="relative"
    >
      <div
        draggable={!disabled}
        onDragStart={disabled ? undefined : onDragStart}
        onDragOver={!disabled && (onDragOver || onDrop) ? (event) => { event.preventDefault(); onDragOver?.(event); } : undefined}
        onDrop={!disabled ? onDrop : undefined}
        onDragEnd={disabled ? undefined : onDragEnd}
        onTouchStart={!disabled ? onTouchStart : undefined}
        onContextMenu={(event) => {
          if (isDragging) event.preventDefault();
        }}
        style={{ touchAction: isDragging ? "none" : "auto" }}
        data-ranking-card={mentorRank !== undefined ? applicant.user_id : undefined}
        className={`relative rounded-xl border p-3 transition-all duration-200 select-none ${
          isDragging
            ? "opacity-95 shadow-[0_24px_45px_rgba(236,72,153,0.5),0_8px_20px_rgba(0,0,0,0.75)] ring-2 ring-pink-400 cursor-grabbing bg-[#25103f] border-pink-300"
            : isDragOverTarget
            ? "border-pink-400 ring-2 ring-pink-400/80 shadow-[0_0_25px_rgba(236,72,153,0.4)] bg-[#1e0c33]"
            : selected
            ? "border-pink-300 bg-pink-500/15"
            : "border-white/10 bg-white/[0.04] hover:border-pink-400/40"
        } ${disabled ? "cursor-default opacity-80" : isDragging ? "cursor-grabbing" : "cursor-grab active:cursor-grabbing"} ${
          dropIndicator === "before" ? "border-t-2 border-t-pink-400" : ""
        } ${dropIndicator === "after" ? "border-b-2 border-b-pink-400" : ""}`}
      >
        {isDragging && (
          <div className="pointer-events-none absolute -top-2 right-2 z-30 rounded-full bg-pink-500/90 px-2 py-0.5 text-[10px] font-bold text-white shadow-md animate-pulse">
            Moving {mentorRank !== undefined ? `#${mentorRank}` : "Card"}
          </div>
        )}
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
          {onRemove && <button type="button" data-no-drag="true" onClick={onRemove} aria-label={`Remove ${applicant.user_name} from mentor ranking`} className="rounded-lg px-2 py-1 text-xs text-slate-400 hover:bg-white/10 hover:text-white">Remove</button>}
        </div>
      </div>
    </motion.div>
  );
}

export default function SopRanking() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<number | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [rankedIds, setRankedIds] = useState<number[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);
  const [rankingSources, setRankingSources] = useState<RankingSource[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingApplicants, setLoadingApplicants] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [submittedByName, setSubmittedByName] = useState<string | null>(null);
  const [submittedByMe, setSubmittedByMe] = useState(false);
  const [reloadProject, setReloadProject] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [retryAutosave, setRetryAutosave] = useState(0);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [savedWhatsappLink, setSavedWhatsappLink] = useState("");
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [whatsappError, setWhatsappError] = useState("");
  const [projectNumMentees, setProjectNumMentees] = useState<number | null>(null);
  const [desktopDragId, setDesktopDragId] = useState<number | null>(null);
  const [desktopDropTarget, setDesktopDropTarget] = useState<DropTarget>(null);
  const [touchDragId, setTouchDragId] = useState<number | null>(null);
  const [touchDropTarget, setTouchDropTarget] = useState<DropTarget>(null);
  const activeDragId = desktopDragId ?? touchDragId;
  const activeDropTarget = desktopDropTarget ?? touchDropTarget;
  const lastAutosaveKey = useRef("");
  const whatsappInputRef = useRef<HTMLInputElement | null>(null);
  const touchCleanupRef = useRef<(() => void) | null>(null);
  const suppressClickIdRef = useRef<number | null>(null);
  const unrankedSectionRef = useRef<HTMLElement | null>(null);
  const rankedSectionRef = useRef<HTMLElement | null>(null);
  const returnScrollTimerRef = useRef<number | null>(null);

  const rankedApplicants = useMemo(
    () => rankedIds.map((id) => applicants.find((applicant) => applicant.user_id === id)).filter((item): item is Applicant => Boolean(item)),
    [rankedIds, applicants],
  );
  const unrankedApplicants = useMemo(
    () => applicants.filter((applicant) => !rankedIds.includes(applicant.user_id)),
    [applicants, rankedIds],
  );
  const sopWindow = useSopRankingWindow();
  const isLocked = submitted || sopWindow.isClosed;
  const selectedApplicant = applicants.find((applicant) => applicant.user_id === selectedId) || null;
  const isDirty = rankedIds.length !== savedIds.length || rankedIds.some((id, index) => id !== savedIds[index]);
  const currentProject = projects.find((project) => project.id === projectId);
  const resolvedNumMentees = projectNumMentees ?? currentProject?.number_of_mentees ?? null;
  const desiredMentees = resolvedNumMentees && resolvedNumMentees > 0 ? resolvedNumMentees : null;
  const targetRankings = desiredMentees !== null ? 2 * desiredMentees : null;
  const requiredRankings = targetRankings !== null ? Math.min(targetRankings, applicants.length) : null;
  const remainingRankings =
    requiredRankings !== null ? Math.max(0, requiredRankings - rankedIds.length) : null;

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
    setRankingSources([]);
    setSelectedSourceId(null);
    setSubmitted(false);
    setSubmittedAt(null);
    setSubmittedByName(null);
    setSubmittedByMe(false);
    setWhatsappLink("");
    setSavedWhatsappLink("");
    setWhatsappError("");
    setProjectNumMentees(null);
    Promise.all([
      apiFetch(`/api/mentor/project/${projectId}/sops`),
      apiFetch(`/api/mentor/project/${projectId}/my_rankings`),
      apiFetch(`/api/mentor/project/${projectId}/ranking_sources`),
    ])
      .then(([sopData, rankingData, sourcesData]) => {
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
        setSubmitted(Boolean(rankingData.submitted));
        setSubmittedAt(rankingData.submitted_at || null);
        setSubmittedByName(rankingData.submitted_by_name || null);
        setSubmittedByMe(Boolean(rankingData.submitted_by_me));
        const loadedWhatsapp = rankingData.whatsapp_link || "";
        setWhatsappLink(loadedWhatsapp);
        setSavedWhatsappLink(loadedWhatsapp);
        const rawMentees = sopData?.project?.number_of_mentees ?? rankingData?.number_of_mentees ?? null;
        setProjectNumMentees(typeof rawMentees === "number" && rawMentees > 0 ? rawMentees : null);
        const sources: RankingSource[] = sourcesData.ranking_sources || [];
        setRankingSources(sources);
        setSelectedSourceId(sources[0]?.mentor_id ?? null);
        setStatus(`${rows.length} applicant${rows.length === 1 ? "" : "s"} loaded`);
      })
      .catch((err) => active && setError(err.message || "Could not load applicants."))
      .finally(() => active && setLoadingApplicants(false));
    return () => { active = false; };
  }, [projectId, reloadProject]);

  useEffect(() => {
    if (!projectId || submitted) return;
    const timer = window.setInterval(() => {
      apiFetch(`/api/mentor/project/${projectId}/my_rankings`)
        .then((data) => {
          if (data.submitted) setReloadProject((value) => value + 1);
        })
        .catch(() => {});
    }, 10000);
    return () => window.clearInterval(timer);
  }, [projectId, submitted]);

  const clearDesktopDrag = useCallback(() => {
    setDesktopDragId(null);
    setDesktopDropTarget(null);
  }, []);

  const startDrag = (event: DragEvent, id: number) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(id));
    setDesktopDragId(id);
    setDesktopDropTarget(null);
  };

  const removeFromRanking = useCallback((id: number) => {
    setRankedIds((current) => current.filter((item) => item !== id));
    setError("");
  }, []);

  const insertApplicantAt = useCallback(
    (draggedId: number, targetId: number | null, dropAfter: boolean) => {
      if (!draggedId || !applicants.some((applicant) => applicant.user_id === draggedId)) return;
      const alreadyRanked = rankedIds.includes(draggedId);
      if (!alreadyRanked && requiredRankings !== null && rankedIds.length >= requiredRankings) {
        setError(
          `You can only rank ${requiredRankings} applicant${requiredRankings === 1 ? "" : "s"} (${desiredMentees} mentees × 2). Remove an applicant from Your ranking first to swap.`,
        );
        return;
      }
      setError("");
      if (targetId === null) {
        setRankedIds((current) => {
          if (current.includes(draggedId)) return current;
          if (requiredRankings !== null && current.length >= requiredRankings) return current;
          return [...current, draggedId];
        });
      } else {
        if (draggedId === targetId) return;
        setRankedIds((current) => {
          if (!current.includes(draggedId) && requiredRankings !== null && current.length >= requiredRankings) {
            return current;
          }
          const next = current.filter((id) => id !== draggedId);
          const targetIndex = next.indexOf(targetId);
          const insertIndex = targetIndex < 0 ? next.length : targetIndex + (dropAfter ? 1 : 0);
          next.splice(insertIndex, 0, draggedId);
          return next;
        });
      }
      setSelectedId(draggedId);
    },
    [applicants, desiredMentees, rankedIds, requiredRankings],
  );

  const addAtEnd = (event: DragEvent) => {
    event.preventDefault();
    const id = getDraggedId(event);
    clearDesktopDrag();
    insertApplicantAt(id, null, true);
  };

  const placeBefore = (event: DragEvent, targetId: number) => {
    event.preventDefault();
    event.stopPropagation();
    const draggedId = getDraggedId(event);
    clearDesktopDrag();
    if (!draggedId || draggedId === targetId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const dropAfter = event.clientY >= bounds.top + bounds.height / 2;
    insertApplicantAt(draggedId, targetId, dropAfter);
  };

  const handleRankedCardDragOver = (event: DragEvent<HTMLDivElement>, targetId: number) => {
    event.preventDefault();
    event.stopPropagation();
    if (desktopDragId === targetId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const dropAfter = event.clientY >= bounds.top + bounds.height / 2;
    setDesktopDropTarget((prev) =>
      prev?.kind === "ranked-card" && prev.targetId === targetId && prev.dropAfter === dropAfter
        ? prev
        : { kind: "ranked-card", targetId, dropAfter },
    );
  };

  useEffect(() => {
    return () => {
      touchCleanupRef.current?.();
      if (returnScrollTimerRef.current !== null) {
        window.clearTimeout(returnScrollTimerRef.current);
      }
    };
  }, []);

  const handleCardSelect = useCallback((id: number) => {
    if (suppressClickIdRef.current === id) {
      suppressClickIdRef.current = null;
      return;
    }
    setSelectedId(id);
  }, []);

  const startTouchHold = useCallback(
    (event: TouchEvent<HTMLDivElement>, id: number) => {
      if (isLocked || loadingApplicants) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("[data-no-drag]")) return;
      if (event.touches.length !== 1) return;

      touchCleanupRef.current?.();

      const startedInUnranked = !event.currentTarget.getAttribute("data-ranking-card");
      const touch = event.touches[0];
      const startX = touch.clientX;
      const startY = touch.clientY;
      let isDragging = false;
      let jumpedToRanking = false;
      let savedScrollY: number | null = null;
      let jumpScrollDeadline = 0;
      let jumpTargetY = 0;
      let pointer = { x: startX, y: startY };
      let currentTarget: DropTarget = null;
      let rafId: number | null = null;
      let scrollToRankingTimer: number | null = null;

      if (returnScrollTimerRef.current !== null) {
        window.clearTimeout(returnScrollTimerRef.current);
        returnScrollTimerRef.current = null;
      }

      const isMobileStacked = () => {
        const unrankedEl = unrankedSectionRef.current;
        const rankedEl = rankedSectionRef.current;
        if (!unrankedEl || !rankedEl) return false;
        const unrankedRect = unrankedEl.getBoundingClientRect();
        const rankedRect = rankedEl.getBoundingClientRect();
        return rankedRect.top > unrankedRect.bottom - 20;
      };

      const evaluateDropTarget = (x: number, y: number): DropTarget => {
        const safeX = Math.max(4, Math.min(window.innerWidth - 4, x));
        const safeY = Math.max(4, Math.min(window.innerHeight - 4, y));
        const elem = document.elementFromPoint(safeX, safeY);
        if (!elem) return null;

        const cardElem = elem.closest("[data-ranking-card]") as HTMLElement | null;
        if (cardElem) {
          const targetId = Number(cardElem.getAttribute("data-ranking-card"));
          if (targetId && targetId !== id) {
            const rect = cardElem.getBoundingClientRect();
            return {
              kind: "ranked-card",
              targetId,
              dropAfter: safeY >= rect.top + rect.height / 2,
            };
          }
          return { kind: "ranked-zone" };
        }
        if (elem.closest('[data-ranking-zone="ranked"]')) {
          return { kind: "ranked-zone" };
        }
        if (elem.closest('[data-ranking-zone="unranked"]')) {
          return { kind: "unranked-zone" };
        }
        return null;
      };

      const stepAutoScroll = () => {
        if (!isDragging) return;
        const now = performance.now();
        const isProgrammaticJumping =
          jumpedToRanking && now < jumpScrollDeadline && Math.abs(window.scrollY - jumpTargetY) > 4;

        if (isProgrammaticJumping) {
          currentTarget = evaluateDropTarget(pointer.x, pointer.y);
          setTouchDropTarget(currentTarget);
          rafId = requestAnimationFrame(stepAutoScroll);
          return;
        }

        const vh = window.innerHeight;
        const edgeZone = 110;
        let deltaY = 0;
        if (pointer.y < edgeZone) {
          deltaY = -Math.min(24, Math.max(4, Math.round((edgeZone - pointer.y) / 5)));
        } else if (pointer.y > vh - edgeZone) {
          deltaY = Math.min(24, Math.max(4, Math.round((pointer.y - (vh - edgeZone)) / 5)));
        }
        if (deltaY !== 0) {
          window.scrollBy(0, deltaY);
          currentTarget = evaluateDropTarget(pointer.x, pointer.y);
          setTouchDropTarget(currentTarget);
        }
        rafId = requestAnimationFrame(stepAutoScroll);
      };

      const holdTimer = window.setTimeout(() => {
        isDragging = true;
        suppressClickIdRef.current = id;
        setTouchDragId(id);
        currentTarget = evaluateDropTarget(pointer.x, pointer.y);
        setTouchDropTarget(currentTarget);
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate(40);
        }
        rafId = requestAnimationFrame(stepAutoScroll);

        if (startedInUnranked && isMobileStacked()) {
          scrollToRankingTimer = window.setTimeout(() => {
            if (!isDragging || !rankedSectionRef.current) return;
            const rankedRect = rankedSectionRef.current.getBoundingClientRect();
            savedScrollY = window.scrollY;
            const desiredTop = Math.max(84, Math.min(pointer.y - 110, window.innerHeight * 0.35));
            const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
            jumpTargetY = Math.min(maxScroll, Math.max(0, window.scrollY + rankedRect.top - desiredTop));
            jumpedToRanking = true;
            jumpScrollDeadline = performance.now() + 900;
            window.scrollTo({ top: jumpTargetY, behavior: "smooth" });
          }, 220);
        }
      }, 260);

      const cleanup = () => {
        window.clearTimeout(holdTimer);
        if (scrollToRankingTimer !== null) {
          window.clearTimeout(scrollToRankingTimer);
        }
        if (rafId !== null) cancelAnimationFrame(rafId);
        window.removeEventListener("touchmove", onWindowTouchMove);
        window.removeEventListener("touchend", onWindowTouchEnd);
        window.removeEventListener("touchcancel", onWindowTouchCancel);
        setTouchDragId(null);
        setTouchDropTarget(null);
        touchCleanupRef.current = null;
      };

      const onWindowTouchMove = (moveEvent: globalThis.TouchEvent) => {
        if (moveEvent.touches.length !== 1) return;
        const t = moveEvent.touches[0];
        pointer = { x: t.clientX, y: t.clientY };

        if (!isDragging) {
          if (Math.hypot(t.clientX - startX, t.clientY - startY) > 8) {
            cleanup();
          }
          return;
        }

        if (moveEvent.cancelable) {
          moveEvent.preventDefault();
        }
        currentTarget = evaluateDropTarget(t.clientX, t.clientY);
        setTouchDropTarget(currentTarget);
      };

      const onWindowTouchEnd = () => {
        const dropTarget = currentTarget;
        const wasDragging = isDragging;
        const didJumpToRanking = jumpedToRanking;
        const returnY = savedScrollY;
        cleanup();
        if (!wasDragging) return;

        window.setTimeout(() => {
          if (suppressClickIdRef.current === id) {
            suppressClickIdRef.current = null;
          }
        }, 300);

        const droppedIntoRanking =
          dropTarget?.kind === "ranked-card" || dropTarget?.kind === "ranked-zone";

        if (dropTarget?.kind === "ranked-card") {
          insertApplicantAt(id, dropTarget.targetId, dropTarget.dropAfter);
        } else if (dropTarget?.kind === "ranked-zone") {
          insertApplicantAt(id, null, true);
        } else if (dropTarget?.kind === "unranked-zone") {
          removeFromRanking(id);
        }

        if (didJumpToRanking && (droppedIntoRanking || returnY !== null)) {
          returnScrollTimerRef.current = window.setTimeout(() => {
            returnScrollTimerRef.current = null;
            const fallbackTop = unrankedSectionRef.current
              ? Math.max(0, window.scrollY + unrankedSectionRef.current.getBoundingClientRect().top - 84)
              : 0;
            window.scrollTo({
              top: returnY !== null ? returnY : fallbackTop,
              behavior: "smooth",
            });
          }, 180);
        }
      };

      const onWindowTouchCancel = () => {
        suppressClickIdRef.current = null;
        cleanup();
      };

      touchCleanupRef.current = cleanup;
      window.addEventListener("touchmove", onWindowTouchMove, { passive: false });
      window.addEventListener("touchend", onWindowTouchEnd);
      window.addEventListener("touchcancel", onWindowTouchCancel);
    },
    [insertApplicantAt, isLocked, loadingApplicants, removeFromRanking],
  );

  useEffect(() => {
    if (!projectId || loadingApplicants || isLocked || !isDirty || saving) return;
    const snapshot = [...rankedIds];
    const key = `${projectId}:${snapshot.join(",")}`;
    if (lastAutosaveKey.current === key) return;

    lastAutosaveKey.current = key;
    setSaving(true);
    setError("");
    setStatus("Saving changes automatically…");
    apiFetch(`/api/mentor/project/${projectId}/rankings`, {
      method: "POST",
      body: JSON.stringify({ rankings: snapshot.map((user_id, index) => ({ user_id, rank: index + 1 })) }),
      keepalive: true,
    })
      .then(() => {
        setSavedIds(snapshot);
        setStatus("All changes saved");
      })
      .catch((err: any) => {
        setError(err.message || "Could not save the latest ranking changes.");
        setStatus("Autosave failed");
        if (err.code === "rankings_already_submitted") setReloadProject((value) => value + 1);
      })
      .finally(() => setSaving(false));

    return undefined;
  }, [projectId, rankedIds, savedIds, isDirty, loadingApplicants, isLocked, saving, retryAutosave]);

  useEffect(() => {
    if (!projectId || loadingApplicants || isLocked) return;
    const trimmed = whatsappLink.trim();
    const check = trimmed ? validateWhatsappLink(trimmed) : { normalized: "", error: "" };
    if (trimmed && check.error) return;
    if (check.normalized === savedWhatsappLink) return;

    const timer = window.setTimeout(() => {
      setSavingWhatsapp(true);
      apiFetch(`/api/mentor/project/${projectId}/whatsapp`, {
        method: "POST",
        body: JSON.stringify({ whatsapp_link: check.normalized }),
      })
        .then((data) => {
          setSavedWhatsappLink(data.whatsapp_link || "");
          setWhatsappError("");
        })
        .catch((err: any) => {
          setWhatsappError(err.message || "Could not save WhatsApp link.");
          if (err.code === "rankings_already_submitted") setReloadProject((value) => value + 1);
        })
        .finally(() => setSavingWhatsapp(false));
    }, 550);

    return () => window.clearTimeout(timer);
  }, [projectId, whatsappLink, savedWhatsappLink, loadingApplicants, isLocked]);

  const submitRankings = async () => {
    if (sopWindow.isClosed) {
      setError(SOP_RANKING_CLOSED_MESSAGE);
      setShowConfirmModal(false);
      return;
    }
    const check = validateWhatsappLink(whatsappLink);
    if (check.error) {
      setWhatsappError(check.error);
      setError(check.error);
      setShowConfirmModal(false);
      return;
    }
    setSubmitting(true);
    setError("");
    setWhatsappError("");
    try {
      const data = await apiFetch(`/api/mentor/project/${projectId}/rankings/submit`, {
        method: "POST",
        body: JSON.stringify({ whatsapp_link: check.normalized }),
      });
      setSubmitted(true);
      setSubmittedAt(data.submitted_at || new Date().toISOString());
      setSubmittedByName(data.submitted_by_name || null);
      setSubmittedByMe(Boolean(data.submitted_by_me));
      const confirmedLink = data.whatsapp_link || check.normalized;
      setWhatsappLink(confirmedLink);
      setSavedWhatsappLink(confirmedLink);
      setStatus("Rankings permanently submitted");
      setShowConfirmModal(false);
    } catch (err: any) {
      setError(err.message || "Could not submit these rankings.");
      if (err.code === "whatsapp_link_required") {
        setWhatsappError(err.message);
        setShowConfirmModal(false);
      }
      if (err.code === "rankings_already_submitted") setReloadProject((value) => value + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitClick = () => {
    if (sopWindow.isClosed) {
      setError(SOP_RANKING_CLOSED_MESSAGE);
      return;
    }
    if (!rankedIds.length) {
      setError("Add at least one applicant to your ranking before submitting.");
      return;
    }
    if (requiredRankings !== null && rankedIds.length !== requiredRankings) {
      const diff = requiredRankings - rankedIds.length;
      setError(
        diff > 0
          ? `Please rank ${diff} more applicant${diff === 1 ? "" : "s"} (${rankedIds.length}/${requiredRankings} ranked) before submitting.`
          : `You can only rank ${requiredRankings} applicants (${rankedIds.length}/${requiredRankings} ranked). Remove ${-diff} before submitting.`,
      );
      return;
    }
    const check = validateWhatsappLink(whatsappLink);
    if (check.error) {
      setWhatsappError(check.error);
      setError(check.error);
      whatsappInputRef.current?.focus();
      whatsappInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (saving || isDirty || savingWhatsapp) return;
    setWhatsappError("");
    setError("");
    setShowConfirmModal(true);
  };

  const selectedRankingSource = rankingSources.find((source) => source.mentor_id === selectedSourceId) || null;

  const copyRanking = () => {
    if (!selectedRankingSource || isLocked) return;
    const applicantIds = new Set(applicants.map((applicant) => applicant.user_id));
    let copiedIds = [...selectedRankingSource.rankings]
      .sort((a, b) => (a.rank ?? Number.MAX_SAFE_INTEGER) - (b.rank ?? Number.MAX_SAFE_INTEGER))
      .map((row) => Number(row.student_id))
      .filter((id) => applicantIds.has(id));
    if (requiredRankings !== null && copiedIds.length > requiredRankings) {
      copiedIds = copiedIds.slice(0, requiredRankings);
    }
    if (!copiedIds.length) {
      setError("That saved ranking has no applicants in the current project list.");
      setShowCopyModal(false);
      return;
    }
    setRankedIds(copiedIds);
    setSelectedId(copiedIds[0] ?? null);
    setError("");
    setStatus(`Copied ${selectedRankingSource.mentor_name}'s ranking; saving your copy…`);
    setShowCopyModal(false);
  };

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
            <select id="ranking-project" value={projectId ?? ""} onChange={(event) => setProjectId(Number(event.target.value) || null)} disabled={loadingProjects || projects.length === 0 || saving || isDirty || showConfirmModal || submitting} className="min-w-64 rounded-xl border border-white/15 bg-[#180d2a] px-4 py-3 text-sm text-white outline-none focus:border-pink-400 disabled:opacity-60">
              {loadingProjects && <option value="">Loading projects…</option>}
              {!loadingProjects && projects.length === 0 && <option value="">No projects available</option>}
              {projects.map((project) => <option key={project.id} value={project.id}>{project.project_title}</option>)}
            </select>
            <button type="button" onClick={handleSubmitClick} disabled={!rankedIds.length || saving || isDirty || savingWhatsapp || submitting || isLocked || loadingApplicants} className="rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-pink-950/30 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45">
              {submitted ? (submittedByMe ? "Rankings submitted" : "Ranking closed") : sopWindow.isClosed ? "Ranking closed" : submitting ? "Submitting…" : "Submit Rankings"}
            </button>
          </div>
        </div>

        {!submitted && sopWindow.isTimerActive && (
          <div className="mb-5">
            <RegistrationCountdownBanner
              formattedRemaining={sopWindow.formattedRemaining}
              deadlineLabel={sopWindow.deadlineLabel}
              message={`Mentor SOP ranking closes at ${sopWindow.deadlineLabel}`}
              compact
            />
          </div>
        )}
        {!submitted && sopWindow.isClosed && (
          <div role="alert" className="mb-5 rounded-2xl border border-pink-500/40 bg-pink-950/30 px-4 py-3 text-sm font-semibold text-pink-200">
            {SOP_RANKING_CLOSED_MESSAGE} (closed at {sopWindow.deadlineLabel}). Submissions and edits are now locked.
          </div>
        )}

        {currentProject && <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-300"><span className="rounded-full border border-pink-400/25 bg-pink-500/10 px-3 py-1.5 text-pink-200">{currentProject.project_title}</span>{currentProject.project_domain_1 && <span className="rounded-full border border-white/10 px-3 py-1.5">{currentProject.project_domain_1}</span>}<span>{applicants.length} applicants</span></div>}
        {currentProject && (
          <div className="mb-5 grid gap-4 md:grid-cols-2">
            <div className={`flex flex-col justify-center rounded-2xl border p-4 ${whatsappError ? "border-red-400/60 bg-red-950/20" : "border-white/10 bg-[#10091c]/80"}`}>
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                <label htmlFor="project-whatsapp-link" className="text-sm font-bold text-white">
                  Project WhatsApp Group Link <span className="text-pink-400">*</span>
                </label>
                {submitted ? (
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    Locked with submission
                  </span>
                ) : sopWindow.isClosed ? (
                  <span className="rounded-full border border-pink-400/30 bg-pink-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-pink-200">
                    Closed
                  </span>
                ) : !validateWhatsappLink(whatsappLink).error && whatsappLink.trim() === savedWhatsappLink && savedWhatsappLink ? (
                  <span className="rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    Saved
                  </span>
                ) : savingWhatsapp ? (
                  <span className="rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                    Saving…
                  </span>
                ) : (
                  <span className="rounded-full border border-pink-400/30 bg-pink-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-pink-200">
                    Mandatory before submitting
                  </span>
                )}
              </div>
              {isLocked ? (
                whatsappLink ? (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    className="block truncate rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-sm font-medium text-emerald-200 underline hover:text-emerald-100"
                  >
                    {whatsappLink}
                  </a>
                ) : (
                  <span className="text-xs text-slate-400">No WhatsApp link recorded.</span>
                )
              ) : (
                <input
                  ref={whatsappInputRef}
                  id="project-whatsapp-link"
                  type="url"
                  value={whatsappLink}
                  onChange={(event) => {
                    setWhatsappLink(event.target.value);
                    if (whatsappError) setWhatsappError("");
                  }}
                  onBlur={() => {
                    if (whatsappLink.trim()) {
                      const check = validateWhatsappLink(whatsappLink);
                      if (check.error) setWhatsappError(check.error);
                    }
                  }}
                  placeholder="https://chat.whatsapp.com/..."
                  className={`w-full rounded-xl border bg-[#180d2a] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-pink-400 ${
                    whatsappError ? "border-red-400" : "border-white/15"
                  }`}
                />
              )}
              {whatsappError && !submitted && <p className="mt-1.5 text-xs font-medium text-red-300">{whatsappError}</p>}
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-white/10 bg-[#10091c]/80 p-4">
              <div className="flex flex-col gap-2 text-sm text-slate-300">
                <div className="flex items-center justify-between gap-3">
                  <span>Number of mentees to be selected :</span>
                  <strong className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-bold text-white">
                    {desiredMentees ?? "Flexible"}
                  </strong>
                </div>
                {requiredRankings !== null && (
                  <div className="flex items-center justify-between gap-3">
                    <span>
                      Number of rankings to be filled:
                      {targetRankings !== null && applicants.length < targetRankings && (
                        <span className="ml-1.5 text-xs text-slate-400">
                          (of {requiredRankings} applicant{requiredRankings === 1 ? "" : "s"} available)
                        </span>
                      )}
                    </span>
                    <strong
                      className={`rounded-lg border px-2.5 py-1 font-bold ${
                        remainingRankings === 0
                          ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-300"
                          : "border-pink-400/30 bg-pink-500/15 text-pink-300"
                      }`}
                    >
                      {remainingRankings}
                    </strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        {error && <div role="alert" className="mb-4 rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</div>}

        <div className="grid gap-4 xl:grid-cols-[minmax(230px,0.9fr)_minmax(320px,1.2fr)_minmax(260px,1fr)]">
          <section ref={unrankedSectionRef} className="flex min-h-[640px] flex-col rounded-2xl border border-white/10 bg-[#10091c]/80 p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold">Applicants</h2><p className="text-xs text-slate-400">Drag a card into your ranking</p></div><span className="rounded-lg bg-white/5 px-2 py-1 text-xs text-slate-300">{unrankedApplicants.length}</span></div>
            <motion.div
              layout
              data-ranking-zone="unranked"
              className={`flex-1 space-y-2 overflow-y-auto pr-1 rounded-xl transition ${
                activeDropTarget?.kind === "unranked-zone" ? "ring-2 ring-pink-400/60 bg-pink-500/5" : ""
              }`}
              onDragOver={!isLocked ? (event) => {
                event.preventDefault();
                setDesktopDropTarget((prev) => (prev?.kind === "unranked-zone" ? prev : { kind: "unranked-zone" }));
              } : undefined}
              onDrop={!isLocked ? (event) => {
                event.preventDefault();
                const id = getDraggedId(event);
                clearDesktopDrag();
                if (rankedIds.includes(id)) removeFromRanking(id);
              } : undefined}
            >
              {loadingApplicants ? <p className="py-8 text-center text-sm text-slate-400">Loading applicants…</p> : unrankedApplicants.length === 0 ? <p className="rounded-xl border border-dashed border-white/10 p-5 text-center text-sm text-slate-500">All applicants are ranked.</p> : unrankedApplicants.map((applicant) => (
                <ApplicantCard
                  key={applicant.user_id}
                  applicant={applicant}
                  selected={selectedId === applicant.user_id}
                  isDragging={activeDragId === applicant.user_id}
                  onSelect={() => handleCardSelect(applicant.user_id)}
                  onDragStart={(event) => startDrag(event, applicant.user_id)}
                  onDragEnd={clearDesktopDrag}
                  onTouchStart={(event) => startTouchHold(event, applicant.user_id)}
                  disabled={isLocked}
                />
              ))}
            </motion.div>
            <p className="mt-3 border-t border-white/10 pt-3 text-[11px] text-slate-500">Mentee preference is the applicant’s choice order for projects.</p>
          </section>

          <section className="flex min-h-[640px] flex-col rounded-2xl border border-pink-400/20 bg-[#10091c]/80 p-4 shadow-xl">
            <div className="mb-3"><h2 className="font-bold">SOP reader</h2><p className="text-xs text-slate-400">Select an applicant in either list</p></div>
            {selectedApplicant ? <div className="mb-3 rounded-xl border border-white/10 bg-white/[0.04] p-3"><h3 className="font-semibold">{selectedApplicant.user_name}</h3><p className="mt-1 text-xs text-slate-400">Roll: {selectedApplicant.user_roll_no || "—"} · Mentee preference: {selectedApplicant.preference_rank ? `#${selectedApplicant.preference_rank}` : "—"}</p></div> : <div className="mb-3 rounded-xl border border-dashed border-white/10 p-3 text-sm text-slate-500">Choose an applicant to read their SOP.</div>}
            <article className="flex-1 overflow-y-auto rounded-xl border border-white/10 bg-[#090610]/70 p-4 text-sm leading-7 text-slate-200 whitespace-pre-wrap">
              {selectedApplicant ? selectedApplicant.sop || "No SOP text was submitted for this project." : <span className="text-slate-600">The selected statement of purpose will appear here.</span>}
            </article>
          </section>

          <section
            ref={rankedSectionRef}
            data-ranking-zone="ranked"
            className={`flex min-h-[640px] flex-col rounded-2xl border bg-[#10091c]/80 p-4 shadow-xl transition ${
              activeDropTarget?.kind === "ranked-zone" ? "border-pink-400/70 ring-1 ring-pink-400/40 bg-pink-500/5" : "border-purple-400/20"
            }`}
            onDragOver={!isLocked ? (event) => {
              event.preventDefault();
              setDesktopDropTarget((prev) => (prev?.kind === "ranked-zone" ? prev : { kind: "ranked-zone" }));
            } : undefined}
            onDrop={!isLocked ? addAtEnd : undefined}
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-bold">{submitted && !submittedByMe ? "Final ranking" : "Your ranking"}</h2><p className="text-xs text-slate-400">{submitted ? (submittedByMe ? "Final ranking submitted" : `${submittedByName || "Your co-mentor"} submitted the final ranking`) : sopWindow.isClosed ? "Ranking deadline has passed" : "Drag to reorder · drop applicants here to add"}</p></div><div className="flex items-center gap-2">{rankingSources.length > 0 && !isLocked && <button type="button" onClick={() => setShowCopyModal(true)} disabled={loadingApplicants || saving || isDirty || submitting} className="rounded-lg border border-purple-300/25 bg-purple-500/10 px-2.5 py-1.5 text-xs font-semibold text-purple-200 transition hover:bg-purple-500/20 disabled:cursor-not-allowed disabled:opacity-45">Copy mentor ranking</button>}<span className="rounded-lg bg-purple-500/10 px-2 py-1 text-xs text-purple-200">{requiredRankings !== null ? `${rankedApplicants.length} / ${requiredRankings}` : rankedApplicants.length}</span></div></div>
            <motion.div layout className="flex-1 space-y-2 overflow-y-auto pr-1">
              {loadingApplicants ? <p className="py-8 text-center text-sm text-slate-400">Loading ranking…</p> : rankedApplicants.length === 0 ? <div className="rounded-xl border border-dashed border-purple-300/20 p-6 text-center text-sm text-slate-400">Drop an applicant here to start your ranking.</div> : rankedApplicants.map((applicant, index) => {
                const isTarget = activeDropTarget?.kind === "ranked-card" && activeDropTarget.targetId === applicant.user_id && activeDragId !== applicant.user_id;
                return (
                  <ApplicantCard
                    key={applicant.user_id}
                    applicant={applicant}
                    selected={selectedId === applicant.user_id}
                    mentorRank={index + 1}
                    isDragging={activeDragId === applicant.user_id}
                    isDragOverTarget={isTarget}
                    dropIndicator={
                      isTarget && activeDropTarget?.kind === "ranked-card"
                        ? activeDropTarget.dropAfter
                          ? "after"
                          : "before"
                        : null
                    }
                    onSelect={() => handleCardSelect(applicant.user_id)}
                    onDragStart={(event) => startDrag(event, applicant.user_id)}
                    onDragOver={(event) => handleRankedCardDragOver(event, applicant.user_id)}
                    onDrop={(event) => placeBefore(event, applicant.user_id)}
                    onDragEnd={clearDesktopDrag}
                    onTouchStart={(event) => startTouchHold(event, applicant.user_id)}
                    onRemove={!isLocked ? () => removeFromRanking(applicant.user_id) : undefined}
                    disabled={isLocked}
                  />
                );
              })}
            </motion.div>
            <div aria-live="polite" className={`mt-3 border-t border-white/10 pt-3 text-xs ${submitted ? "text-emerald-300" : sopWindow.isClosed ? "text-pink-300" : saving || isDirty ? "text-amber-200" : "text-slate-300"}`}>
              {submitted ? `Permanently submitted${submittedAt ? ` · ${new Date(submittedAt).toLocaleString()}` : ""}` : sopWindow.isClosed ? "Ranking deadline passed" : saving ? "Saving ranking automatically…" : isDirty ? "Changes waiting to save" : status}
              {!isLocked && isDirty && error && <button type="button" className="ml-2 font-semibold text-pink-300 underline" onClick={() => { lastAutosaveKey.current = ""; setRetryAutosave((count) => count + 1); }}>Retry autosave</button>}
            </div>
          </section>
        </div>
      </div>
      {touchDragId !== null && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white font-bold text-xs sm:text-sm shadow-[0_0_35px_rgba(236,72,153,0.6)] flex items-center gap-2 pointer-events-none animate-pulse">
          <span>Moving applicant &mdash; Release over any slot</span>
        </div>
      )}
      <AnimatePresence>
        {showCopyModal && selectedRankingSource && (
          <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} className="w-full max-w-md space-y-5 rounded-2xl border border-purple-400/30 bg-[#21162d] p-6 shadow-2xl sm:p-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/15 text-amber-300">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <div className="text-center">
                <h2 className="text-xl font-bold text-white">Copy another mentor’s ranking?</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">Your constructed ranking will be replaced and lost once the copied ranking is applied. The copied order will then autosave under your account.</p>
              </div>
              {rankingSources.length > 1 && <div><label htmlFor="ranking-source" className="mb-1.5 block text-xs font-semibold text-slate-300">Copy ranking from</label><select id="ranking-source" value={selectedSourceId ?? ""} onChange={(event) => setSelectedSourceId(Number(event.target.value) || null)} className="w-full rounded-xl border border-white/15 bg-[#180d2a] px-3 py-2.5 text-sm text-white outline-none focus:border-pink-400">{rankingSources.map((source) => <option key={source.mentor_id} value={source.mentor_id}>{source.mentor_name} · {source.role}{source.submitted ? " · Final" : " · Saved"}</option>)}</select></div>}
              {rankingSources.length === 1 && <p className="text-center text-sm text-purple-200">{selectedRankingSource.mentor_name} · {selectedRankingSource.role}{selectedRankingSource.submitted ? " · Final submission" : " · Saved draft"}</p>}
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowCopyModal(false)} className="flex-1 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/15">Cancel</button>
                <button type="button" onClick={copyRanking} disabled={!selectedRankingSource} className="flex-1 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-50">Copy ranking</button>
              </div>
            </motion.div>
          </div>
        )}
        {showConfirmModal && (
          <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} className="w-full max-w-md space-y-5 rounded-2xl border border-purple-400/30 bg-[#21162d] p-6 shadow-2xl sm:p-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/30 bg-amber-500/15 text-amber-300">
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <div className="text-center">
                <h2 className="text-xl font-bold text-white">Submit final rankings?</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">Submitting for <strong>{currentProject?.project_title}</strong> is permanent. Your ranking will be locked and cannot be changed after submission.</p>
                <p className="mt-2 truncate rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-emerald-200">WhatsApp group: {validateWhatsappLink(whatsappLink).normalized}</p>
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setShowConfirmModal(false)} disabled={submitting} className="flex-1 rounded-xl bg-white/10 px-4 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/15 disabled:opacity-50">Go back</button>
                <button type="button" onClick={submitRankings} disabled={submitting} className="flex-1 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-pink-500/20 transition hover:brightness-110 disabled:opacity-50">{submitting ? "Submitting…" : "Yes, submit final"}</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
