"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";

type Record_ = { id: string; data: Record<string, unknown>; createdAt: string; updatedAt: string };

export function DataExplorer({ slug, initialCollections }: { slug: string; initialCollections: string[] }) {
  const [collections, setCollections] = useState(initialCollections);
  const [selected, setSelected] = useState(initialCollections[0]);
  const [records, setRecords] = useState<Record_[]>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>();

  const [newCollectionName, setNewCollectionName] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [addJson, setAddJson] = useState('{\n  \n}');
  const [editingId, setEditingId] = useState<string>();
  const [editJson, setEditJson] = useState("");

  async function loadRecords(collection: string) {
    setLoading(true);
    setError(undefined);
    try {
      const { records } = await apiFetch<{ records: Record_[] }>(
        `/api/projects/${slug}/records?collection=${encodeURIComponent(collection)}`,
      );
      setRecords(records);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load records");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (selected) loadRecords(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  function selectOrCreateCollection(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (!collections.includes(trimmed)) setCollections([...collections, trimmed].sort());
    setSelected(trimmed);
    setNewCollectionName("");
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    let data: unknown;
    try {
      data = JSON.parse(addJson);
    } catch {
      setError("Record must be valid JSON");
      return;
    }
    setError(undefined);
    try {
      await apiFetch(`/api/projects/${slug}/records`, {
        method: "POST",
        body: JSON.stringify({ collection: selected, data }),
      });
      setAddJson('{\n  \n}');
      setShowAdd(false);
      await loadRecords(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add record");
    }
  }

  function startEdit(record: Record_) {
    setEditingId(record.id);
    setEditJson(JSON.stringify(record.data, null, 2));
  }

  async function handleSaveEdit(recordId: string) {
    let data: unknown;
    try {
      data = JSON.parse(editJson);
    } catch {
      setError("Record must be valid JSON");
      return;
    }
    setError(undefined);
    try {
      await apiFetch(`/api/projects/${slug}/records/${recordId}`, {
        method: "PATCH",
        body: JSON.stringify({ data }),
      });
      setEditingId(undefined);
      if (selected) await loadRecords(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save record");
    }
  }

  async function handleDelete(recordId: string) {
    if (!confirm("Delete this record? This cannot be undone.")) return;
    setError(undefined);
    try {
      await apiFetch(`/api/projects/${slug}/records/${recordId}`, { method: "DELETE" });
      if (selected) await loadRecords(selected);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete record");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-sm text-neutral-700">
          Collection
          <select
            value={selected ?? ""}
            onChange={(e) => setSelected(e.target.value)}
            className="min-w-[10rem] rounded border border-neutral-300 px-3 py-2 text-sm"
          >
            {collections.length === 0 && <option value="">No collections yet</option>}
            {collections.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            selectOrCreateCollection(newCollectionName);
          }}
          className="flex items-end gap-2"
        >
          <label className="flex flex-col gap-1 text-sm text-neutral-700">
            New collection
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="e.g. tickets"
              className="rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </label>
          <button type="submit" className="rounded border border-neutral-300 px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50">
            Add
          </button>
        </form>
      </div>

      {error && <p className="whitespace-pre-wrap text-sm text-red-600">{error}</p>}

      {selected && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-neutral-500">
              {loading ? "Loading…" : `${records?.length ?? 0} record${records?.length === 1 ? "" : "s"}`}
            </p>
            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
            >
              {showAdd ? "Cancel" : "Add record"}
            </button>
          </div>

          {showAdd && (
            <form onSubmit={handleAdd} className="flex flex-col gap-2 rounded border border-neutral-200 bg-white p-3">
              <textarea
                value={addJson}
                onChange={(e) => setAddJson(e.target.value)}
                rows={6}
                className="rounded border border-neutral-300 px-3 py-2 font-mono text-sm"
              />
              <p className="text-xs text-neutral-400">
                No <code>id</code> field? One is generated automatically.
              </p>
              <button type="submit" className="self-start rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white">
                Create
              </button>
            </form>
          )}

          <ul className="flex flex-col gap-2">
            {records?.map((record) => (
              <li key={record.id} className="rounded border border-neutral-200 bg-white p-3">
                {editingId === record.id ? (
                  <div className="flex flex-col gap-2">
                    <textarea
                      value={editJson}
                      onChange={(e) => setEditJson(e.target.value)}
                      rows={8}
                      className="rounded border border-neutral-300 px-3 py-2 font-mono text-sm"
                    />
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(record.id)}
                        className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(undefined)}
                        className="text-sm text-neutral-500 hover:underline"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <pre className="max-h-40 flex-1 overflow-auto text-xs text-neutral-700">
                      {JSON.stringify(record.data, null, 2)}
                    </pre>
                    <div className="flex shrink-0 gap-3 text-sm">
                      <button type="button" onClick={() => startEdit(record)} className="text-neutral-600 hover:underline">
                        Edit
                      </button>
                      <button type="button" onClick={() => handleDelete(record.id)} className="text-red-600 hover:underline">
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
            {records?.length === 0 && (
              <p className="rounded border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500">
                No records in this collection yet.
              </p>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
