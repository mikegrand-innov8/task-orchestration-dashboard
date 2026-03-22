"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  members: Array<{ id: number; name: string; role: string; department: string }>;
}

export function AddUpdateForm({ members }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const form = new FormData(e.currentTarget);
    await fetch("/api/team/updates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teamMemberId: Number(form.get("teamMemberId")),
        date: form.get("date"),
        status: form.get("status"),
        summary: form.get("summary"),
        blockers: form.get("blockers") || undefined,
      }),
    });
    setLoading(false);
    setOpen(false);
    router.refresh();
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mb-6 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
      >
        + Add Update
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mb-6 bg-white rounded-xl border border-gray-200 p-6 space-y-4">
      <h3 className="font-semibold text-gray-900">Add Daily Update</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Team Member</label>
          <select name="teamMemberId" required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
            <option value="">Select...</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
          <input type="date" name="date" required defaultValue={new Date().toISOString().split("T")[0]} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select name="status" required className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
            <option value="on_track">On Track</option>
            <option value="at_risk">At Risk</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Summary</label>
        <textarea name="summary" required rows={2} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="What did you work on?" />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Blockers (optional)</label>
        <input type="text" name="blockers" className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" placeholder="Any blockers?" />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50">
          {loading ? "Saving..." : "Save Update"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-100">
          Cancel
        </button>
      </div>
    </form>
  );
}
