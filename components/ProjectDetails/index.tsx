"use client";

import React, { useEffect, useState } from "react";
import ProjectDetailsCard from "./ProjectDetailsCard";
import { ProjectItem } from "@/types/projectitem";
import { useRouter } from "next/navigation";
import { API_URL, clientID, redirectURI, MENTEE_REGISTRATION_OPEN } from "@/lib/constants";
import { apiErrorMessage } from "@/lib/apiError";

type ProjectDetailsPageProps = {
  projectId: string;
};

const API = API_URL.replace(/\/+$/, ""); // ensure no trailing slash

const authUrl = `https://gymkhana.iitb.ac.in/profiles/oauth/authorize/?client_id=${clientID}&response_type=code&scope=basic%20profile%20ldap%20program&redirect_uri=${encodeURIComponent(
  redirectURI
)}&state=some_state`;

const ProjectDetailsPage = ({ projectId }: ProjectDetailsPageProps) => {
  const router = useRouter();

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

  const [project, setProject] = useState<ProjectItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(true);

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

    if (!res.ok) throw new Error(apiErrorMessage(res.status, text, url));
    if (!ct.toLowerCase().includes("application/json"))
      throw new Error(`Non-JSON response (${ct}) at ${url}\n${text.slice(0, 500)}`);

    return JSON.parse(text);
  }

  useEffect(() => {
    if (projectId === "109") {
      router.replace("/DAV-project#beginner");
      return;
    }
    if (projectId === "110") {
      router.replace("/DAV-project#advanced");
      return;
    }
    (async () => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        setIsLoggedIn(false);
        setLoading(false);
        return;
      }

      setIsLoggedIn(true);
      try {
        const data = await fetchJSON(`${API}/api/get_project_details/${projectId}`);
        if (data.ok && data.project) {
          setProject(data.project);
        } else {
          throw new Error("Project not found.");
        }
      } catch (err: any) {
        console.error("Projects load error:", err);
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
          setError(err?.message || "Failed to fetch project details.");
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [projectId, router]);

  const handleWishlistToggle = async () => {
    if (!project) return;
    if (!MENTEE_REGISTRATION_OPEN) {
      alert("Mentee registrations / wishlist selection are not currently open.");
      return;
    }
    const token = localStorage.getItem("access_token");
    if (!token) {
      alert("Please log in with IITB SSO to add a project to your wishlist.");
      return;
    }

    try {
      const res = await fetch(`${API}/api/project/${project.id}/wishlist`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "ngrok-skip-browser-warning": "true",
        },
      });

      if (!res.ok) {
        const details = await res.text();
        throw new Error(apiErrorMessage(res.status, details, `${API}/api/project/${project.id}/wishlist`));
      }
      const result = await res.json();

      // ✅ Update state to reflect new wishlist status
      setProject((prev) => (prev ? { ...prev, is_wishlisted: result.is_wishlisted } : prev));
    } catch (err) {
      console.error("Wishlist toggle failed:", err);
      alert(err instanceof Error ? err.message : "Failed to update wishlist. Please try again.");
    }
  };

  if (loading)
    return (
      <div className="relative w-full">
        {renderBackButton()}
        <div className="text-center text-gray-400 mt-10">Loading project details...</div>
      </div>
    );

  if (!isLoggedIn) {
    return (
      <div className="relative w-full flex flex-col items-center justify-center min-h-[60vh] text-center px-4 pt-16 pb-12">
        {renderBackButton()}
        <div className="p-8 sm:p-10 rounded-2xl border border-pink-500/30 bg-[#120726]/80 backdrop-blur-xl max-w-lg shadow-[0_0_40px_rgba(236,72,153,0.2)]">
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
            Authentication Required
          </h2>
          <p className="text-[#f1e8f8]/80 mb-8 leading-relaxed text-sm sm:text-base">
            Please log in with IITB SSO to view project details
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
        </div>
      </div>
    );
  }

  if (error)
    return (
      <div className="relative w-full">
        {renderBackButton()}
        <div className="text-red-400 text-center mt-10">
          <h2 className="text-2xl font-semibold mb-3">Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );

  if (!project)
    return (
      <div className="relative w-full">
        {renderBackButton()}
        <div className="text-gray-400 text-center mt-10">
          <h2 className="text-2xl font-semibold mb-3">Project Not Found</h2>
          <p>This is the project ID received: {projectId}</p>
          <p>Please check the project ID or return to the Projects page.</p>
        </div>
      </div>
    );

  return (
    <div className="w-full flex flex-col items-start">
      {/* Fixed Far Top-Left Back Arrow Button (Impervious to scrolling) */}
      {renderBackButton()}

      <ProjectDetailsCard
        project={project}
        onWishlistToggle={handleWishlistToggle}
      />
    </div>
  );
};

export default ProjectDetailsPage;
