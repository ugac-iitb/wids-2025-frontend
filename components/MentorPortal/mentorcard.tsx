"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { ProjectItem } from "@/types/projectitem";
import { useState, useEffect } from "react";
import { API_URL } from "@/lib/constants";
import { getProjectImageUrl } from "@/lib/image";

const API = `${API_URL}`;

const MentorProjectCard = ({ project }: { project: ProjectItem }) => {
  const {
    id,
    project_title,
    project_type,
    difficulty,
    project_domain_1,
    project_domain_2
  } = project;

  const [loading, setLoading] = useState(false);
  const [imgSrc, setImgSrc] = useState<string>(() => getProjectImageUrl(project));

  useEffect(() => {
    setImgSrc(getProjectImageUrl(project));
  }, [project.project_image_drive_link, project.project_image, project.id]);

  const tags = [project_type, difficulty, project_domain_1, project_domain_2].filter(
    (t) => t && t.trim().length > 0
  );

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
                   bg-gradient-to-br from-[#1b1530] via-[#191622] to-[#15131b]
                   hover:from-[#221a4d] hover:to-[#1a1429]
                   border border-white/10 shadow-lg 
                   hover:shadow-[0_0_35px_rgba(120,100,255,0.25)]
                   transform transition-all duration-300 hover:-translate-y-2"
      >
        {/* IMAGE */}
        <div className="relative w-full p-4 flex items-center justify-center bg-[#1A141C] rounded-t-2xl">
          <div className="relative w-full h-44 sm:h-48 md:h-52 lg:h-48 xl:h-52 overflow-hidden rounded-xl">
            <Link href={`/mentor/project/${id}`} aria-label={`Open project: ${project_title}`} className="block h-full">
              <Image
                src={imgSrc}
                alt={project_title}
                fill
                unoptimized
                onError={() => setImgSrc("/WiDS/images/placeholder.png")}
                className="object-cover transition-transform duration-500 hover:scale-105"
              />
            </Link>
          </div>
        </div>

        {/* CONTENT */}
        <div className="flex flex-col flex-1 px-5 py-6 space-y-3 text-center">
          <h3 className="line-clamp-2 text-lg font-semibold text-blue-300">
            <Link href={`/mentor/project/${id}`} className="hover:text-blue-200 transition-colors">{project_title}</Link>
          </h3>

          {tags.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2 mt-3">
              {tags.map((tag, i) => (
                <span
                  key={i}
                  className="px-3 py-1 text-xs font-medium rounded-full 
                             bg-blue-500/10 text-blue-300 border border-blue-400/20 
                             hover:bg-blue-500/20 transition-colors"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
    </motion.div>
  );
};

export default MentorProjectCard;
