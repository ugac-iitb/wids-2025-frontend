"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { ArrowRight, HeartOff, Sparkles } from "lucide-react";
import DavBanner from "./DavBanner";
import {
  API_URL,
  clientID,
  redirectURI,
  MENTEE_REGISTRATION_OPEN,
} from "@/lib/constants";
import { apiErrorMessage } from "@/lib/apiError";

const API = API_URL.replace(/\/+$/, "");

const BEGINNER_PROJECT_ID = 109;
const ADVANCED_PROJECT_ID = 110;

const authUrl = `https://gymkhana.iitb.ac.in/profiles/oauth/authorize/?client_id=${clientID}&response_type=code&scope=basic%20profile%20ldap%20program&redirect_uri=${encodeURIComponent(
  redirectURI
)}&state=some_state`;

async function fetchJSON(url: string, opts: RequestInit = {}) {
  const token = localStorage.getItem("access_token") ?? "";
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
    "ngrok-skip-browser-warning": "true",
    ...(opts.headers || {}),
  };
  const res = await fetch(url, { ...opts, headers });
  const text = await res.text();
  const ct = res.headers.get("content-type") || "";

  if (!res.ok) {
    throw new Error(apiErrorMessage(res.status, text, url));
  }
  if (!ct.toLowerCase().includes("application/json")) {
    throw new Error(`Non-JSON response (${ct}) at ${url}\n${text.slice(0, 500)}`);
  }
  return JSON.parse(text);
}

const DiamondBulletList = ({
  items,
  accent = "violet",
}: {
  items: React.ReactNode[];
  accent?: "violet" | "pink";
}) => (
  <ul className="m-0 grid gap-2 p-0 list-none">
    {items.map((item, idx) => (
      <li
        key={idx}
        className="relative pl-[22px] text-[15px] leading-[1.55] text-[#ddd6f5]"
      >
        <span
          aria-hidden="true"
          className={`absolute left-1 top-[9px] h-[7px] w-[7px] rotate-45 rounded-[2px] ${
            accent === "pink" ? "bg-[#e05aa5]" : "bg-[#a68ce0]"
          }`}
        />
        {item}
      </li>
    ))}
  </ul>
);

