"use client";

import { useCallback, useEffect, useState } from "react";
import { adminApi, type AdminDoc } from "@/lib/adminApi";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { DocEditor } from "@/components/admin/DocEditor";
import { DOCS_GROUPS } from "@/lib/docsGroups";

type View = { mode: "list" } | { mode: "new" } | { mode: "edit"; doc: AdminDoc };

/** Groups admin docs by category, case-insensitively, preserving first-seen
 *  order and the first-seen label (so "deployment" and "Deployment" merge). */
function groupByCategory(docs: AdminDoc[]): { category: string; items: AdminDoc[] }[] {
  const order: string[] = [];
  const labels = new Map<string, string>();
  const map = new Map<string, AdminDoc[]>();
  for (const d of docs) {
    const label = d.category.trim() || "General";
    const key = label.toLowerCase();
    if (!map.has(key)) {
      map.set(key, []);
      labels.set(key, label);
      order.push(key);
    }
    map.get(key)!.push(d);
  }
  return order.map((key) => ({ category: labels.get(key)!, items: map.get(key)! }));
}

/** The editor's category suggestions: the docs' own groups in their order
 *  (lib/docsGroups.ts, which gives each its mark and colour), then any other
 *  label a guide already uses, alphabetically. */
function uniqueCategories(docs: AdminDoc[]): string[] {
  const known = new Set(DOCS_GROUPS.map((g) => g.name.toLowerCase()));
  const seen = new Map<string, string>();
  for (const d of docs) {
    const label = d.category.trim();
    if (label && !known.has(label.toLowerCase()) && !seen.has(label.toLowerCase())) seen.set(label.toLowerCase(), label);
  }
  return [...DOCS_GROUPS.map((g) => g.name), ...Array.from(seen.values()).sort((a, b) => a.localeCompare(b))];
}

export function DocsManager() {
  const [view, setView] = useState<View>({ mode: "list" });
  const [docs, setDocs] = useState<AdminDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    adminApi
      .docList()
      .then(setDocs)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load docs"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (view.mode === "list") load();
  }, [view.mode, load]);

  async function openEdit(id: string) {
    setError(null);
    try {
      const doc = await adminApi.docGet(id);
      setView({ mode: "edit", doc });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to open doc");
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this doc permanently?")) return;
    try {
      await adminApi.docDelete(id);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete");
    }
  }

  if (view.mode === "new") {
    return <DocEditor doc={null} categories={uniqueCategories(docs)} onClose={() => setView({ mode: "list" })} onSaved={() => setView({ mode: "list" })} />;
  }
  if (view.mode === "edit") {
    return <DocEditor doc={view.doc} categories={uniqueCategories(docs)} onClose={() => setView({ mode: "list" })} onSaved={() => setView({ mode: "list" })} />;
  }

  const groups = groupByCategory(docs);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {docs.length} doc{docs.length === 1 ? "" : "s"}
        </p>
        <Button size="sm" onClick={() => setView({ mode: "new" })}>
          + New doc
        </Button>
      </div>

      {loading && <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>}
      {error && (
        <div className="py-8 text-center text-sm">
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button onClick={load} className="btn-ghost mt-3 px-4 py-2 text-xs">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && docs.length === 0 && (
        <p className="py-12 text-center text-sm text-muted-foreground">No docs yet. Create your first one.</p>
      )}

      {!loading && !error && docs.length > 0 && (
        <div className="space-y-6">
          {groups.map((g) => (
            <div key={g.category}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{g.category}</h3>
              <div className="space-y-2">
                {g.items.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-border bg-muted/30 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                          #{d.order_index}
                        </span>
                        <span className="truncate font-medium text-foreground">{d.title}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            d.status === "published"
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {d.status}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        /docs/{d.slug} · updated {formatDate(d.updated_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {d.status === "published" && (
                        <a
                          href={`/docs/${d.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-border bg-muted px-3 py-1.5 text-xs text-foreground/80 hover:bg-muted"
                        >
                          View
                        </a>
                      )}
                      <button
                        onClick={() => openEdit(d.id)}
                        className="rounded-lg border border-border bg-muted px-3 py-1.5 text-xs text-foreground/80 hover:bg-muted"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => remove(d.id)}
                        className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-1.5 text-xs text-red-700 hover:bg-red-500/20 dark:text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
