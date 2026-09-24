"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, WaterZone, Alert } from "@/lib/api";
import { SeverityBadge } from "@/components/SeverityBadge";
import { StatusBadge } from "@/components/StatusBadge";

const NEXT_STATUS: Record<Alert["status"], Alert["status"][]> = {
  open: ["acknowledged", "resolved"],
  acknowledged: ["resolved"],
  resolved: [],
};

export default function AlertsPage() {
  const { token, user, loading } = useAuth();
  const router = useRouter();
  const [zones, setZones] = useState<WaterZone[]>([]);
  const [zoneId, setZoneId] = useState<string>("");
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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

  async function loadAlerts(z: string) {
    if (!token || !z) return;
    try {
      setAlerts(await api.listAlerts(token, z));
      setError(null);
    } catch {
      setError("Could not load alerts for this zone.");
    }
  }

  useEffect(() => {
    if (zoneId) loadAlerts(zoneId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoneId, token]);

  async function handleTransition(alert: Alert, newStatus: Alert["status"]) {
    if (!token) return;
    setBusyId(alert.id);
    try {
      await api.transitionAlert(token, alert.id, newStatus);
      await loadAlerts(zoneId);
    } catch {
      setError(`Could not transition alert to ${newStatus}.`);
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
          <h1 className="text-xl font-semibold text-slate-900">Alerts</h1>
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
          AI-triggered alerts for the selected zone. HIGH and CRITICAL severity predictions create an alert
          automatically — see workers/analysis_worker.py.
        </p>

        {error && <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
          {alerts.length === 0 ? (
            <p className="p-6 text-sm text-slate-400">No alerts for this zone.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="px-6 py-3">Severity</th>
                  <th className="px-6 py-3">Message</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Created</th>
                  {canWrite && <th className="px-6 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.id} className="border-b border-slate-100">
                    <td className="px-6 py-3">
                      <SeverityBadge severity={a.severity} />
                    </td>
                    <td className="px-6 py-3 text-slate-700">{a.message}</td>
                    <td className="px-6 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-6 py-3 text-slate-500">{new Date(a.created_at).toLocaleString()}</td>
                    {canWrite && (
                      <td className="px-6 py-3">
                        <div className="flex gap-2">
                          {NEXT_STATUS[a.status].map((next) => (
                            <button
                              key={next}
                              disabled={busyId === a.id}
                              onClick={() => handleTransition(a, next)}
                              className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Mark {next.replace(/_/g, " ")}
                            </button>
                          ))}
                          {NEXT_STATUS[a.status].length === 0 && (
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
