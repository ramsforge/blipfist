"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { AuthGateModal } from "@/components/AuthGateModal";
import { ListCard, type ListCardData } from "@/components/ListCard";

interface GameOption {
  id: string;
  title: string;
  releaseYear: number | null;
}

export function ListsHubClient({
  lists,
  gameOptions,
}: {
  lists: ListCardData[];
  gameOptions: GameOption[];
}) {
  const router = useRouter();
  const { status } = useSession();
  const [createOpen, setCreateOpen] = useState(false);
  const [gateOpen, setGateOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selected, setSelected] = useState<Array<{ gameId: string; title: string; note: string }>>(
    []
  );
  const [pickerId, setPickerId] = useState(gameOptions[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    if (status !== "authenticated") {
      setGateOpen(true);
      return;
    }
    setCreateOpen(true);
  };

  const addSelectedGame = () => {
    if (!pickerId || selected.some((s) => s.gameId === pickerId)) return;
    const found = gameOptions.find((g) => g.id === pickerId);
    if (!found) return;
    setSelected((prev) => [...prev, { gameId: found.id, title: found.title, note: "" }]);
  };

  const moveItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= selected.length) return;
    const copy = [...selected];
    const [removed] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, removed);
    setSelected(copy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (selected.length === 0) {
      setError("Pick at least one game for your list.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          items: selected.map((s) => ({ gameId: s.gameId, note: s.note })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create list.");
        return;
      }
      setCreateOpen(false);
      router.push(`/lists/${data.list.id}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl text-text-primary tracking-wider">
            LISTS
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Curated picks from the community, ranked by how much people like them.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold hover:bg-primary-light transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>CREATE A LIST</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {lists.map((list) => (
          <ListCard key={list.id} list={list} />
        ))}
      </div>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 overflow-y-auto"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-md border border-border-light bg-surface p-6 space-y-4 my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm text-primary tracking-wider">CREATE A LIST</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="text-text-tertiary hover:text-text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block space-y-1 text-xs">
                <span className="text-text-secondary">List title</span>
                <input
                  required
                  minLength={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Top 5 Boss Battles of All Time"
                  className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="text-text-secondary">Description</span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What ties these games together?"
                  className="w-full rounded-sm border border-border bg-surface-dark px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
                />
              </label>

              <div className="space-y-2">
                <span className="block text-xs text-text-secondary">Add games</span>
                <div className="flex gap-2">
                  <select
                    value={pickerId}
                    onChange={(e) => setPickerId(e.target.value)}
                    className="flex-1 rounded-sm border border-border bg-surface-dark px-3 py-2 text-xs text-text-primary"
                  >
                    {gameOptions.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title} {g.releaseYear ? `(${g.releaseYear})` : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addSelectedGame}
                    className="px-3.5 py-2 rounded-sm border border-primary/60 text-primary font-heading text-xs hover:bg-primary/10 cursor-pointer"
                  >
                    ADD
                  </button>
                </div>
              </div>

              {selected.length > 0 && (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {selected.map((item, idx) => (
                    <div
                      key={item.gameId}
                      className="rounded-sm border border-border bg-surface-dark p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-text-primary">
                          {String(idx + 1).padStart(2, "0")}. {item.title}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveItem(idx, -1)}
                            className="p-1 text-text-tertiary hover:text-text-primary"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(idx, 1)}
                            className="p-1 text-text-tertiary hover:text-text-primary"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setSelected((prev) => prev.filter((s) => s.gameId !== item.gameId))
                            }
                            className="p-1 text-text-tertiary hover:text-error"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <input
                        value={item.note}
                        onChange={(e) =>
                          setSelected((prev) =>
                            prev.map((s) =>
                              s.gameId === item.gameId ? { ...s, note: e.target.value } : s
                            )
                          )
                        }
                        placeholder="Optional note for this pick..."
                        className="w-full rounded-xs border border-divider bg-bg-dark px-2.5 py-1 text-xs text-text-secondary focus:border-primary focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}

              {error && <p className="text-xs text-error">{error}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-sm border border-border text-xs font-heading text-text-secondary"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-sm bg-primary text-bg-dark font-heading text-xs font-bold"
                >
                  {saving ? "PUBLISHING..." : "PUBLISH LIST"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AuthGateModal
        open={gateOpen}
        onClose={() => setGateOpen(false)}
        actionText="create and publish your own curated game lists!"
      />
    </div>
  );
}
