import { NewProjectForm } from "./new-project-form";

export default function NewProjectPage() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-neutral-900">New project</h2>
      <NewProjectForm />
    </div>
  );
}
