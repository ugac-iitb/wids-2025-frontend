"use client";
import React, { useCallback, useEffect, useState } from "react";
import { Reorder, motion } from "framer-motion";
import SubmissionCard from "./submissionCard";
import { ProjectItem } from "@/types/projectitem";
import { API_URL } from "@/lib/constants";
import { apiErrorMessage } from "@/lib/apiError";
import { buildApiHeaders, submitPreferences } from "@/lib/preferences";
import {
  REGISTRATION_CLOSED_MESSAGE,
  useRegistrationWindow,
} from "@/lib/registrationWindow";
import {
  RegistrationClosedNotice,
  RegistrationCountdownBanner,
} from "@/components/Wishlist/RegistrationStatusNotice";

const API = `${API_URL}`;

async function fetchJSON(url: string, opts: RequestInit = {}) {
  const token = localStorage.getItem("access_token") ?? "";
  const headers = buildApiHeaders(token, opts.headers);
  const res = await fetch(url, { ...opts, headers });
  const text = await res.text();
  if (!res.ok) throw new Error(apiErrorMessage(res.status, text, url));
  return text ? JSON.parse(text) : {};
}

const SubmissionList = () => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const regWindow = useRegistrationWindow();

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) throw new Error("Please log in to submit an application.");
        const me = await fetchJSON(`${API}/api/me`);
        if (!me?.authenticated) throw new Error("Session expired. Please log in again.");
        setIsLoggedIn(true);

        const prefData = await fetchJSON(`${API}/api/project/preferences`);
        if (prefData?.submitted) {
          const saved = Array.isArray(prefData.tiles) ? prefData.tiles : [];
          setProjects(saved.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)));
          setSubmitted(true);
          return;
        }

        const wishlistData = await fetchJSON(`${API}/api/project/wishlist`);
        const basket = Array.isArray(wishlistData?.tiles) ? wishlistData.tiles : [];
        setProjects(basket.slice(0, 5));
      } catch (err: any) {
        console.error("Application load error:", err);
        setError(err?.message || "Failed to load your application.");
        setIsLoggedIn(Boolean(localStorage.getItem("access_token")));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleSopChange = (projectId: number, sop: string) => {
    setProjects((previous) => previous.map((project) => project.id === projectId ? { ...project, sop } : project));
  };

  const handleSubmit = useCallback(async () => {
    if (submitted || submitting) return;
    if (regWindow.isClosed) {
      alert(REGISTRATION_CLOSED_MESSAGE);
      return;
    }
    if (projects.length === 0) {
      alert("Your wishlist is empty. Add projects before applying.");
      return;
    }
    if (projects.some((project) => !project.sop?.trim())) {
      alert("Please write a separate SOP for every project before submitting.");
      return;
    }
    if (!window.confirm("Once submitted, this application is final. You will not be able to change your project choices, ranking, or SOPs. Continue?")) return;

    setSubmitting(true);
    try {
      const token = localStorage.getItem("access_token") ?? "";
      await submitPreferences(
        token,
        projects.map((project) => ({ project_id: project.id, sop: project.sop }))
      );
      setSubmitted(true);
    } catch (err: any) {
      console.error("Application submission failed:", err);
      alert(err?.message?.includes("application_locked")
        ? "An application has already been submitted and is permanently locked."
        : "Application submission failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }, [projects, regWindow.isClosed, submitted, submitting]);

  if (loading) return <div className="flex min-h-screen items-center justify-center text-gray-400">Loading your application…</div>;

  if (!isLoggedIn) return <div className="min-h-screen py-32 text-center text-gray-400">Please log in to prepare your application.</div>;

  if (error) return <div className="min-h-screen px-6 py-32 text-center text-red-300">{error}</div>;

  if (projects.length === 0) return <div className="min-h-screen px-6 py-32 text-center text-gray-400">Your wishlist is empty. Add projects before preparing an application.</div>;

  if (submitted) {
    return (
      <section className="min-h-screen bg-[#090514] px-4 pb-16 pt-28 text-[#f1e8f8]">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="mb-3 text-4xl font-extrabold text-emerald-300">Application submitted</h1>
          <p className="mb-10 text-gray-300">Your application is permanently locked. These are your submitted projects in priority order.</p>
          <div className="space-y-6 text-left">
            {projects.map((project, index) => (
              <article key={project.id} className="rounded-2xl border border-zinc-700 bg-zinc-900/60 p-6">
                <h2 className="mb-2 text-xl font-semibold text-white">{index + 1}. {project.project_title}</h2>
                <p className="mb-4 text-gray-300">{project.project_description}</p>
                <div className="mb-4 space-y-1 text-sm text-gray-400">
                  {project.mentor_name && <p><span className="text-gray-200">Mentor:</span> {project.mentor_name}</p>}
                  {project.mentor_ldap_email && <p><span className="text-gray-200">Mentor LDAP email:</span> {project.mentor_ldap_email}</p>}
                  <p><span className="text-gray-200">Domains:</span> {[project.project_domain_1, project.project_domain_2].filter(Boolean).join(", ") || "Not specified"}</p>
                  <p><span className="text-gray-200">Category:</span> {project.project_type || "Not specified"}</p>
                  {project.project_duration && <p><span className="text-gray-200">Duration:</span> {project.project_duration.toLowerCase().includes("week") ? project.project_duration : `${project.project_duration} weeks`}</p>}
                  {project.number_of_mentees != null && <p><span className="text-gray-200">Number of mentees:</span> {project.number_of_mentees}</p>}
                  {project.prerequisites && <p><span className="text-gray-200">Prerequisites:</span> {project.prerequisites}</p>}
                  {project.project_image && <a className="inline-block text-purple-300 underline" href={project.project_image} target="_blank" rel="noreferrer">Open project image</a>}
                </div>
                <p className="whitespace-pre-wrap rounded-xl bg-black/20 p-4 text-sm text-gray-200"><strong className="text-purple-300">Your SOP</strong><br />{project.sop}</p>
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

  return (
    <section className="min-h-screen bg-gradient-to-b from-[#090514] via-purple-900/10 to-[#090514] px-4 pb-16 pt-20 text-[#f1e8f8]">
      <div className="mx-auto max-w-c-1315 px-4 md:px-8">
        {regWindow.isTimerActive && (
          <div className="mb-8 pt-6">
            <RegistrationCountdownBanner
              formattedRemaining={regWindow.formattedRemaining}
              deadlineLabel={regWindow.deadlineLabel}
            />
          </div>
        )}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <h1 className="mb-4 bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-4xl font-bold text-transparent md:text-5xl">Your WiDS Application</h1>
          <p className="text-gray-300">These are the first five projects in your wishlist. Write a separate SOP for each, then drag the cards to set your priority order.</p>
        </motion.div>

        <Reorder.Group axis="y" values={projects} onReorder={setProjects} className="mx-auto mt-10 flex max-w-5xl flex-col gap-8">
          {projects.map((project, index) => (
            <Reorder.Item key={project.id} value={project} whileDrag={{ scale: 1.02 }} className="flex items-start gap-4">
              <div className="mt-2 shrink-0 text-2xl font-bold text-purple-300">{index + 1}.</div>
              <div className="flex-1">
                <SubmissionCard project={project} onSopChange={(sop) => handleSopChange(project.id, sop)} />
              </div>
            </Reorder.Item>
          ))}
        </Reorder.Group>

        <div className="mt-12 flex justify-center">
          <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={handleSubmit} disabled={submitting} className="rounded-full bg-gradient-to-r from-blue-500 to-purple-600 px-10 py-3 text-lg font-semibold text-white shadow-lg disabled:cursor-wait disabled:opacity-60">
            {submitting ? "Submitting…" : "Submit"}
          </motion.button>
        </div>
      </div>
    </section>
  );
};

export default SubmissionList;
