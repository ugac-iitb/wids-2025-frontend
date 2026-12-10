"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ProjectItem } from "@/types/projectitem";
import { API_URL, clientID, redirectURI } from "@/lib/constants";
import { apiErrorMessage } from "@/lib/apiError";
import { toggleWishlistProject } from "@/lib/wishlist";
import { buildApiHeaders, submitPreferences } from "@/lib/preferences";
import {
  REGISTRATION_CLOSED_MESSAGE,
  useFinalAlloc,
  useRegistrationWindow,
} from "@/lib/registrationWindow";
import {
  RegistrationClosedNotice,
  RegistrationCountdownBanner,
} from "./RegistrationStatusNotice";
import WishlistProjectCard from "./WishlistProjectCard";
import PrioritySlotRow from "./PrioritySlotRow";
import {
  Send,
  CheckCircle2,
  Layers,
  Bookmark,
  FileText,
  GripVertical,
} from "lucide-react";

const API = `${API_URL}`;
const authUrl = `https://gymkhana.iitb.ac.in/profiles/oauth/authorize/?client_id=${clientID}&response_type=code&scope=basic%20profile%20ldap%20program&redirect_uri=${encodeURIComponent(
  redirectURI
)}&state=some_state`;

async function fetchJSON(url: string, opts: RequestInit = {}) {
  const token = localStorage.getItem("access_token") ?? "";
  const headers = buildApiHeaders(token, opts.headers);
  const res = await fetch(url, { ...opts, headers });
  const text = await res.text();
  if (!res.ok) throw new Error(apiErrorMessage(res.status, text, url));
  return JSON.parse(text);
}

