import { Metadata } from "next";
import { Suspense } from "react";
import ProjectDetails from "@/components/ProjectDetails";

export const metadata: Metadata = {
  title: "WiDS Project Details",
  description:
    "Detailed information about a specific WiDS project, including mentors, domains, and requirements.",
};

// ✅ Dynamic route component
const ProjectPage = async ({ params }: { params: Promise<{ id?: string | null }> }) => {
  const resolvedParams = await params;
  const rawId = resolvedParams?.id ?? null;
  const id = rawId === null || rawId === undefined ? "" : String(rawId);

  return (
    <section className="overflow-hidden pb-20 pt-24 lg:pb-28 lg:pt-28">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-left">
        {id ? (
          <Suspense fallback={<div className="text-gray-400 py-16 text-center">Loading project details...</div>}>
            <ProjectDetails projectId={id} />
          </Suspense>
        ) : (
          <div className="text-red-300">
            <p>Project id is missing from the route.</p>
            <p>If you followed an in-app link, check that it was built with a valid id (not null/undefined).</p>
            <p>Current raw param value: {String(rawId)}</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default ProjectPage;