const DAVProjectPage = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/projects");
    }
  };

  const renderBackButton = () => (
    <button
      type="button"
      onClick={handleBack}
      aria-label="Go back"
      title="Go back"
      className="fixed top-20 left-4 sm:top-24 sm:left-6 z-40 group flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full border border-pink-500/35 bg-[#140828]/90 text-pink-200 hover:text-white hover:border-pink-400 hover:bg-pink-600/30 backdrop-blur-md shadow-xl shadow-black/50 transition-all duration-300 hover:scale-110 active:scale-95"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-5 h-5 transition-transform duration-300 group-hover:-translate-x-0.5"
      >
        <path d="M19 12H5" />
        <path d="M12 19l-7-7 7-7" />
      </svg>
    </button>
  );

  const [wishlistedState, setWishlistedState] = useState<Record<number, boolean>>({
    [BEGINNER_PROJECT_ID]: false,
    [ADVANCED_PROJECT_ID]: false,
  });
  const [togglingId, setTogglingId] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        setIsLoggedIn(false);
        setLoading(false);
        return;
      }

      setIsLoggedIn(true);
      try {
        const [begRes, advRes] = await Promise.all([
          fetchJSON(`${API}/api/get_project_details/${BEGINNER_PROJECT_ID}`),
          fetchJSON(`${API}/api/get_project_details/${ADVANCED_PROJECT_ID}`),
        ]);

        setWishlistedState({
          [BEGINNER_PROJECT_ID]: Boolean(begRes?.project?.is_wishlisted),
          [ADVANCED_PROJECT_ID]: Boolean(advRes?.project?.is_wishlisted),
        });
      } catch (err: any) {
        console.error("Failed to load DAV WiDS tracks:", err);
        const msg = err?.message?.toLowerCase() || "";
        if (
          err?.message?.includes("401") ||
          err?.message?.includes("403") ||
          msg.includes("unauthorized") ||
          msg.includes("invalid_token") ||
          msg.includes("token_expired") ||
          msg.includes("authentication")
        ) {
          localStorage.removeItem("access_token");
          setIsLoggedIn(false);
        } else {
          setError(err?.message || "Failed to load DAV WiDS Project details.");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleToggleWishlist = async (projectId: number, trackName: string) => {
    if (togglingId !== null) return;
    if (!MENTEE_REGISTRATION_OPEN) {
      toast.error("Mentee registrations / wishlist selection are not currently open.");
      return;
    }

    const token = localStorage.getItem("access_token");
    if (!token) {
      toast.error("Please log in with IITB SSO to add this track to your wishlist.");
      return;
    }

    setTogglingId(projectId);
    try {
      const url = `${API}/api/project/${projectId}/wishlist`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      });

      const text = await res.text();
      if (!res.ok) {
        let errMessage = apiErrorMessage(res.status, text, url);
        try {
          const parsed = JSON.parse(text);
          if (parsed?.error === "application_locked") {
            errMessage =
              "Your final application has already been submitted and locked.";
          }
        } catch {}
        throw new Error(errMessage);
      }

      const data = JSON.parse(text);
      const nextState = Boolean(data.is_wishlisted);
      setWishlistedState((prev) => ({
        ...prev,
        [projectId]: nextState,
      }));

      if (nextState) {
        toast.success(
          `Added ${trackName} to your Wishlist! Arrange it among your 5 preferences on the Wishlist page.`
        );
      } else {
        toast.success(`Removed ${trackName} from your Wishlist.`);
      }
    } catch (err: any) {
      console.error("DAV wishlist toggle error:", err);
      toast.error(err?.message || "Failed to update wishlist. Please try again.");
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return (
      <section className="relative flex flex-col items-center justify-center min-h-screen bg-[#090514] text-[#E7E3E5]">
        {renderBackButton()}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <p className="text-lg text-gray-300 animate-pulse">
            Loading DAV WiDS Project, please wait...
          </p>
        </motion.div>
      </section>
    );
  }

  if (!isLoggedIn) {
    return (
      <section className="relative flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-[#090514] via-[#140828] to-[#070210] text-center px-6 pt-24 pb-16">
        {renderBackButton()}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="p-8 sm:p-10 rounded-2xl border border-pink-500/30 bg-[#120726]/80 backdrop-blur-xl max-w-lg shadow-[0_0_40px_rgba(236,72,153,0.2)]"
        >
          <div className="w-16 h-16 rounded-full bg-pink-500/10 border border-pink-500/30 flex items-center justify-center mx-auto mb-5 text-pink-400 shadow-[0_0_15px_rgba(236,72,153,0.3)]">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-pink-300 via-fuchsia-300 to-purple-300 bg-clip-text text-transparent mb-3">
            You&apos;re Not Logged In or Session Expired
          </h2>
          <p className="text-[#f1e8f8]/80 mb-8 leading-relaxed text-sm sm:text-base">
            Please log in with IITB SSO to explore DAV WiDS Project tracks
          </p>
          <a
            href={authUrl}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-8 py-3 text-white font-semibold hover:from-pink-400 hover:to-purple-500 transition shadow-[0_0_25px_rgba(236,72,153,0.4)] hover:scale-105 active:scale-95"
          >
            <span>Log in with IITB SSO</span>
            <ArrowRight className="w-4 h-4" />
          </a>
        </motion.div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="relative flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-[#090514] via-red-900/10 to-[#090514] text-center px-6 pt-24">
        {renderBackButton()}
        <div className="p-8 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md max-w-md shadow-lg">
          <h2 className="text-3xl font-semibold bg-gradient-to-r from-red-400 to-pink-500 bg-clip-text text-transparent mb-3">
            Something Went Wrong
          </h2>
          <p className="text-gray-300 mb-6">{error}</p>
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 rounded-full bg-pink-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-pink-500 transition"
          >
            Back to Projects
          </Link>
        </div>
      </section>
    );
  }

  const isBeginnerWishlisted = wishlistedState[BEGINNER_PROJECT_ID];
  const isAdvancedWishlisted = wishlistedState[ADVANCED_PROJECT_ID];

  return (
    <section className="min-h-screen px-4 md:px-8 lg:px-12 pt-28 pb-16 bg-gradient-to-b from-[#090514] via-[#140828] to-[#090514] relative overflow-hidden">
      {renderBackButton()}
      {/* Ambient glowing blurs matching site theme */}
      <div className="absolute inset-0 opacity-40 pointer-events-none">
        <div className="absolute top-10 left-10 w-96 h-96 bg-pink-600/20 rounded-full blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-purple-600/20 rounded-full blur-[140px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-[1280px]">
        {/* Breadcrumbs */}
        <div className="mb-3 text-sm text-[#b3a9d6]">
          <Link href="/projects" className="hover:text-[#f07bbd] transition-colors">
            Projects
          </Link>{" "}
          <span className="mx-1.5 text-[#8a80b0]">/</span>{" "}
          <span className="text-[#f4f1ff]">DAV WiDS Project</span>
        </div>

        {/* Hero Banner */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <DavBanner variant="hero" />
        </motion.div>

        {/* Tracks Grid */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* ================= BEGINNER TRACK ================= */}
          <motion.article
            id="beginner"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="relative overflow-hidden rounded-[20px] border-2 border-[#a68ce0] bg-[#1c1636] p-5 sm:p-7 flex flex-col gap-5 shadow-2xl"
          >
            {/* Top accent wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-40"
              style={{
                background:
                  "linear-gradient(180deg, rgba(166, 140, 224, 0.22), transparent)",
              }}
            />

            <div className="relative flex flex-col flex-1 gap-5">
              {/* Badge Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-[10px] bg-[#7c62c9] px-4 py-2 text-base sm:text-[17px] font-extrabold uppercase tracking-[1.5px] text-white shadow-[0_8px_24px_-8px_rgba(166,140,224,0.8)]">
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 3l9 9-9 9-9-9z" />
                  </svg>
                  Beginner Track
                </span>
                <span className="whitespace-nowrap rounded-full border border-[rgba(190,160,255,0.2)] bg-[#231b42] px-3 py-1.5 text-[13px] font-medium text-[#f4f1ff]">
                  4 weeks
                </span>
              </div>

              {/* Header + Image */}
              <div className="flex flex-col-reverse sm:flex-row items-start justify-between gap-4 sm:gap-5">
                <div>
                  <h2 className="mt-1 text-2xl sm:text-[26px] font-extrabold leading-[1.2] text-[#f4f1ff]">
                    ML Odyssey
                  </h2>
                  <p className="mt-1.5 text-[15px] italic text-[#e4dbff]">
                    Mission: save ChaiCart. Weapon: ML. Failure: not an option.
                  </p>
                </div>
                <img
                  src="/WiDS/images/dav/ml-odyssey.webp"
                  alt="ML Odyssey: a glowing path past walls and models to a chai cup"
                  className="w-[120px] h-[120px] flex-none rounded-xl border border-[rgba(190,160,255,0.2)] object-cover"
                />
              </div>

              {/* About the project */}
              <div className="space-y-2.5">
                <h3 className="text-[13px] font-bold uppercase tracking-[1px] text-[#a68ce0]">
                  About the project
                </h3>
                <p className="text-[15px] leading-[1.55] text-[#ddd6f5]">
                  ChaiCart, a quick-commerce startup delivering chai, snacks and
                  stationery to hostels, is in trouble. Deliveries run late,
                  subscribers are leaving, nobody knows who the customers are,
                  fraud is creeping in and the menu combos don&apos;t sell. You join
                  as its first data scientist.
                </p>
                <p className="text-[15px] leading-[1.55] text-[#ddd6f5]">
                  The odyssey is built like a game:
                </p>
                <DiamondBulletList
                  accent="violet"
                  items={[
                    <>
                      <b className="text-[#f4f1ff]">Worlds:</b> Regression,
                      Classification, Ensembles, Clustering &amp; PCA, and
                      Representation &amp; Rules
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Algorithms:</b> about 25
                      classical ML algorithms, from Linear Regression to XGBoost,
                      k-Means, Autoencoders and FP-Growth
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Levels:</b> each Level
                      teaches one algorithm
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Hit the Wall:</b> a short
                      experiment where that algorithm visibly fails on
                      ChaiCart&apos;s data, and the reason it fails unlocks the next
                      Level
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Boss Fight:</b> each World
                      ends with one on a real public dataset, scored on a class
                      leaderboard
                    </>,
                  ]}
                />
                <p className="text-[15px] leading-[1.55] text-[#ddd6f5]">
                  The goal is understanding, not leaderboard rank. You leave
                  knowing when to use each algorithm and when it breaks.
                </p>
              </div>

              {/* Who can join */}
              <div className="space-y-2">
                <h3 className="text-[13px] font-bold uppercase tracking-[1px] text-[#a68ce0]">
                  Who can join
                </h3>
                <DiamondBulletList
                  accent="violet"
                  items={["Open to all UG students, no selections"]}
                />
              </div>

              {/* What to pack */}
              <div className="space-y-2">
                <h3 className="text-[13px] font-bold uppercase tracking-[1px] text-[#a68ce0]">
                  What to pack
                </h3>
                <DiamondBulletList
                  accent="violet"
                  items={[
                    <>
                      <b className="text-[#f4f1ff]">Curiosity:</b> the one real
                      requirement
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Python:</b> basic loops,
                      functions and lists, or the willingness to learn them in the
                      first two days
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Maths:</b> JEE level is enough
                      (mean, variance, slope, vectors)
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Gear:</b> any laptop, or free
                      Google Colab / Kaggle
                    </>,
                  ]}
                />
              </div>

              {/* What you bring home */}
              <div className="space-y-2">
                <h3 className="text-[13px] font-bold uppercase tracking-[1px] text-[#a68ce0]">
                  What you bring home
                </h3>
                <DiamondBulletList
                  accent="violet"
                  items={[
                    "A notebook for every Level, each ending with its own Hit the Wall experiment",
                    "Five ChaiCart models built and evaluated: a delivery-time predictor, a churn and review-mood classifier, a customer segmentation, a fraud detector and frequently-bought-together rules",
                    "Boss Fight results on real datasets, with rematch scores showing how ensembles beat your earlier models",
                    "Your own Algorithm Codex: one card per algorithm covering when to use it, the key settings and how it fails",
                  ]}
                />
              </div>

              {/* Track Footer */}
              <div className="mt-auto pt-4 border-t border-[rgba(190,160,255,0.18)] flex flex-wrap items-center justify-between gap-3">
                {isBeginnerWishlisted ? (
                  <Link
                    href="/wishlist"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#c5b3f3] hover:text-white underline underline-offset-4 transition"
                  >
                    <Sparkles size={14} />
                    <span>Rank in Wishlist (Top 5 Preferences) →</span>
                  </Link>
                ) : (
                  <span className="text-xs text-[#b3a9d6]">
                    Counts as 1 of your 5 Wishlist preferences
                  </span>
                )}

                <button
                  type="button"
                  disabled={togglingId === BEGINNER_PROJECT_ID}
                  onClick={() =>
                    handleToggleWishlist(
                      BEGINNER_PROJECT_ID,
                      "Beginner Track (ML Odyssey)"
                    )
                  }
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-[15px] font-bold transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed ${
                    isBeginnerWishlisted
                      ? "bg-red-950/60 hover:bg-red-900/70 text-red-200 border border-red-400/50"
                      : "bg-[#e05aa5] hover:bg-[#f07bbd] text-white hover:-translate-y-0.5 shadow-lg shadow-[#e05aa5]/25"
                  }`}
                >
                  {togglingId === BEGINNER_PROJECT_ID ? (
                    <span>Updating...</span>
                  ) : isBeginnerWishlisted ? (
                    <>
                      <HeartOff size={16} />
                      <span>Remove from Wishlist</span>
                    </>
                  ) : (
                    <>
                      <span>Add to Wishlist</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.article>

          {/* ================= ADVANCED TRACK ================= */}
          <motion.article
            id="advanced"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18 }}
            className="relative overflow-hidden rounded-[20px] border-2 border-[#e05aa5] bg-[#1c1636] p-5 sm:p-7 flex flex-col gap-5 shadow-2xl"
          >
            {/* Top accent wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-40"
              style={{
                background:
                  "linear-gradient(180deg, rgba(224, 90, 165, 0.22), transparent)",
              }}
            />

            <div className="relative flex flex-col flex-1 gap-5">
              {/* Badge Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-[10px] bg-[#e05aa5] px-4 py-2 text-base sm:text-[17px] font-extrabold uppercase tracking-[1.5px] text-white shadow-[0_8px_24px_-8px_rgba(224,90,165,0.9)]">
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 16.5 5.5 21l2-7.5L2 9h7z" />
                  </svg>
                  Advanced Track
                </span>
                <span className="whitespace-nowrap rounded-full border border-[rgba(190,160,255,0.2)] bg-[#231b42] px-3 py-1.5 text-[13px] font-medium text-[#f4f1ff]">
                  4 weeks
                </span>
              </div>

              {/* Header + Image */}
              <div className="flex flex-col-reverse sm:flex-row items-start justify-between gap-4 sm:gap-5">
                <div>
                  <h2 className="mt-1 text-2xl sm:text-[26px] font-extrabold leading-[1.2] text-[#f4f1ff]">
                    Build Your Own DSA Tutor
                  </h2>
                  <p className="mt-1.5 text-[15px] italic text-[#e4dbff]">
                    It doesn&apos;t just guess your bug. It runs your code and proves it.
                  </p>
                </div>
                <img
                  src="/WiDS/images/dav/dsa-tutor.webp"
                  alt="DSA Tutor: a robot inspecting buggy code with a magnifier"
                  className="w-[120px] h-[120px] flex-none rounded-xl border border-[rgba(190,160,255,0.2)] object-cover"
                />
              </div>

              {/* About the project */}
              <div className="space-y-2.5">
                <h3 className="text-[13px] font-bold uppercase tracking-[1px] text-[#f07bbd]">
                  About the project
                </h3>
                <p className="text-[15px] leading-[1.55] text-[#ddd6f5]">
                  A student types: &ldquo;My code fails on test 7, why?&rdquo; Most AI
                  tools would guess. Yours runs the code, writes a brute-force
                  reference and a random test generator, and replies: &ldquo;Your
                  code fails on [3, 1, 3].&rdquo;
                </p>
                <p className="text-[15px] leading-[1.55] text-[#ddd6f5]">
                  You build an agentic AI tutor from scratch, with no ready-made
                  frameworks:
                </p>
                <DiamondBulletList
                  accent="pink"
                  items={[
                    <>
                      <b className="text-[#f4f1ff]">Router:</b> sorts each doubt as
                      concept, debugging, approach, complexity or comparison, first
                      with an LLM prompt and then with a small classifier you train
                      and compare against it
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Knowledge base:</b> RAG built by
                      hand, with concept-aware chunking, hybrid BM25 + embedding
                      retrieval, a reranker and cited answers
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Code tools:</b> a secure
                      sandbox, a stress tester that finds the smallest
                      counterexample, a complexity checker that measures how
                      runtime grows, and a step-by-step tracer
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Agent loop:</b> a ReAct-style
                      think → act → observe loop with one rule: never claim a bug
                      without running the code
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Pedagogy:</b> a 4-level hint
                      ladder, a leak guard that stops it giving away solutions too
                      early, and memory of each student&apos;s weak topics
                    </>,
                  ]}
                />
                <p className="text-[15px] leading-[1.55] text-[#ddd6f5]">
                  Then you evaluate it like a research system. You build your own
                  benchmark of 100+ bug-injected solutions and conceptual
                  questions, measure hallucination rate, cost and latency, and run
                  ablations: plain LLM vs RAG vs tools vs the full system.
                </p>
              </div>

              {/* Who can join */}
              <div className="space-y-2">
                <h3 className="text-[13px] font-bold uppercase tracking-[1px] text-[#f07bbd]">
                  Who can join
                </h3>
                <DiamondBulletList
                  accent="pink"
                  items={[
                    "Open to all UG students",
                    "Selection is based on your Statement of Purpose (SOP). Share one DSA problem you personally got stuck on and how you worked through it. Name the specific problem and what went wrong for you. Generic issues won't count",
                    "Write it yourself. SOPs found to be AI-generated will be disqualified",
                  ]}
                />
              </div>

              {/* What you need */}
              <div className="space-y-2">
                <h3 className="text-[13px] font-bold uppercase tracking-[1px] text-[#f07bbd]">
                  What you need
                </h3>
                <DiamondBulletList
                  accent="pink"
                  items={[
                    <>
                      <b className="text-[#f4f1ff]">Python:</b> basic knowledge
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">DSA:</b> basic knowledge
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">AI:</b> basic knowledge of AI
                      terms like API calls and embeddings
                    </>,
                    <>
                      <b className="text-[#f4f1ff]">Curiosity:</b> the most
                      important one, a real curiosity to learn
                    </>,
                  ]}
                />
              </div>

              {/* What you bring home */}
              <div className="space-y-2">
                <h3 className="text-[13px] font-bold uppercase tracking-[1px] text-[#f07bbd]">
                  What you bring home
                </h3>
                <DiamondBulletList
                  accent="pink"
                  items={[
                    "A working agentic tutor with hybrid RAG, code tools and hint guardrails",
                    "Your own benchmark dataset of buggy solutions, concept questions and complexity cases",
                    "An ablation study showing what each component adds",
                    "A 5-page research-style report and a live demo",
                  ]}
                />
              </div>

              {/* Track Footer */}
              <div className="mt-auto pt-4 border-t border-[rgba(190,160,255,0.18)] flex flex-wrap items-center justify-between gap-3">
                {isAdvancedWishlisted ? (
                  <Link
                    href="/wishlist"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#f07bbd] hover:text-white underline underline-offset-4 transition"
                  >
                    <Sparkles size={14} />
                    <span>Rank &amp; Write SOP in Wishlist →</span>
                  </Link>
                ) : (
                  <span className="text-xs text-[#b3a9d6]">
                    Counts as 1 of your 5 Wishlist preferences
                  </span>
                )}

                <button
                  type="button"
                  disabled={togglingId === ADVANCED_PROJECT_ID}
                  onClick={() =>
                    handleToggleWishlist(
                      ADVANCED_PROJECT_ID,
                      "Advanced Track (Build Your Own DSA Tutor)"
                    )
                  }
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-6 py-3 text-[15px] font-bold transition-all duration-150 disabled:opacity-60 disabled:cursor-not-allowed ${
                    isAdvancedWishlisted
                      ? "bg-red-950/60 hover:bg-red-900/70 text-red-200 border border-red-400/50"
                      : "bg-[#e05aa5] hover:bg-[#f07bbd] text-white hover:-translate-y-0.5 shadow-lg shadow-[#e05aa5]/25"
                  }`}
                >
                  {togglingId === ADVANCED_PROJECT_ID ? (
                    <span>Updating...</span>
                  ) : isAdvancedWishlisted ? (
                    <>
                      <HeartOff size={16} />
                      <span>Remove from Wishlist</span>
                    </>
                  ) : (
                    <>
                      <span>Add to Wishlist</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.article>
        </div>
      </div>
    </section>
  );
};

export default DAVProjectPage;
