import { notFound } from "next/navigation";
import { requireProjectAccess } from "@/lib/project-auth";
import { AIComposer } from "./ai-composer";

export default async function GeneratePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-neutral-900">Generate with AI</h2>
      <AIComposer slug={slug} />
    </div>
  );
}
