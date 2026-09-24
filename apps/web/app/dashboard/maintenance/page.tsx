"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, WaterZone, MaintenanceRecord, Alert } from "@/lib/api";
import { StatusBadge } from "@/components/StatusBadge";

const NEXT_STATUS: Record<MaintenanceRecord["status"], MaintenanceRecord["status"][]> = {
  pending: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

export default function MaintenancePage() {
  const { token, user, loading } = useAuth();
  const router = useRouter();
  const [zones, setZones] = useState<WaterZone[]>([]);
  const [zoneId, setZoneId] = useState<string>("");
  const [tasks, setTasks] = useState<MaintenanceRecord[]>([]);
  const [openAlerts, setOpenAlerts] = useState<Alert[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [description, setDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [alertId, setAlertId] = useState("");
  const [creating, setCreating] = useState(false);

  const canWrite = user?.role === "admin" || user?.role === "engineer" || user?.role === "operator";

  useEffect(() => {
    if (loading) return;
    if (!token) {
      router.replace("/login");
      return;
    }
    api
      .listZones(token)
      .then((z) => {
        setZones(z);
        if (z.length > 0) setZoneId(z[0].id);
      })
      .catch(() => setError("Could not load zones."));
  }, [token, loading, router]);

  async function loadAll(z: string) {
    if (!token || !z) return;
    try {
      const [taskList, alerts] = await Promise.all([api.listMaintenance(token, z), api.listAlerts(token, z)]);
      setTasks(taskList);
      setOpenAlerts(alerts.filter((a) => a.status !== "resolved"));
      setError(null);
    } catch {
      setError("Could not load maintenance data for this zone.");
    }
  }

  useEffect(() => {
    if (zoneId) loadAll(zoneId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoneId, token]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !zoneId || !description.trim()) return;
    setCreating(true);
    try {
      await api.createMaintenance(token, {
        zone_id: zoneId,
        alert_id: alertId || null,
        description: description.trim(),
        assigned_to: assignedTo.trim() || null,
      });
      setDescription("");
      setAssignedTo("");
      setAlertId("");
      await loadAll(zoneId);
    } catch {
      setError("Could not create maintenance task.");
    } finally {
      setCreating(false);
    }
  }

  async function handleTransition(task: MaintenanceRecord, newStatus: MaintenanceRecord["status"]) {
    if (!token) return;
    setBusyId(task.id);
    try {
      await api.transitionMaintenance(token, task.id, newStatus);
      await loadAll(zoneId);
    } catch {
      setError(`Could not transition task to ${newStatus}.`);
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading…</div>;
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-4">
          <Link href="/dashboard" className="text-sm text-brand-600 hover:underline">
            ← Back to zones
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-slate-900">Maintenance</h1>
          <select
            value={zoneId}
            onChange={(e) => setZoneId(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700"
          >
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.code} — {z.name}
              </option>
            ))}
          </select>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Detect → Respond → Fix → Close. Completing a task linked to an alert resolves that alert automatically.
        </p>

        {error && <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {canWrite && (
          <form
            onSubmit={handleCreate}
            className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-sm font-semibold text-slate-900">New task</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <textarea
                required
                placeholder="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="sm:col-span-2 rounded-md border border-slate-300 px-3 py-2 text-sm"
                rows={2}
              />
              <input
                placeholder="Assigned to (optional)"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={alertId}
                onChange={(e) => setAlertId(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">No linked alert</option>
                {openAlerts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.severity.toUpperCase()} — {a.message.slice(0, 60)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={creating}
              className="mt-3 rounded-md bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {creating ? "Creating…" : "Create task"}
            </button>
          </form>
        )}

        <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
          {tasks.length === 0 ? (
            <p className="p-6 text-sm text-slate-400">No maintenance tasks for this zone.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Assigned to</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Created</th>
                  {canWrite && <th className="px-6 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100">
                    <td className="px-6 py-3 text-slate-700">{t.description}</td>
                    <td className="px-6 py-3 text-slate-500">{t.assigned_to || "—"}</td>
                    <td className="px-6 py-3">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="px-6 py-3 text-slate-500">{new Date(t.created_at).toLocaleString()}</td>
                    {canWrite && (
                      <td className="px-6 py-3">
                        <div className="flex gap-2">
                          {NEXT_STATUS[t.status].map((next) => (
                            <button
                              key={next}
                              disabled={busyId === t.id}
                              onClick={() => handleTransition(t, next)}
                              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Mark {next.replace(/_/g, " ")}
                            </button>
                          ))}
                          {NEXT_STATUS[t.status].length === 0 && (
                            <span className="text-xs text-slate-400">No further action</span>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
