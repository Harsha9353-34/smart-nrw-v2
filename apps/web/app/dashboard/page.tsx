"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, WaterZone, NRWRecord, AIPrediction } from "@/lib/api";
import { SeverityBadge } from "@/components/SeverityBadge";

interface ZoneSummary {
  zone: WaterZone;
  latestNrw: NRWRecord | null;
  latestPrediction: AIPrediction | null;
}

export default function DashboardPage() {
  const { token, user, loading, logout } = useAuth();
  const router = useRouter();
  const [summaries, setSummaries] = useState<ZoneSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!token) {
      router.replace("/login");
      return;
    }

    (async () => {
      try {
        const zones = await api.listZones(token);
        const results: ZoneSummary[] = await Promise.all(
          zones.map(async (zone) => {
            const [nrwRecords, predictions] = await Promise.all([
              api.listNrwRecords(token, zone.id),
              api.listPredictions(token, zone.id),
            ]);
            return {
              zone,
              latestNrw: nrwRecords[0] ?? null,
              latestPrediction: predictions[0] ?? null,
            };
          })
        );
        setSummaries(results);
      } catch {
        setError("Could not load zone data. Confirm the API is reachable at " + (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"));
      }
    })();
  }, [token, loading, router]);

  if (loading || (!token && !error)) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading…</div>;
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">SmartNRW</h1>
            <p className="text-xs text-slate-500">PRJ_318 — Non-Revenue Water Management</p>
          </div>
          <div className="flex items-center gap-4">
            <nav className="flex items-center gap-3 flex-wrap">
              <Link href="/dashboard/digital-twin" className="text-sm font-semibold text-cyan-600 hover:text-cyan-700">
                3D Digital Twin
              </Link>
              <Link href="/dashboard/demo" className="text-sm font-semibold text-emerald-600 hover:text-emerald-700">
                Live Demo Runner
              </Link>
              <Link href="/dashboard/data-quality" className="text-sm text-slate-700 hover:underline">
                Data Quality
              </Link>
              <Link href="/dashboard/data-sources" className="text-sm text-slate-700 hover:underline">
                Data Sources
              </Link>
              <Link href="/dashboard/alerts" className="text-sm text-slate-700 hover:underline">
                Alerts
              </Link>
              <Link href="/dashboard/maintenance" className="text-sm text-slate-700 hover:underline">
                Maintenance
              </Link>
              <Link href="/dashboard/sensors" className="text-sm text-slate-700 hover:underline">
                Sensors
              </Link>
              <Link href="/dashboard/devices" className="text-sm text-slate-700 hover:underline">
                Devices
              </Link>
              <Link href="/dashboard/system-health" className="text-sm text-slate-700 hover:underline">
                System Health
              </Link>
              {user?.role === "admin" && (
                <Link href="/dashboard/users" className="text-sm text-brand-600 hover:underline font-semibold">
                  Personnel & Access
                </Link>
              )}
            </nav>
            {user && (
              <span className="text-sm text-slate-600">
                {user.full_name} <span className="text-slate-400">({user.role})</span>
              </span>
            )}
            <button
              onClick={logout}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        {/* Core v2 Modules Showcase */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Link
            href="/dashboard/digital-twin"
            className="p-4 rounded-xl border border-cyan-800/40 bg-gradient-to-br from-slate-900 to-cyan-950 text-slate-100 hover:border-cyan-500 transition shadow-sm block"
          >
            <div className="flex items-center justify-between text-xs font-mono text-cyan-400 font-semibold uppercase">
              <span>Hydraulic Digital Twin</span>
              <span>EPANET 2.2</span>
            </div>
            <h3 className="mt-2 text-base font-bold">3D Network & Orifice Simulation</h3>
            <p className="mt-1 text-xs text-slate-300">
              Interactive Three.js DMA-01 topology, diurnal pressure-flow curves, and spatial leak modeling.
            </p>
          </Link>

          <Link
            href="/dashboard/demo"
            className="p-4 rounded-xl border border-emerald-800/40 bg-gradient-to-br from-slate-900 to-emerald-950 text-slate-100 hover:border-emerald-500 transition shadow-sm block"
          >
            <div className="flex items-center justify-between text-xs font-mono text-emerald-400 font-semibold uppercase">
              <span>Interactive Replay</span>
              <span>End-to-End</span>
            </div>
            <h3 className="mt-2 text-base font-bold">Live Scenario Runner</h3>
            <p className="mt-1 text-xs text-slate-300">
              Trigger burst ruptures or baseline flows across simulation, math, AI inference, and alerts.
            </p>
          </Link>

          <Link
            href="/dashboard/data-quality"
            className="p-4 rounded-xl border border-slate-700 bg-slate-900 text-slate-100 hover:border-slate-500 transition shadow-sm block"
          >
            <div className="flex items-center justify-between text-xs font-mono text-slate-400 font-semibold uppercase">
              <span>Active Quarantine</span>
              <span>Fault Recovery</span>
            </div>
            <h3 className="mt-2 text-base font-bold">Sensor Data Quality</h3>
            <p className="mt-1 text-xs text-slate-300">
              Hard range invariants, unit mismatch enforcement, and 3-strike automated reinstatement.
            </p>
          </Link>
        </div>

        <h2 className="text-base font-medium text-slate-900">Water Zones</h2>
        <p className="mt-1 text-sm text-slate-500">
          Latest NRW calculation and AI risk assessment per zone. NRW records and AI
          predictions must be triggered via the API — this dashboard is read-only.
        </p>

        {error && (
          <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {summaries && (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {summaries.map(({ zone, latestNrw, latestPrediction }) => (
              <Link
                key={zone.id}
                href={`/dashboard/zones/${zone.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{zone.code}</p>
                    <h3 className="mt-0.5 text-sm font-semibold text-slate-900">{zone.name}</h3>
                  </div>
                  {latestPrediction && latestPrediction.anomaly && (
                    <SeverityBadge severity={latestPrediction.severity} />
                  )}
                </div>

                <div className="mt-4">
                  {latestNrw ? (
                    <>
                      <p className="text-2xl font-semibold text-slate-900">
                        {latestNrw.nrw_percentage.toFixed(1)}%
                      </p>
                      <p className="text-xs text-slate-500">
                        NRW · {latestNrw.nrw_volume_liters.toLocaleString()} L lost
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-400">No NRW calculation yet for this zone.</p>
                  )}
                </div>

                {latestPrediction ? (
                  <p className="mt-3 text-xs text-slate-500">
                    AI risk score: <span className="font-medium text-slate-700">{latestPrediction.risk_score}</span>
                    /100 (model {latestPrediction.model_version})
                  </p>
                ) : (
                  <p className="mt-3 text-xs text-slate-400">No AI prediction run yet.</p>
                )}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
