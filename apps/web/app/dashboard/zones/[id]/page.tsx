"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useAuth } from "@/lib/auth-context";
import { api, NRWRecord, AIPrediction, WaterZone } from "@/lib/api";
import { SeverityBadge } from "@/components/SeverityBadge";

export default function ZoneDetailPage() {
  const { token, loading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const zoneId = params.id as string;

  const [zone, setZone] = useState<WaterZone | null>(null);
  const [nrwRecords, setNrwRecords] = useState<NRWRecord[]>([]);
  const [predictions, setPredictions] = useState<AIPrediction[]>([]);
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
        const current = zones.find((z) => z.id === zoneId) ?? null;
        setZone(current);

        const [nrw, preds] = await Promise.all([
          api.listNrwRecords(token, zoneId),
          api.listPredictions(token, zoneId),
        ]);
        // Records come back newest-first from the API; the chart reads left-to-right chronologically.
        setNrwRecords([...nrw].reverse());
        setPredictions(preds);
      } catch {
        setError("Could not load zone detail.");
      }
    })();
  }, [token, loading, router, zoneId]);

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading…</div>;
  }

  const chartData = nrwRecords.map((r) => ({
    period: new Date(r.period_start).toLocaleDateString(),
    nrw_percentage: r.nrw_percentage,
  }));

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
        {error && <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {zone && (
          <div className="mb-6">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{zone.code}</p>
            <h1 className="text-xl font-semibold text-slate-900">{zone.name}</h1>
            {zone.description && <p className="mt-1 text-sm text-slate-500">{zone.description}</p>}
          </div>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">NRW% over time</h2>
          {chartData.length > 0 ? (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} unit="%" />
                  <Tooltip />
                  <Line type="monotone" dataKey="nrw_percentage" stroke="#2563eb" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-400">
              No NRW records yet for this zone. Trigger a calculation via <code>POST /nrw/calculate</code>.
            </p>
          )}
        </section>

        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">AI predictions</h2>
          {predictions.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                    <th className="pb-2 pr-4">When</th>
                    <th className="pb-2 pr-4">Anomaly</th>
                    <th className="pb-2 pr-4">Risk score</th>
                    <th className="pb-2 pr-4">Severity</th>
                    <th className="pb-2 pr-4">Feature Attributions</th>
                    <th className="pb-2 pr-4">Model</th>
                  </tr>
                </thead>
                <tbody>
                  {predictions.map((p) => (
                    <tr key={p.id} className="border-b border-slate-100">
                      <td className="py-2 pr-4 text-slate-600">{new Date(p.created_at).toLocaleString()}</td>
                      <td className="py-2 pr-4 font-semibold">{p.anomaly ? "Yes" : "No"}</td>
                      <td className="py-2 pr-4 font-medium text-slate-900">{p.risk_score}/100</td>
                      <td className="py-2 pr-4">
                        <SeverityBadge severity={p.severity} />
                      </td>
                      <td className="py-2 pr-4 text-xs font-mono text-slate-600">
                        {p.reasons ? (
                          <div className="flex flex-wrap gap-1">
                            {p.reasons.night_flow_ratio !== undefined && (
                              <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                                Night Ratio: {String(p.reasons.night_flow_ratio)}
                              </span>
                            )}
                            {p.reasons.pressure_bar !== undefined && (
                              <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                                Pressure: {String(p.reasons.pressure_bar)} bar
                              </span>
                            )}
                            {p.reasons.nrw_deviation_from_rolling !== undefined && (
                              <span className="bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                                Dev: {String(p.reasons.nrw_deviation_from_rolling)}%
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Baseline</span>
                        )}
                      </td>
                      <td className="py-2 pr-4 text-xs text-slate-400">{p.model_version}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-400">
              No AI predictions yet. Trigger one via <code>POST /ai/predict/&#123;nrw_record_id&#125;</code>.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
