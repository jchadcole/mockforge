import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireProjectAccess } from "@/lib/project-auth";
import { BackToProjectLink } from "../back-to-project-link";
import { ProjectSettingsForm } from "./project-settings-form";
import { MembersPanel } from "./members-panel";
import { ApiKeysPanel } from "./api-keys-panel";

export default async function ProjectSettingsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const access = await requireProjectAccess(slug, "VIEWER");
  if (!access.ok) {
    notFound();
  }

  const [members, keys] = await Promise.all([
    prisma.projectMember.findMany({
      where: { projectId: access.project.id },
      include: { member: true },
      orderBy: { role: "asc" },
    }),
    prisma.apiKey.findMany({
      where: { projectId: access.project.id },
      select: { id: true, label: true, keyPrefix: true, createdAt: true, lastUsedAt: true, revokedAt: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <BackToProjectLink slug={slug} />
      <h2 className="-mt-4 text-lg font-semibold text-neutral-900">Project settings</h2>

      <section>
        <h3 className="mb-3 text-sm font-semibold text-neutral-900">General</h3>
        <ProjectSettingsForm slug={slug} project={access.project} role={access.role} />
      </section>

      <section id="members" className="scroll-mt-6">
        <h3 className="mb-3 text-sm font-semibold text-neutral-900">Members</h3>
        <MembersPanel slug={slug} members={members} role={access.role} ownerId={access.project.ownerId} />
      </section>

      <section>
        <h3 className="mb-3 text-sm font-semibold text-neutral-900">API keys</h3>
        <ApiKeysPanel
          slug={slug}
          keys={keys.map((k) => ({
            ...k,
            createdAt: k.createdAt.toISOString(),
            lastUsedAt: k.lastUsedAt?.toISOString() ?? null,
            revokedAt: k.revokedAt?.toISOString() ?? null,
          }))}
          role={access.role}
        />
      </section>
    </div>
  );
}
