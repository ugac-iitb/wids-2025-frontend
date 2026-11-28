"use client";

import React, { useEffect, useState } from "react";
import ProjectDetailsCard from "./ProjectDetailsCard";
import { ProjectItem } from "@/types/projectitem";
import { useRouter } from "next/navigation";
import { API_URL, MENTEE_REGISTRATION_OPEN } from "@/lib/constants";
import { getCatalogProject } from "@/lib/catalog";
import { apiErrorMessage } from "@/lib/apiError";

type ProjectDetailsPageProps = {
  projectId: string;
};

const API = API_URL.replace(/\/+$/, ""); // ensure no trailing slash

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
    (async () => {
      try {
        const record = getCatalogProject(Number(projectId));
        if (!record) throw new Error("Project not found.");
        const details = {
          id: record.id,
          project_title: record.project_name,
          project_description: record.project_description,
          project_domain_1: record.project_domains[0] || "",
          project_domain_2: record.project_domains[1] || "",
          project_type: record.project_category,
          difficulty: "",
          duration_weeks: record.project_duration_weeks,
          weekly_hours: "",
          number_of_mentees: record.number_of_mentees,
          pre_requisites: record.prerequisites,
          project_image: record.project_image_drive_link,
          project_image_drive_link: record.project_image_drive_link,
          mentor: { id: 0, name: record.mentor_name, email: record.mentor_ldap_mail, roll_no: null, is_mentor: true },
          is_wishlisted: false,
        } as unknown as ProjectItem;
        setProject(details);

        const token = localStorage.getItem("access_token");
        if (token) {
          try {
            const data = await fetchJSON(`${API}/api/get_project_details/${projectId}`);
            setProject({ ...details, is_wishlisted: Boolean(data.project?.is_wishlisted) });
          } catch (err) {
            console.error("Could not load basket status:", err);
          }
        }
      } catch (err: any) {
        console.error("Projects load error:", err);
        setError(err?.message || "Failed to fetch project details.");
      } finally {
        setLoading(false);
      }
    })();
  }, [projectId]);

  const handleWishlistToggle = async () => {
    if (!project) return;
    if (!MENTEE_REGISTRATION_OPEN) {
      alert("Mentee registrations / basket selection are not currently open.");
      return;
    }
    const token = localStorage.getItem("access_token");
    if (!token) {
      alert("Please log in with IITB SSO to add a project to your basket.");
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
