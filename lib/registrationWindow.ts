"use client";

import { useEffect, useState } from "react";
import { API_URL, MENTEE_REGISTRATION_OPEN, MENTOR_SOP_RANKING } from "./constants";

export const DEADLINE_DATE_ENV =
  process.env.NEXT_PUBLIC_DATE || process.env.DATE || "05,12,2026";
export const DEADLINE_TIME_IST_ENV =
  process.env.NEXT_PUBLIC_TIME_IST || process.env.TIME_IST || "23,59";

export const REGISTRATION_CLOSED_MESSAGE =
  "The mentee registerations for WiDS 6.0 are closed";

const ONE_HOUR_MS = 60 * 60 * 1000;

/**
 * Parse DATE ("DD,MM,YYYY") and TIME_IST ("HH,MM" 24-hour IST) into UTC epoch ms.
 */
export function parseIstDateTimeMs(dateStr: string, timeIstStr: string): number {
  const dateParts = String(dateStr || "")
    .replace(/[\/\-]/g, ",")
    .split(",")
    .map((p) => Number(p.trim()))
    .filter((n) => Number.isFinite(n));
  const timeParts = String(timeIstStr || "")
    .replace(/:/g, ",")
    .split(",")
    .map((p) => Number(p.trim()))
    .filter((n) => Number.isFinite(n));

  if (dateParts.length !== 3 || timeParts.length < 2) {
    return Date.parse("2026-12-05T23:59:00+05:30");
  }

  let day: number;
  let month: number;
  let year: number;
  if (dateParts[0] > 31) {
    [year, month, day] = dateParts;
  } else {
    [day, month, year] = dateParts;
  }
  const [hour, minute] = timeParts;
  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = `${year}-${pad(month)}-${pad(day)}T${pad(hour)}:${pad(minute)}:00+05:30`;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : Date.parse("2026-12-05T23:59:00+05:30");
}

const DEFAULT_DEADLINE_MS = process.env.NEXT_PUBLIC_REGISTRATION_DEADLINE
  ? Date.parse(process.env.NEXT_PUBLIC_REGISTRATION_DEADLINE)
  : parseIstDateTimeMs(DEADLINE_DATE_ENV, DEADLINE_TIME_IST_ENV);

const DEFAULT_TIMER_START_MS = process.env.NEXT_PUBLIC_TIMER_START
  ? Date.parse(process.env.NEXT_PUBLIC_TIMER_START)
  : DEFAULT_DEADLINE_MS - ONE_HOUR_MS;

export interface RegistrationWindowState {
  isOpen: boolean;
  isClosed: boolean;
  isTimerActive: boolean;
  remainingMs: number;
  formattedRemaining: string;
  deadlineLabel: string;
}

/** Format an epoch timestamp as e.g. "5 Dec, 11:59 PM IST". */
export function formatIstDeadlineLabel(deadlineMs: number): string {
  if (!Number.isFinite(deadlineMs)) return "11:59 PM IST";
  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(deadlineMs));
  return `${formatted.replace(/\b(am|pm)\b/i, (m) => m.toUpperCase())} IST`;
}

/** Format milliseconds remaining as MM:SS (or HH:MM:SS if >= 1 hour). */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/** Compute current registration window status synchronously from a timestamp. */
export function getRegistrationWindowState(
  nowMs: number = Date.now(),
  flagOpen: boolean = MENTEE_REGISTRATION_OPEN,
  deadlineMs: number = DEFAULT_DEADLINE_MS,
  timerStartMs: number = DEFAULT_TIMER_START_MS
): RegistrationWindowState {
  const pastDeadline = Number.isFinite(deadlineMs) && nowMs >= deadlineMs;
  const isOpen = Boolean(flagOpen) && !pastDeadline;
  const remainingMs = Number.isFinite(deadlineMs) ? Math.max(0, deadlineMs - nowMs) : 0;
  const isTimerActive =
    isOpen && Number.isFinite(timerStartMs) && nowMs >= timerStartMs && nowMs < deadlineMs;

  return {
    isOpen,
    isClosed: !isOpen,
    isTimerActive,
    remainingMs,
    formattedRemaining: formatCountdown(remainingMs),
    deadlineLabel: formatIstDeadlineLabel(deadlineMs),
  };
}

/**
 * Live React hook tracking the final 1-hour countdown until the configured DATE / TIME_IST stop time.
 * Syncs with backend /api/config so server .env updates apply immediately even without a frontend rebuild.
 */
export function useRegistrationWindow(): RegistrationWindowState {
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [serverOpen, setServerOpen] = useState<boolean>(Boolean(MENTEE_REGISTRATION_OPEN && !MENTOR_SOP_RANKING));
  const [deadlineMs, setDeadlineMs] = useState<number>(DEFAULT_DEADLINE_MS);
  const [timerStartMs, setTimerStartMs] = useState<number>(DEFAULT_TIMER_START_MS);

  useEffect(() => {
    setNowMs(Date.now());
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    let active = true;
    const apiBase = String(API_URL || "").replace(/\/+$/, "");
    if (apiBase) {
      fetch(`${apiBase}/api/config`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!active || !data) return;
          if (typeof data.mentee_registration_open === "boolean") {
            setServerOpen(Boolean(MENTEE_REGISTRATION_OPEN) && !data.mentor_sop_ranking && data.mentee_registration_open);
          }
          if (data.mentee_registration_deadline) {
            const parsedDeadline = Date.parse(data.mentee_registration_deadline);
            if (Number.isFinite(parsedDeadline)) {
              setDeadlineMs(parsedDeadline);
              if (!data.mentee_registration_timer_start) {
                setTimerStartMs(parsedDeadline - ONE_HOUR_MS);
              }
            }
          }
          if (data.mentee_registration_timer_start) {
            const parsedStart = Date.parse(data.mentee_registration_timer_start);
            if (Number.isFinite(parsedStart)) {
              setTimerStartMs(parsedStart);
            }
          }
          if (data.server_time) {
            const parsedServerTime = Date.parse(data.server_time);
            if (Number.isFinite(parsedServerTime)) {
              setClockOffsetMs(parsedServerTime - Date.now());
            }
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  if (nowMs === null) {
    return {
      isOpen: Boolean(MENTEE_REGISTRATION_OPEN && !MENTOR_SOP_RANKING),
      isClosed: !MENTEE_REGISTRATION_OPEN || MENTOR_SOP_RANKING,
      isTimerActive: false,
      remainingMs: 0,
      formattedRemaining: "00:00",
      deadlineLabel: formatIstDeadlineLabel(deadlineMs),
    };
  }

  return getRegistrationWindowState(nowMs + clockOffsetMs, serverOpen, deadlineMs, timerStartMs);
}
