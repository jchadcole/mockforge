import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { BackToProjectLink } from "../../../back-to-project-link";
import { EndpointForm } from "../../endpoint-form";

export default async function EditEndpointPage({
  params,
}: {
  params: Promise<{ slug: string; endpointId: string }>;
}) {
  const { slug, endpointId } = await params;
  const access = await requireProjectAccess(slug, "EDITOR");
  if (!access.ok) {
    notFound();
  }

  const endpoint = await prisma.endpoint.findFirst({
    where: { id: endpointId, projectId: access.project.id },
  });
  if (!endpoint) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4">
      <BackToProjectLink slug={slug} />
      <h2 className="-mt-2 text-lg font-semibold text-neutral-900">Edit endpoint</h2>
      <EndpointForm slug={slug} endpoint={endpoint} />
    </div>
  );
}
