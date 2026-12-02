"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type Project = {
  id: string;
  title: string;
  description: string | null;
  tech_stack: string[];
  project_url: string | null;
  repo_url: string | null;
};

type FormState = {
  title: string;
  description: string;
  tech: string;
  projectUrl: string;
  repoUrl: string;
};

const emptyForm: FormState = {
  title: "",
  description: "",
  tech: "",
  projectUrl: "",
  repoUrl: "",
};

const MAX_PROJECTS = 10;

function isValidUrl(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const inputClass =
  "w-full rounded-lg border border-brand-lilac px-3 py-2 outline-none focus:border-brand-purple";

export default function ProjectsManager({
  userId,
  projects,
}: {
  userId: string;
  projects: Project[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(field: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function startEdit(project: Project) {
    setEditingId(project.id);
    setError(null);
    setForm({
      title: project.title,
      description: project.description ?? "",
      tech: project.tech_stack.join(", "),
      projectUrl: project.project_url ?? "",
      repoUrl: project.repo_url ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const title = form.title.trim();
    const description = form.description.trim();
    const projectUrl = form.projectUrl.trim();
    const repoUrl = form.repoUrl.trim();
    const techStack = Array.from(
      new Set(
        form.tech
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      )
    );

    if (title.length < 1 || title.length > 120) {
      setError("Title must be between 1 and 120 characters.");
      return;
    }
    if (description.length > 1500) {
      setError("Description must be 1500 characters or fewer.");
      return;
    }
    if (techStack.length > 20 || techStack.some((t) => t.length > 40)) {
      setError("Use at most 20 technologies, each under 40 characters.");
      return;
    }
    if (!isValidUrl(projectUrl) || !isValidUrl(repoUrl)) {
      setError("Links must start with http:// or https://");
      return;
    }
    if (!editingId && projects.length >= MAX_PROJECTS) {
      setError(`You can add at most ${MAX_PROJECTS} projects.`);
      return;
    }

    const values = {
      title,
      description: description || null,
      tech_stack: techStack,
      project_url: projectUrl || null,
      repo_url: repoUrl || null,
    };

    setBusy(true);
    const supabase = createClient();

    const { error: saveError } = editingId
      ? await supabase.from("projects").update(values).eq("id", editingId)
      : await supabase.from("projects").insert({ user_id: userId, ...values });

    setBusy(false);

    if (saveError) {
      setError(saveError.message);
      return;
    }

    setEditingId(null);
    setForm(emptyForm);
    router.refresh();
  }

  async function handleDelete(project: Project) {
    if (!window.confirm(`Delete "${project.title}"? This cannot be undone.`)) {
      return;
    }

    setError(null);
    setBusy(true);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("projects")
      .delete()
      .eq("id", project.id);
    setBusy(false);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    if (editingId === project.id) cancelEdit();
    router.refresh();
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <form
        onSubmit={handleSubmit}
        className="h-fit space-y-4 rounded-2xl bg-white p-6 shadow"
      >
        <h2 className="text-lg font-semibold text-brand-deep">
          {editingId ? "Edit project" : "Add a project"}
        </h2>

        <div>
          <label htmlFor="title" className="mb-1 block text-sm font-medium">
            Title
          </label>
          <input
            id="title"
            required
            maxLength={120}
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="description" className="mb-1 block text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            maxLength={1500}
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="tech" className="mb-1 block text-sm font-medium">
            Technologies (separate with commas)
          </label>
          <input
            id="tech"
            placeholder="React, Node.js, MongoDB"
            value={form.tech}
            onChange={(e) => update("tech", e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="projectUrl" className="mb-1 block text-sm font-medium">
            Live link (optional)
          </label>
          <input
            id="projectUrl"
            type="url"
            placeholder="https://..."
            value={form.projectUrl}
            onChange={(e) => update("projectUrl", e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="repoUrl" className="mb-1 block text-sm font-medium">
            Code repository (optional)
          </label>
          <input
            id="repoUrl"
            type="url"
            placeholder="https://github.com/..."
            value={form.repoUrl}
            onChange={(e) => update("repoUrl", e.target.value)}
            className={inputClass}
          />
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand-purple px-6 py-3 font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60"
          >
            {busy ? "Saving..." : editingId ? "Save changes" : "Add project"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded-lg border border-brand-purple px-6 py-3 font-semibold text-brand-purple transition hover:bg-brand-chalk"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <section>
        <h2 className="text-lg font-semibold text-brand-deep">
          Your projects ({projects.length}/{MAX_PROJECTS})
        </h2>

        {projects.length === 0 ? (
          <p className="mt-4 text-sm text-brand-ink/70">
            You have not added any projects yet.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {projects.map((project) => (
              <li key={project.id} className="rounded-2xl bg-white p-5 shadow">
                <h3 className="font-semibold text-brand-deep">{project.title}</h3>

                {project.description && (
                  <p className="mt-2 whitespace-pre-line text-sm">
                    {project.description}
                  </p>
                )}

                {project.tech_stack.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {project.tech_stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full bg-brand-lilac/30 px-3 py-1 text-xs font-medium text-brand-deep"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-brand-purple">
                  {project.project_url && (
                    <a
                      href={project.project_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Live link
                    </a>
                  )}
                  {project.repo_url && (
                    <a
                      href={project.repo_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline"
                    >
                      Code
                    </a>
                  )}
                </div>

                <div className="mt-4 flex gap-3 text-sm">
                  <button
                    onClick={() => startEdit(project)}
                    disabled={busy}
                    className="font-semibold text-brand-purple hover:underline disabled:opacity-60"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(project)}
                    disabled={busy}
                    className="font-semibold text-red-600 hover:underline disabled:opacity-60"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}