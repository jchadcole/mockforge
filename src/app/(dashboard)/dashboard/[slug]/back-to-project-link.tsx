import Link from "next/link";

export function BackToProjectLink({ slug }: { slug: string }) {
  return (
    <Link href={`/dashboard/${slug}`} className="text-sm text-neutral-500 hover:text-neutral-900 hover:underline">
      ← Back to project
    </Link>
  );
}
