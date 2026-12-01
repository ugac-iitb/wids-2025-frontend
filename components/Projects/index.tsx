"use client";
import React, { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import ProjectCard from "./projectcard";
import DavBanner from "@/components/DAVProject/DavBanner";
import { ProjectItem } from "@/types/projectitem";
import { API_URL, clientID, redirectURI } from "@/lib/constants";
import { apiErrorMessage } from "@/lib/apiError";
import { Search } from "lucide-react";

const DAV_PROJECT_IDS = new Set([109, 110]);

const API = `${API_URL}`;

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

const Project = () => {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [selectedDomain, setSelectedDomain] = useState("All");
  const [selectedType, setSelectedType] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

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
        const data = await fetchJSON(`${API}/api/project`);
        setProjects(data.items || []);
      } catch (err: any) {
        console.error("Could not load projects:", err);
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
          setError(err?.message || "Failed to load projects.");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const regularProjects = useMemo(() => {
    return projects.filter((p) => !DAV_PROJECT_IDS.has(p.id));
  }, [projects]);

  const domainOptions = useMemo(() => {
    const set = new Set<string>();
    regularProjects.forEach((p) => {
      if (p.project_domain_1) set.add(p.project_domain_1);
      if (p.project_domain_2) set.add(p.project_domain_2);
    });
    return ["All", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
  }, [regularProjects]);

  const typeOptions = useMemo(() => {
    return ["All", "Collaborative Project", "Guided Project"];
  }, []);

  const filteredProjects = useMemo(() => {
    const normalize = (val: string | undefined) => (val || "").trim().toLowerCase();
    const query = normalize(searchQuery);

    const matchesTypeFn = (p: ProjectItem) => {
      if (selectedType === "All") return true;
      const dataType = normalize(p.project_type);
      if (normalize(selectedType) === "collaborative project") {
        return dataType.includes("collaborative");
      }
      if (normalize(selectedType) === "guided project") {
        return dataType.includes("guided") || dataType.includes("teaching");
      }
      return true;
    };

    return regularProjects.filter((p) => {
      const matchesDomain =
        selectedDomain === "All" ||
        p.project_domain_1 === selectedDomain ||
        p.project_domain_2 === selectedDomain;

      const title = normalize(p.project_title);
      const mentorName = normalize(p.mentor?.name);
      const mentorEmail = normalize(p.mentor?.email);

      const matchesSearch =
        !query ||
        title.includes(query) ||
        mentorName.includes(query) ||
        mentorEmail.includes(query);

      return matchesDomain && matchesSearch && matchesTypeFn(p);
    });
  }, [regularProjects, selectedDomain, selectedType, searchQuery]);

  const clearFilters = () => {
    setSelectedDomain("All");
    setSelectedType("All");
    setSearchQuery("");
  };

  if (loading) {
    return (
      <section className="flex flex-col items-center justify-center min-h-screen bg-[#1A141C] text-[#E7E3E5]">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <p className="text-lg text-gray-300 animate-pulse">
            Loading projects, please wait...
          </p>
        </motion.div>
      </section>
    );
  }

  // 🟣 CASE 1: User not logged in
  if (!isLoggedIn) {
    return (
      <section className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-[#090514] via-[#140828] to-[#070210] text-center px-6 pt-24 pb-16">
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
            You're Not Logged In or Session Expired
          </h2>
          <p className="text-[#f1e8f8]/80 mb-8 leading-relaxed text-sm sm:text-base">
            Please log in to view and explore WiDS projects
          </p>
          <a
            href={authUrl}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-8 py-3 text-white font-semibold hover:from-pink-400 hover:to-purple-500 transition shadow-[0_0_25px_rgba(236,72,153,0.4)] hover:scale-105 active:scale-95"
          >
            <span>Log in with IITB SSO</span>
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M14 5l7 7m0 0l-7 7m7-7H3"
              />
            </svg>
          </a>
        </motion.div>
      </section>
    );
  }

  // 🔴 CASE 2: Error occurred (e.g. network, server)
  if (error) {
    return (
      <section className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-[#1A141C] via-red-900/10 to-[#1A141C] text-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="p-8 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md max-w-md shadow-lg"
        >
          <h2 className="text-3xl font-semibold bg-gradient-to-r from-red-400 to-pink-500 bg-clip-text text-transparent mb-3">
            Something Went Wrong
          </h2>
          <p className="text-gray-300 mb-6">
            We couldn't load your projects right now. Please refresh the page
            or try again later.
          </p>
        </motion.div>
      </section>
    );
  }


  return (
    <section className="px-4 md:px-8 lg:px-12 pt-28 pb-14 bg-gradient-to-b from-[#090514] via-[#140828] to-[#090514] relative overflow-hidden">
      <div className="absolute inset-0 opacity-40 pointer-events-none">
        <div className="absolute top-10 left-10 w-96 h-96 bg-pink-600/20 rounded-full blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-purple-600/20 rounded-full blur-[140px]" />
      </div>

      <div className="relative z-10 mx-auto max-w-c-1315 px-4 md:px-8 py-4 xl:px-0">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <h2 className="text-4xl md:text-5xl font-extrabold mb-4 pb-2 bg-gradient-to-r from-pink-400 via-fuchsia-400 to-purple-400 text-transparent bg-clip-text drop-shadow-[0_0_25px_rgba(236,72,153,0.35)]">
            Projects
          </h2>
          <p className="text-lg text-gray-300 max-w-3xl mx-auto">
            View and explore projects for Winter in Data Science 2026
          </p>
        </motion.div>

        {/* DAV WiDS Featured Project Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mt-8"
        >
          <DavBanner variant="card" />
        </motion.div>

        {/* Search & Filters */}
        <div className="mt-8 flex flex-col gap-4 items-center w-full max-w-3xl mx-auto">
          {/* Search Bar for Project Title & Mentor Name */}
          <div className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects by project title or mentor name..."
              className="w-full min-h-[44px] rounded-xl bg-[#140828] border border-pink-500/30 text-pink-100 placeholder-pink-300/40 px-4 py-2 pl-11 text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-pink-500/50 shadow-inner transition"
            />
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-pink-400/70 pointer-events-none" />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-pink-400/70 hover:text-pink-200 text-xs px-2 py-0.5 rounded-lg bg-pink-500/10 hover:bg-pink-500/20 transition"
              >
                Clear
              </button>
            )}
          </div>

          {/* Domain & Type Selectors */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full">
            <div className="flex items-center gap-2 flex-1">
              <label className="text-sm text-pink-200 font-medium whitespace-nowrap">Domain</label>
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#140828] border border-pink-500/25 text-pink-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
              >
                {domainOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#140828] text-pink-100">
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 flex-1">
              <label className="text-sm text-pink-200 font-medium whitespace-nowrap">Type</label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#140828] border border-pink-500/25 text-pink-100 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500/40"
              >
                {typeOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#140828] text-pink-100">
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {(selectedDomain !== "All" || selectedType !== "All" || searchQuery) && (
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm rounded-xl border border-pink-500/30 text-pink-200 hover:bg-pink-500/15 transition whitespace-nowrap"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="relative z-10 mx-auto mt-10 max-w-c-1280 px-4 md:px-8 xl:px-0">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          viewport={{ once: true }}
          className="grid grid-cols-1 gap-y-10 gap-x-8 sm:grid-cols-2 lg:grid-cols-3"
        >
          {filteredProjects.length === 0 ? (
            <p className="text-gray-300 text-center col-span-full text-base sm:text-lg py-8">
              {regularProjects.length === 0
                ? "Mentee registrations for projects will begin from 27th November"
                : "No projects match your filters."}
            </p>
          ) : (
            filteredProjects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default Project;