const Wishlist = () => {
  const [wishlist, setWishlist] = useState<ProjectItem[]>([]);
  // 5 Preference slots: array of 5 elements (ProjectItem | null)
  const [preferenceSlots, setPreferenceSlots] = useState<(ProjectItem | null)[]>([
    null,
    null,
    null,
    null,
    null,
  ]);
  // SOP storage keyed by projectId -> sopText
  const [sops, setSops] = useState<Record<number, string>>({});

  const [submittedProjects, setSubmittedProjects] = useState<ProjectItem[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Drag states for rearranging wishlist
  const [draggedWishlistIndex, setDraggedWishlistIndex] = useState<number | null>(null);
  const [dragOverWishlistIndex, setDragOverWishlistIndex] = useState<number | null>(null);
  const [isMobileDragging, setIsMobileDragging] = useState<boolean>(false);

  // Mobile Touch Hold-and-Drag & Viewport Auto-Scroll State and Refs
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isHoldingRef = useRef<boolean>(false);
  const mobileDragIndexRef = useRef<number | null>(null);
  const mobileTargetIndexRef = useRef<number | null>(null);
  const touchStartCoordRef = useRef<{ x: number; y: number } | null>(null);
  const currentPointerRef = useRef<{ x: number; y: number } | null>(null);
  const isDraggingActiveRef = useRef<boolean>(false);
  const autoScrollRafRef = useRef<number | null>(null);

  // Swap state: stores the projectId of the card currently selected for swap
  const [swappingProjectId, setSwappingProjectId] = useState<number | null>(null);

  const regWindow = useRegistrationWindow();
  const isFinalAlloc = useFinalAlloc();

  // Debounced timers for backend saves
  const sopSaveTimeouts = useRef<Record<number, NodeJS.Timeout>>({});
  const orderSaveTimeout = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (regWindow.isClosed && !submitted) {
      setShowConfirmModal(false);
      Object.values(sopSaveTimeouts.current).forEach((timer) => clearTimeout(timer));
      sopSaveTimeouts.current = {};
      if (orderSaveTimeout.current) {
        clearTimeout(orderSaveTimeout.current);
        orderSaveTimeout.current = null;
      }
    }
  }, [regWindow.isClosed, submitted]);

  // 1. Initial Load: Fetch from backend and restore preference order and draft SOPs
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) throw new Error("Please log in to view your Wishlist.");
        const me = await fetchJSON(`${API}/api/me`);
        if (!me?.authenticated) throw new Error("Session expired. Please log in again.");
        setIsLoggedIn(true);

        // Check if preferences already submitted
        const prefData = await fetchJSON(`${API}/api/project/preferences`);
        if (prefData?.submitted) {
          const saved: ProjectItem[] = Array.isArray(prefData.tiles) ? prefData.tiles : [];
          setSubmittedProjects(saved.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)));
          setSubmitted(true);
          return;
        }

        // Fetch user's wishlist (backend orders by wishlists__created_at, preserving preference order)
        const wishlistData = await fetchJSON(`${API}/api/project/wishlist`);
        const tiles: ProjectItem[] = Array.isArray(wishlistData?.tiles) ? wishlistData.tiles : [];

        // Extract draft SOPs from backend, merging with any local fallback
        const initialSops: Record<number, string> = {};
        try {
          const localSops = JSON.parse(localStorage.getItem("wids_draft_sops") || "{}");
          Object.assign(initialSops, localSops);
        } catch {}

        tiles.forEach((p) => {
          if (p.sop) {
            initialSops[p.id] = p.sop;
          }
        });
        setSops(initialSops);

        setWishlist(tiles);

        // Initialize 5 preference slots with the first 5 wishlist items
        const initialSlots: (ProjectItem | null)[] = [null, null, null, null, null];
        for (let i = 0; i < 5; i++) {
          if (tiles[i]) {
            initialSlots[i] = tiles[i];
          }
        }
        setPreferenceSlots(initialSlots);
      } catch (err: any) {
        console.error("Wishlist load error:", err);
        const msg = err?.message?.toLowerCase() || "";
        if (
          err?.message?.includes("401") ||
          err?.message?.includes("403") ||
          msg.includes("unauthorized") ||
          msg.includes("invalid_token") ||
          msg.includes("token_expired") ||
          msg.includes("session expired")
        ) {
          localStorage.removeItem("access_token");
          setIsLoggedIn(false);
        } else {
          setError(err?.message || "Failed to load your wishlist.");
          setIsLoggedIn(Boolean(localStorage.getItem("access_token")));
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Save SOP to backend draft and localStorage
  const saveSopToBackend = useCallback((projectId: number, sopText: string) => {
    if (regWindow.isClosed) return;
    try {
      const stored = JSON.parse(localStorage.getItem("wids_draft_sops") || "{}");
      stored[projectId] = sopText;
      localStorage.setItem("wids_draft_sops", JSON.stringify(stored));
    } catch {}

    if (sopSaveTimeouts.current[projectId]) {
      clearTimeout(sopSaveTimeouts.current[projectId]);
    }
    sopSaveTimeouts.current[projectId] = setTimeout(async () => {
      try {
        await fetchJSON(`${API}/api/project/${projectId}/wishlist/sop`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sop: sopText }),
        });
      } catch (e) {
        console.warn("Auto-save draft SOP failed:", e);
      }
    }, 600);
  }, []);

  // Save preference order to backend and localStorage
  const saveOrderToBackend = useCallback((projectIds: number[]) => {
    if (regWindow.isClosed) return;
    try {
      localStorage.setItem("wids_wishlist_order", JSON.stringify(projectIds));
    } catch {}

    if (orderSaveTimeout.current) {
      clearTimeout(orderSaveTimeout.current);
    }
    orderSaveTimeout.current = setTimeout(async () => {
      try {
        await fetchJSON(`${API}/api/project/wishlist/reorder`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ project_ids: projectIds }),
        });
      } catch (e) {
        console.warn("Auto-save preference order failed:", e);
      }
    }, 400);
  }, []);

  const handleSopChange = (projectId: number, text: string) => {
    setSops((prev) => ({
      ...prev,
      [projectId]: text,
    }));
    saveSopToBackend(projectId, text);
  };

  // Helper: check which preference rank a project is currently in (1 to 5, or null)
  const getPreferenceRank = (projectId: number): number | null => {
    const idx = preferenceSlots.findIndex((p) => p?.id === projectId);
    return idx >= 0 ? idx + 1 : null;
  };

  // Swap handler: click to select source, click second card to swap preferences
  const handleSwapClick = (projectId: number) => {
    if (swappingProjectId === null) {
      setSwappingProjectId(projectId);
    } else if (swappingProjectId === projectId) {
      setSwappingProjectId(null);
    } else {
      executeSwap(swappingProjectId, projectId);
      setSwappingProjectId(null);
    }
  };

  // Interchanging order of projects in wishlist view reorders the projects and reflects in SOP view
  const executeSwap = (idA: number, idB: number) => {
    setWishlist((prev) => {
      const idxA = prev.findIndex((p) => p.id === idA);
      const idxB = prev.findIndex((p) => p.id === idB);
      if (idxA === -1 || idxB === -1) return prev;

      const copy = [...prev];
      const temp = copy[idxA];
      copy[idxA] = copy[idxB];
      copy[idxB] = temp;

      // Synchronize preference slots with top 5
      setPreferenceSlots(() => {
        const nextSlots: (ProjectItem | null)[] = [null, null, null, null, null];
        for (let i = 0; i < 5; i++) {
          nextSlots[i] = copy[i] || null;
        }
        return nextSlots;
      });

      // Persist new order
      saveOrderToBackend(copy.map((p) => p.id));

      return copy;
    });
  };

  // Reorder wishlist positions and synchronize with preference slots & backend
  const reorderWishlist = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    setWishlist((prev) => {
      if (fromIndex >= prev.length || toIndex >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIndex, 1);
      copy.splice(toIndex, 0, moved);

      // Reorder in Wishlist View immediately reflects in SOP view (top 5)
      setPreferenceSlots(() => {
        const nextSlots: (ProjectItem | null)[] = [null, null, null, null, null];
        for (let i = 0; i < 5; i++) {
          nextSlots[i] = copy[i] || null;
        }
        return nextSlots;
      });

      // Persist new order
      saveOrderToBackend(copy.map((p) => p.id));

      return copy;
    });
  };

  // Viewport Boundary Auto-Scrolling Functions
  const stopAutoScroll = useCallback(() => {
    if (autoScrollRafRef.current !== null) {
      cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = null;
    }
  }, []);

  const startAutoScroll = useCallback(() => {
    stopAutoScroll();

    const scrollStep = () => {
      if (!isDraggingActiveRef.current) {
        autoScrollRafRef.current = null;
        return;
      }

      const pointer = currentPointerRef.current;
      if (pointer) {
        const { y, x } = pointer;
        const vh = typeof window !== "undefined" ? window.innerHeight : 800;
        const edgeZone = 140; // Pixels from top / bottom viewport boundary

        let deltaY = 0;
        if (y < edgeZone) {
          // Dragging near or above the top boundary -> scroll UP
          const dist = edgeZone - y;
          deltaY = -Math.min(30, Math.max(4, Math.round(dist / 4)));
        } else if (y > vh - edgeZone) {
          // Dragging near or below the bottom boundary -> scroll DOWN
          const dist = y - (vh - edgeZone);
          deltaY = Math.min(30, Math.max(4, Math.round(dist / 4)));
        }

        if (deltaY !== 0) {
          window.scrollBy(0, deltaY);

          // After scrolling, re-evaluate element under pointer so hover target updates even if finger is stationary
          const safeX = Math.max(10, Math.min(window.innerWidth - 10, x));
          const safeY = Math.max(10, Math.min(window.innerHeight - 10, y));
          const elem = document.elementFromPoint(safeX, safeY);
          if (elem) {
            const cardElem = elem.closest("[data-wishlist-index]");
            if (cardElem) {
              const targetIdx = Number(cardElem.getAttribute("data-wishlist-index"));
              if (!isNaN(targetIdx) && targetIdx !== mobileTargetIndexRef.current) {
                mobileTargetIndexRef.current = targetIdx;
                setDragOverWishlistIndex(targetIdx);
              }
            }
          }
        }
      }

      autoScrollRafRef.current = requestAnimationFrame(scrollStep);
    };

    autoScrollRafRef.current = requestAnimationFrame(scrollStep);
  }, [stopAutoScroll]);

  // Global listener for desktop drag tracking and unmount cleanup
  useEffect(() => {
    const handleGlobalDragOver = (e: DragEvent) => {
      if (isDraggingActiveRef.current) {
        currentPointerRef.current = { x: e.clientX, y: e.clientY };
      }
    };
    window.addEventListener("dragover", handleGlobalDragOver);
    return () => {
      window.removeEventListener("dragover", handleGlobalDragOver);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (autoScrollRafRef.current !== null) cancelAnimationFrame(autoScrollRafRef.current);
    };
  }, []);

  // Wishlist rearranging (Desktop HTML5 Drag & Drop)
  const handleWishlistDragStart = (e: React.DragEvent, index: number) => {
    setDraggedWishlistIndex(index);
    setDragOverWishlistIndex(null);
    mobileDragIndexRef.current = index;
    isDraggingActiveRef.current = true;
    currentPointerRef.current = { x: e.clientX, y: e.clientY };
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
    startAutoScroll();
  };

  const handleWishlistDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    currentPointerRef.current = { x: e.clientX, y: e.clientY };
    if (dragOverWishlistIndex !== index) {
      setDragOverWishlistIndex(index);
      mobileTargetIndexRef.current = index;
    }
  };

  const handleWishlistDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    stopAutoScroll();
    if (draggedWishlistIndex !== null && draggedWishlistIndex !== dropIndex) {
      reorderWishlist(draggedWishlistIndex, dropIndex);
    }
    setDraggedWishlistIndex(null);
    setDragOverWishlistIndex(null);
    isDraggingActiveRef.current = false;
    currentPointerRef.current = null;
  };

  const handleWishlistDragEnd = () => {
    stopAutoScroll();
    setDraggedWishlistIndex(null);
    setDragOverWishlistIndex(null);
    isDraggingActiveRef.current = false;
    currentPointerRef.current = null;
  };

  // Mobile Touch Hold-and-Drag Handlers (Long Press ~280ms)
  const handleWishlistTouchStart = (e: React.TouchEvent, index: number) => {
    // If touch originated from an interactive element (button, link, input), don't trigger drag
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input, textarea")) {
      return;
    }
    if (e.touches.length > 1) {
      return;
    }

    const touch = e.touches[0];
    touchStartCoordRef.current = { x: touch.clientX, y: touch.clientY };
    currentPointerRef.current = { x: touch.clientX, y: touch.clientY };
    mobileDragIndexRef.current = index;
    mobileTargetIndexRef.current = index;
    isHoldingRef.current = false;

    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
    }

    // Set hold timer: hold for 280ms to initiate dragging
    holdTimerRef.current = setTimeout(() => {
      isHoldingRef.current = true;
      isDraggingActiveRef.current = true;
      setDraggedWishlistIndex(index);
      setIsMobileDragging(true);

      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(50);
      }

      startAutoScroll();
    }, 280);
  };

  const handleWishlistTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length > 1) return;
    const touch = e.touches[0];
    const start = touchStartCoordRef.current;

    // If hold has not yet triggered, test if finger moved beyond threshold (user wants to scroll normally)
    if (!isHoldingRef.current) {
      if (start) {
        const dist = Math.hypot(touch.clientX - start.x, touch.clientY - start.y);
        if (dist > 8) {
          // Regular page scroll detected, cancel hold
          if (holdTimerRef.current) {
            clearTimeout(holdTimerRef.current);
            holdTimerRef.current = null;
          }
        }
      }
      return;
    }

    // Hold is active: user is actively dragging the card!
    if (e.cancelable) {
      e.preventDefault(); // Stop native page scroll so custom drag & auto-scroll handle it
    }

    currentPointerRef.current = { x: touch.clientX, y: touch.clientY };

    // Detect hovered card under touch point
    const elem = document.elementFromPoint(touch.clientX, touch.clientY);
    if (elem) {
      const cardElem = elem.closest("[data-wishlist-index]");
      if (cardElem) {
        const targetIdx = Number(cardElem.getAttribute("data-wishlist-index"));
        if (!isNaN(targetIdx) && targetIdx !== mobileTargetIndexRef.current) {
          mobileTargetIndexRef.current = targetIdx;
          setDragOverWishlistIndex(targetIdx);
        }
      }
    }
  };

  const handleWishlistTouchEnd = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    stopAutoScroll();

    if (isHoldingRef.current && mobileDragIndexRef.current !== null) {
      const fromIdx = mobileDragIndexRef.current;
      const toIdx = mobileTargetIndexRef.current;
      if (toIdx !== null && toIdx !== fromIdx) {
        reorderWishlist(fromIdx, toIdx);
        if (typeof navigator !== "undefined" && navigator.vibrate) {
          navigator.vibrate([25, 40, 25]);
        }
      }
    }

    // Reset touch drag tracking
    isHoldingRef.current = false;
    isDraggingActiveRef.current = false;
    mobileDragIndexRef.current = null;
    mobileTargetIndexRef.current = null;
    touchStartCoordRef.current = null;
    currentPointerRef.current = null;
    setDraggedWishlistIndex(null);
    setDragOverWishlistIndex(null);
    setIsMobileDragging(false);
  };

  // Clear preference slot: removes project from preference slot while keeping it in wishlist
  const clearPreferenceSlot = (slotIdx: number) => {
    setPreferenceSlots((prevSlots) => {
      const nextSlots = [...prevSlots];
      const removedProject = nextSlots[slotIdx];
      nextSlots[slotIdx] = null;

      if (removedProject) {
        setWishlist((prevWishlist) => {
          const idx = prevWishlist.findIndex((p) => p.id === removedProject.id);
          if (idx !== -1 && prevWishlist.length > 5) {
            // Move project after the top 5 preferences so lower project moves up
            const copy = [...prevWishlist];
            const [item] = copy.splice(idx, 1);
            copy.splice(5, 0, item);
            if (copy[slotIdx]) {
              nextSlots[slotIdx] = copy[slotIdx];
            }
            saveOrderToBackend(copy.map((p) => p.id));
            return copy;
          }
          return prevWishlist;
        });
      }

      return nextSlots;
    });
  };

  // Assign project from wishlist dropdown into a specific slot
  const assignProjectToSlot = (project: ProjectItem, slotNumber: number) => {
    const targetIdx = slotNumber - 1;
    if (targetIdx < 0 || targetIdx > 4) return;

    setWishlist((prevWishlist) => {
      const currIdx = prevWishlist.findIndex((p) => p.id === project.id);
      const copy = [...prevWishlist];
      if (currIdx !== -1) {
        const [item] = copy.splice(currIdx, 1);
        copy.splice(targetIdx, 0, item);
      }
      setPreferenceSlots(() => {
        const nextSlots: (ProjectItem | null)[] = [null, null, null, null, null];
        for (let i = 0; i < 5; i++) {
          nextSlots[i] = copy[i] || null;
        }
        return nextSlots;
      });
      saveOrderToBackend(copy.map((p) => p.id));
      return copy;
    });
  };

  // Remove project completely from Wishlist
  const handleRemoveFromWishlist = async (projectId: number) => {
    if (regWindow.isClosed) {
      alert(REGISTRATION_CLOSED_MESSAGE);
      return;
    }
    try {
      const token = localStorage.getItem("access_token") ?? "";
      await toggleWishlistProject(projectId, token, "remove");
      // Remove from wishlist
      setWishlist((prev) => {
        const updated = prev.filter((p) => p.id !== projectId);
        // Synchronize preference slots
        setPreferenceSlots(() => {
          const nextSlots: (ProjectItem | null)[] = [null, null, null, null, null];
          for (let i = 0; i < 5; i++) {
            nextSlots[i] = updated[i] || null;
          }
          return nextSlots;
        });
        saveOrderToBackend(updated.map((p) => p.id));
        return updated;
      });
      if (swappingProjectId === projectId) {
        setSwappingProjectId(null);
      }
    } catch (err: any) {
      alert("Failed to remove project: " + err.message);
    }
  };

  // Final Application Submission - Step 1: Pre-validation & opening confirmation modal
  const handleInitiateSubmit = () => {
    if (regWindow.isClosed) {
      alert(REGISTRATION_CLOSED_MESSAGE);
      return;
    }

    if (wishlist.length === 0) {
      alert("Your wishlist is empty. Add projects before submitting an application.");
      return;
    }

    const requiredCount = Math.min(5, wishlist.length);
    const activeSlots = preferenceSlots.slice(0, requiredCount);

    // Validate that all required preference slots are filled
    for (let i = 0; i < requiredCount; i++) {
      if (!activeSlots[i]) {
        alert(
          `Preference #${i + 1} is empty! Please assign a project to Preference #${i + 1} before submitting.`
        );
        return;
      }
    }

    // Validate SOPs for each chosen project
    for (let i = 0; i < requiredCount; i++) {
      const p = activeSlots[i]!;
      const sopText = (sops[p.id] || "").trim();
      if (!sopText) {
        alert(
          `Please write an SOP for Preference #${i + 1} ("${p.project_title}") before submitting.`
        );
        return;
      }
    }

    // Open custom confirmation modal (matching mentor portal UI)
    setShowConfirmModal(true);
  };

  // Final Application Submission - Step 2: Executing confirmed final submit
  const handleConfirmSubmit = async () => {
    setShowConfirmModal(false);
    if (regWindow.isClosed) {
      alert(REGISTRATION_CLOSED_MESSAGE);
      return;
    }
    setSubmitting(true);
    setError(null);

    const requiredCount = Math.min(5, wishlist.length);
    const activeSlots = preferenceSlots.slice(0, requiredCount);

    try {
      const token = localStorage.getItem("access_token") ?? "";
      const payload = activeSlots.map((p, idx) => ({
        project_id: p!.id,
        sop: (sops[p!.id] || "").trim(),
        rank: idx + 1,
      }));

      const res = await submitPreferences(token, payload);

      if (res?.ok) {
        // Re-fetch preferences to show locked view
        const prefData = await fetchJSON(`${API}/api/project/preferences`);
        if (prefData?.submitted) {
          const saved: ProjectItem[] = Array.isArray(prefData.tiles) ? prefData.tiles : [];
          setSubmittedProjects(saved.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)));
          setSubmitted(true);
        }
      }
    } catch (err: any) {
      console.error("Submission error:", err);
      alert(err.message || "Failed to submit preferences. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // Disable Wishlist completely when final allocations phase is active
  if (isFinalAlloc) {
    return <RegistrationClosedNotice />;
  }

  // Render: Loading
  if (loading) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-[#090514] text-pink-300">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-pink-500/30 border-t-pink-500 rounded-full animate-spin"></div>
          <p className="text-sm font-medium">Loading your wishlist &amp; preferences...</p>
        </div>
      </section>
    );
  }

  // Render: Not logged in
  if (!isLoggedIn) {
    return (
      <section className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#090514] via-[#140828] to-[#070210] px-6 pt-24 text-center text-white">
        <div className="max-w-lg rounded-2xl border border-pink-500/30 bg-[#120726]/80 p-8 shadow-[0_0_40px_rgba(236,72,153,0.2)]">
          <h2 className="mb-3 bg-gradient-to-r from-pink-300 via-fuchsia-300 to-purple-300 bg-clip-text text-3xl font-bold text-transparent">
            Log in to view Wishlist
          </h2>
          <p className="mb-8 text-gray-300">
            Log in with IITB SSO to manage your wishlisted projects and write your SOPs.
          </p>
          <a
            href={authUrl}
            className="rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-8 py-3 font-semibold text-white shadow-lg hover:brightness-110 transition"
          >
            Log in with IITB SSO
          </a>
        </div>
      </section>
    );
  }

  // Render: Submitted (Permanent Locked View)
  if (submitted) {
    return (
      <section className="min-h-screen bg-gradient-to-b from-[#090514] via-[#140828] to-[#070210] px-4 pb-20 pt-28 text-[#f1e8f8]">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-sm font-bold mb-4 shadow-sm">
            <CheckCircle2 size={16} /> Application Submitted &amp; Locked
          </div>
          <h1 className="mb-3 bg-gradient-to-r from-emerald-300 via-teal-300 to-green-400 bg-clip-text text-4xl font-extrabold text-transparent">
            Your Final Preferences
          </h1>
          <p className="mb-10 text-gray-300 text-sm sm:text-base max-w-2xl mx-auto">
            Your application has been locked. Below are your submitted projects in final preference order with your corresponding Statements of Purpose.
          </p>

          <div className="space-y-6 text-left">
            {submittedProjects.map((project, index) => (
              <article
                key={project.id}
                className="rounded-2xl border border-pink-500/20 bg-gradient-to-br from-[#150a2a]/90 via-[#100522]/80 to-[#090214]/95 p-6 shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-pink-500/15 pb-3 mb-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-pink-500/20 text-pink-300 border border-pink-400/30">
                    Preference #{index + 1}
                  </span>
                  <span className="text-xs text-zinc-400">Project ID #{project.id}</span>
                </div>

                <h2 className="mb-2 text-xl font-bold text-pink-100">
                  {project.project_title}
                </h2>
                <p className="mb-4 text-sm text-gray-300 line-clamp-3">
                  {project.project_description}
                </p>

                <div className="mb-4 space-y-1 text-xs sm:text-sm text-gray-400">
                  {project.mentor_name && (
                    <p>
                      <span className="text-pink-300 font-medium">Mentor:</span>{" "}
                      {project.mentor_name}
                    </p>
                  )}
                  {project.mentor_ldap_email && (
                    <p>
                      <span className="text-pink-300 font-medium">Mentor LDAP:</span>{" "}
                      {project.mentor_ldap_email}
                    </p>
                  )}
                  <p>
                    <span className="text-pink-300 font-medium">Domains:</span>{" "}
                    {[project.project_domain_1, project.project_domain_2]
                      .filter(Boolean)
                      .join(", ") || "Not specified"}
                  </p>
                </div>

                <div className="rounded-xl bg-black/40 border border-pink-500/20 p-4 text-sm text-gray-200">
                  <strong className="text-pink-300 flex items-center gap-1.5 mb-1 text-xs uppercase tracking-wider">
                    <FileText size={14} /> Statement of Purpose (SOP)
                  </strong>
                  <p className="whitespace-pre-wrap mt-1 leading-relaxed">{project.sop}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (regWindow.isClosed) {
    return <RegistrationClosedNotice />;
  }

  // Active Wishlist + SOP View
  return (
    <section className="min-h-screen bg-gradient-to-b from-[#090514] via-[#140828] to-[#070210] px-4 pb-20 pt-28 text-[#f1e8f8] md:px-8">
      <div className="mx-auto max-w-7xl">
        {regWindow.isTimerActive && (
          <div className="mb-8">
            <RegistrationCountdownBanner
              formattedRemaining={regWindow.formattedRemaining}
              deadlineLabel={regWindow.deadlineLabel}
            />
          </div>
        )}

        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <h1 className="mb-3 bg-gradient-to-r from-pink-400 via-fuchsia-400 to-purple-400 bg-clip-text text-4xl font-extrabold text-transparent md:text-5xl">
            Wishlist
          </h1>
          <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
            Review all projects in your wishlist below. Arrange your top 5 preferences and write
            your Statement of Purpose (SOP) for each.
          </p>
        </div>

        {/* ---------------------------------------------------- */}
        {/* SECTION 1: WISHLIST VIEW (TOP)                       */}
        {/* ---------------------------------------------------- */}
        <div className="mb-16">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-pink-500/20 mb-6 gap-2">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <Bookmark className="text-pink-400" size={24} />
                Wishlist View
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-pink-500/20 text-pink-300 border border-pink-500/30 font-semibold ml-2">
                  {wishlist.length} {wishlist.length === 1 ? "Project" : "Projects"}
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Drag cards to rearrange (hold &amp; drag on mobile) or click Swap to exchange preferences. Cards show &ldquo;No SOP&rdquo; or your typed SOP snippet.
              </p>
            </div>
          </div>

          {wishlist.length === 0 ? (
            <div className="text-center py-16 px-4 rounded-2xl border-2 border-dashed border-pink-500/20 bg-purple-950/10">
              <Layers size={40} className="mx-auto text-pink-400/50 mb-3" />
              <p className="text-base text-gray-300 font-medium">Your wishlist is currently empty.</p>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                Explore the Projects page and click the heart icon on any projects you want to apply for.
              </p>
            </div>
          ) : (
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-6"
            >
              {wishlist.map((project, idx) => {
                const preferenceRank = getPreferenceRank(project.id);
                const currentSop = sops[project.id];
                const isSwapSource = swappingProjectId === project.id;
                const isSwapTarget = swappingProjectId !== null && swappingProjectId !== project.id;
                const isDragging = draggedWishlistIndex === idx;
                const isDragOverTarget = dragOverWishlistIndex === idx && draggedWishlistIndex !== null && draggedWishlistIndex !== idx;

                return (
                  <motion.div
                    key={project.id}
                    layout
                    animate={
                      isDragging
                        ? { scale: 1.05, y: -12, rotate: -2, zIndex: 40 }
                        : isDragOverTarget
                        ? { scale: 0.97, y: 0, rotate: 0, zIndex: 10 }
                        : { scale: 1, y: 0, rotate: 0, zIndex: 1 }
                    }
                    whileHover={!isDragging ? { y: -4 } : {}}
                    transition={{
                      type: "spring",
                      damping: 24,
                      stiffness: 300,
                    }}
                    className="h-full flex flex-col relative"
                  >
                    <WishlistProjectCard
                      project={project}
                      sop={currentSop}
                      preferenceRank={preferenceRank}
                      onRemove={() => handleRemoveFromWishlist(project.id)}
                      isSwapSource={isSwapSource}
                      isSwapTarget={isSwapTarget}
                      onSwapClick={() => handleSwapClick(project.id)}
                      isDragging={isDragging}
                      isDragOverTarget={isDragOverTarget}
                      onDragStart={(e) => handleWishlistDragStart(e, idx)}
                      onDragOver={(e) => handleWishlistDragOver(e, idx)}
                      onDrop={(e) => handleWishlistDrop(e, idx)}
                      onDragEnd={handleWishlistDragEnd}
                      onTouchStart={(e) => handleWishlistTouchStart(e, idx)}
                      onTouchMove={handleWishlistTouchMove}
                      onTouchEnd={handleWishlistTouchEnd}
                      onTouchCancel={handleWishlistTouchEnd}
                      dataIndex={idx}
                    />
                  </motion.div>
                );
              })}
            </motion.div>
          )}

          {/* Mobile active drag floating banner */}
          {isMobileDragging && draggedWishlistIndex !== null && (
            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 text-white font-bold text-xs sm:text-sm shadow-[0_0_35px_rgba(236,72,153,0.6)] flex items-center gap-2 pointer-events-none animate-pulse">
              <GripVertical size={16} />
              <span>Moving preference &mdash; Release over any slot</span>
            </div>
          )}
        </div>

        {/* ---------------------------------------------------- */}
        {/* SECTION 2: SOP VIEW (BOTTOM)                         */}
        {/* ---------------------------------------------------- */}
        <div className="pt-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-pink-500/20 mb-6 gap-2">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <FileText className="text-pink-400" size={24} />
                SOP View
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Review your top 5 preferences below and write your Statement of Purpose (SOP) in front of each slot.
              </p>
            </div>

            <div className="text-xs text-zinc-400">
              Preferences filled:{" "}
              <span className="font-bold text-pink-300">
                {preferenceSlots.filter(Boolean).length} / 5
              </span>
            </div>
          </div>

          <div className="space-y-6">
            {[1, 2, 3, 4, 5].map((slotNum) => {
              const slotIdx = slotNum - 1;
              const project = preferenceSlots[slotIdx];
              const sopText = project ? sops[project.id] || "" : "";

              return (
                <motion.div
                  key={slotNum}
                  layout
                  transition={{
                    type: "spring",
                    damping: 24,
                    stiffness: 280,
                  }}
                >
                  <PrioritySlotRow
                    slotNumber={slotNum}
                    project={project}
                    sopText={sopText}
                    onSopChange={(text) => {
                      if (project) {
                        handleSopChange(project.id, text);
                      }
                    }}
                    onClearSlot={() => clearPreferenceSlot(slotIdx)}
                    availableProjects={wishlist}
                    onSelectProject={(selectedProject) =>
                      assignProjectToSlot(selectedProject, slotNum)
                    }
                  />
                </motion.div>
              );
            })}
          </div>

          {/* Submission Action Bar */}
          <div className="mt-12 flex flex-col items-center justify-center p-8 rounded-2xl border border-pink-500/30 bg-gradient-to-r from-[#170a2c]/90 via-[#100522]/90 to-[#170a2c]/90 shadow-[0_0_35px_rgba(236,72,153,0.2)] text-center">
            {regWindow.isTimerActive && (
              <div className="mb-5 w-full max-w-xl">
                <RegistrationCountdownBanner
                  formattedRemaining={regWindow.formattedRemaining}
                  deadlineLabel={regWindow.deadlineLabel}
                  compact
                />
              </div>
            )}
            <h3 className="text-lg font-bold text-white mb-1">Ready to submit your application?</h3>
            <p className="text-xs sm:text-sm text-zinc-400 mb-6 max-w-xl">
              Ensure all your preference slots are filled and you have crafted your Statement of Purpose (SOP) for each chosen project. Once submitted, your application cannot be modified.
            </p>

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
              onClick={handleInitiateSubmit}
              className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-600 to-purple-600 px-9 py-3.5 text-base sm:text-lg font-bold text-white shadow-[0_0_30px_rgba(236,72,153,0.4)] hover:brightness-110 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Submitting Application...</span>
                </>
              ) : (
                <>
                  <Send size={18} />
                  <span>Submit Final Application</span>
                </>
              )}
            </motion.button>

            <p className="mt-4 text-xs sm:text-sm text-amber-200/90 max-w-xl">
              If you encounter error 405 alert, please connect to the IITB VPN and try again. Refer to the{" "}
              <a
                href="https://www.cc.iitb.ac.in/page/services-vpnssh"
                target="_blank"
                rel="noopener noreferrer"
                className="underline text-pink-300 hover:text-pink-200 font-medium"
              >
                IITB VPN setup guide
              </a>
              .
            </p>
          </div>
        </div>
      </div>

      {/* Confirmation Modal Before Final Preferences Submit */}
      <AnimatePresence>
        {showConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-md w-full p-6 sm:p-8 rounded-2xl bg-[#21162d] border border-purple-500/30 shadow-2xl space-y-4"
            >
              <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>

              <div className="text-center">
                <h3 className="text-xl font-bold text-white">
                  Confirm Final Preferences?
                </h3>
                <p className="text-sm text-gray-300 mt-2 leading-relaxed">
                  Submitting your application is <strong>permanent</strong>. Once submitted, your preferences will be locked and you will <strong>NOT</strong> be able to change your project rankings or edit your Statements of Purpose (SOPs).
                </p>
              </div>

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(false)}
                  className="flex-1 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-gray-300 hover:text-white font-medium text-sm transition"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSubmit}
                  disabled={submitting}
                  className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-semibold text-sm transition shadow-lg shadow-pink-500/25 disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Yes, Submit Final"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default Wishlist;
