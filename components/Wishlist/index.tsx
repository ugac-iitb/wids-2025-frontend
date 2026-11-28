"use client";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import WishlistCard from "./wishListCard";
import { ProjectItem } from "@/types/projectitem";
import { API_URL, clientID, redirectURI, MENTEE_REGISTRATION_OPEN } from "@/lib/constants";
import { useRouter } from "next/navigation";
import { apiErrorMessage } from "@/lib/apiError";

const API = `${API_URL}`;
const authUrl = `https://gymkhana.iitb.ac.in/profiles/oauth/authorize/?client_id=${clientID}&response_type=code&scope=basic%20profile%20ldap%20program&redirect_uri=${encodeURIComponent(redirectURI)}&state=some_state`;

async function fetchJSON(url: string, opts: RequestInit = {}) {
  const token = localStorage.getItem("access_token") ?? "";
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
    "ngrok-skip-browser-warning": "true",
    ...(opts.headers || {}),
  };
  const res = await fetch(url, { ...opts, headers });
  const text = await res.text();
  if (!res.ok) throw new Error(apiErrorMessage(res.status, text, url));
  return JSON.parse(text);
}

const Wishlist = () => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [submittedProjects, setSubmittedProjects] = useState<ProjectItem[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (!token) throw new Error("Please log in to view your projects.");
        const me = await fetchJSON(`${API}/api/me`);
        if (!me?.authenticated) throw new Error("Session expired. Please log in again.");
        setIsLoggedIn(true);

        const prefData = await fetchJSON(`${API}/api/project/preferences`);
        if (prefData?.submitted) {
          const saved = Array.isArray(prefData.tiles) ? prefData.tiles : [];
          setSubmittedProjects(saved.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)));
          setSubmitted(true);
          return;
        }

        const wishlistData = await fetchJSON(`${API}/api/project/wishlist`);
        setProjects(Array.isArray(wishlistData?.tiles) ? wishlistData.tiles : []);
      } catch (err: any) {
        console.error("My Projects load error:", err);
        setError(err?.message || "Failed to load your projects.");
        setIsLoggedIn(Boolean(localStorage.getItem("access_token")));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleContinue = () => {
    if (!MENTEE_REGISTRATION_OPEN) {
      alert("Mentee registrations / preference submission are not currently open.");
      return;
    }
    if (projects.length === 0) {
      alert("Your basket is empty. Add projects before applying.");
      return;
    }
    router.push("/submission");
  };

  if (loading) {
    return <section className="flex min-h-screen items-center justify-center bg-[#090514] text-gray-300">Loading your projects…</section>;
  }

  if (!isLoggedIn) {
    return (
      <section className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#090514] via-[#140828] to-[#070210] px-6 pt-24 text-center text-white">
        <div className="max-w-lg rounded-2xl border border-pink-500/30 bg-[#120726]/80 p-8 shadow-[0_0_40px_rgba(236,72,153,0.2)]">
          <h2 className="mb-3 bg-gradient-to-r from-pink-300 via-fuchsia-300 to-purple-300 bg-clip-text text-3xl font-bold text-transparent">Log in to view My Projects</h2>
          <p className="mb-8 text-gray-300">Log in with IITB SSO to manage your basket and submit an application.</p>
          <a href={authUrl} className="rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-8 py-3 font-semibold text-white">Log in with IITB SSO</a>
        </div>
      </section>
    );
  }

  if (error) return <section className="min-h-screen bg-[#090514] px-6 py-32 text-center text-red-300">{error}</section>;

  if (submitted) {
    return (
      <section className="min-h-screen bg-[#090514] px-4 pb-16 pt-28 text-[#f1e8f8]">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="mb-3 bg-gradient-to-r from-emerald-300 to-green-400 bg-clip-text text-4xl font-extrabold text-transparent">Application submitted</h1>
          <p className="mb-10 text-gray-300">Your application is permanently locked. These are your submitted projects in priority order.</p>
          <div className="space-y-6 text-left">
            {submittedProjects.map((project, index) => (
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

  return (
    <section className="min-h-screen bg-gradient-to-b from-[#090514] via-[#140828] to-[#090514] px-4 pb-16 pt-28 text-[#f1e8f8] md:px-8">
      <div className="mx-auto max-w-c-1315">
        <div className="text-center">
          <h1 className="mb-3 bg-gradient-to-r from-pink-400 via-fuchsia-400 to-purple-400 bg-clip-text text-4xl font-extrabold text-transparent md:text-5xl">My Projects</h1>
          <p className="text-gray-300">Your basket is ordered by when projects were added. The first five will be used for your application.</p>
          {projects.length > 5 && <p className="mt-3 text-amber-300">Only the first five projects are included. Projects after rank 5 will not be submitted.</p>}
        </div>

        {projects.length === 0 ? (
          <p className="py-20 text-center text-gray-400">Your basket is empty. Browse Projects and add the ones you want to apply for.</p>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project, index) => (
              <div key={project.id} className={`overflow-hidden rounded-2xl border-2 ${index < 5 ? "border-emerald-400/50" : "border-zinc-700 opacity-70"}`}>
                <WishlistCard
                  project={project}
                  applicationRank={index < 5 ? index + 1 : undefined}
                  onRemove={() => setProjects((previous) => previous.filter((item) => item.id !== project.id))}
                />
              </div>
            ))}
          </div>
        )}

        {projects.length > 0 && (
          <div className="mt-12 flex justify-center">
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={handleContinue} className="rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-600 to-purple-600 px-8 py-3 text-lg font-semibold text-white shadow-[0_0_25px_rgba(236,72,153,0.4)]">
              Final Submission
            </motion.button>
          </div>
        )}
      </div>
    </section>
  );
};

export default Wishlist;
