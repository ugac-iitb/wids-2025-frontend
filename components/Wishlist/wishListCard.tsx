"use client";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { ProjectItem } from "@/types/projectitem";
import { useState, useEffect } from "react";
import { Heart, HeartOff } from "lucide-react";
import { API_URL } from "@/lib/constants";
import { apiErrorMessage } from "@/lib/apiError";
import { getProjectImageUrl } from "@/lib/image";

const API = `${API_URL}`;

interface ProjectCardProps {
  project: ProjectItem;
  applicationRank?: number;
  onRemove?: () => void; // 👈 optional callback (used only in wishlist)
}

const ProjectCard = ({ project, onRemove, applicationRank }: ProjectCardProps) => {
  const {
    id,
    project_title,
    project_type,
    difficulty,
    project_domain_1,
    project_domain_2,
    is_wishlisted,
  } = project;

  const [isWishlisted, setIsWishlisted] = useState<boolean>(is_wishlisted ?? false);
  const [loading, setLoading] = useState(false);
  const [safeSrc, setSafeSrc] = useState<string>(() => getProjectImageUrl(project));

  useEffect(() => {
    setSafeSrc(getProjectImageUrl(project));
  }, [project.project_image_drive_link, project.project_image, project.id]);

  const tags = [project_type, difficulty, project_domain_1, project_domain_2].filter(
    (t) => t && t.trim().length > 0
  );

  const handleWishlistToggle = async () => {
    if (loading) return;
    setLoading(true);

    const token = localStorage.getItem("access_token");
    if (!token) {
      alert("Please log in to manage wishlist");
      setLoading(false);
      return;
    }

    try {
      const url = `${API}/api/project/${id}/wishlist`;

      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Wishlist API error:", errorText);
        throw new Error(apiErrorMessage(response.status, errorText, url));
      }

      const data = await response.json();

      // ✅ Backend returns the new state — use that
      const newState = Boolean(data.is_wishlisted);
      setIsWishlisted(newState);

      if (!newState) {
        console.log(`Removed "${project_title}" from wishlist`);
        // 👇 Instantly remove from UI (if inside Wishlist page)
        onRemove?.();
      } else {
        console.log(`Added "${project_title}" to wishlist`);
      }
    } catch (error) {
      console.error("Failed to update wishlist:", error);
      alert(error instanceof Error ? error.message : "Failed to update wishlist. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
      <motion.div
        variants={{
          hidden: { opacity: 0, y: 20 },
          visible: { opacity: 1, y: 0 },
        }}
        initial="hidden"
        whileInView="visible"
        transition={{ duration: 0.8, delay: 0.2 }}
        viewport={{ once: true }}
        className="flex flex-col overflow-hidden rounded-2xl 
                   bg-gradient-to-br from-[#180d2c]/90 via-[#130724]/80 to-[#0a0316]/95
                   hover:from-[#22103d] hover:to-[#17082e]
                   border border-pink-500/20 shadow-lg 
                   hover:border-pink-400/50 hover:shadow-[0_0_35px_rgba(236,72,153,0.3)]
                   transform transition-all duration-300 hover:-translate-y-2 group"
      >
        {/* IMAGE */}
        <div className="relative w-full p-4 flex items-center justify-center bg-[#070210] rounded-t-2xl">
          <Link
            href={`/projects/${String(id)}`}
            aria-label={`Open project: ${project_title}`}
            className="block w-full"
          >
            <div className="relative w-full h-44 sm:h-48 md:h-52 lg:h-48 xl:h-52 overflow-hidden rounded-xl">
              <Image
                src={safeSrc}
                alt={project_title}
                fill
                unoptimized
                onError={() => setSafeSrc("/WiDS/images/placeholder.png")}
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>
          </Link>
        </div>

        {/* CONTENT */}
        <div className="flex flex-col flex-1 px-5 py-6 space-y-3 text-center">
          <h3 className="line-clamp-2 text-lg font-semibold text-pink-100 group-hover:text-pink-300 transition-colors">
            <Link href={`/projects/${String(id)}`}>{project_title}</Link>
          </h3>

          {applicationRank && <p className="mx-auto w-fit rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">Included · Preference #{applicationRank}</p>}

          {tags.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              {tags.map((tag, i) => (
                <span
                  key={i}
                  className="px-3 py-1 text-xs font-medium rounded-full bg-pink-500/10 text-pink-300 border border-pink-400/25 hover:bg-pink-500/20 transition-colors"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="space-y-1 text-left text-xs text-gray-400">
            {project.mentor_name && <p><span className="text-gray-200">Mentor:</span> {project.mentor_name}</p>}
            {project.mentor_ldap_email && <p><span className="text-gray-200">Mentor LDAP:</span> <a className="text-purple-300 underline" href={`mailto:${project.mentor_ldap_email}`}>{project.mentor_ldap_email}</a></p>}
            {project.project_duration && <p><span className="text-gray-200">Duration:</span> {project.project_duration.toLowerCase().includes("week") ? project.project_duration : `${project.project_duration} weeks`}</p>}
            {project.number_of_mentees != null && <p><span className="text-gray-200">Mentees:</span> {project.number_of_mentees}</p>}
            {project.prerequisites && <p className="pt-1"><span className="text-gray-200">Prerequisites:</span> {project.prerequisites}</p>}
            {project.project_image && <a className="inline-block pt-1 text-purple-300 underline" href={project.project_image} target="_blank" rel="noreferrer">Open project image</a>}
          </div>

          <div className="border-t border-pink-500/15 mx-auto w-2/3 mt-3"></div>

          {/* WISHLIST BUTTON */}
          <div className="mt-4">
            <button
              onClick={handleWishlistToggle}
              disabled={loading}
              className={`group relative inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-full 
              transition-all duration-300 border focus:outline-none
              ${
                isWishlisted
                  ? "border-pink-500/50 bg-pink-500/15 text-pink-200 hover:bg-pink-500/25 shadow-[0_0_15px_rgba(236,72,153,0.3)]"
                  : "border-purple-500/40 bg-purple-500/10 text-purple-200 hover:bg-purple-500/20"
              } ${loading ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              {isWishlisted ? (
                <>
                  <HeartOff
                    size={16}
                    className="text-pink-300 transition-transform group-hover:scale-110"
                  />
                  {loading ? "Updating..." : "Remove from basket"}
                </>
              ) : (
                <>
                  <Heart
                    size={16}
                    className="text-cyan-300 transition-transform group-hover:scale-110"
                  />
                  {loading ? "Updating..." : "Add project to basket"}
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
  );
};

export default ProjectCard;
