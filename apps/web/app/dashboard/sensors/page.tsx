"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, WaterZone, Sensor } from "@/lib/api";
import { StatusBadge } from "@/components/StatusBadge";

export default function SensorsPage() {
  const { token, loading } = useAuth();
  const router = useRouter();
  const [zones, setZones] = useState<WaterZone[]>([]);
  const [zoneId, setZoneId] = useState<string>("");
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!token || !zoneId) return;
    api
      .listSensors(token, zoneId)
      .then((s) => {
        setSensors(s);
        setError(null);
      })
      .catch(() => setError("Could not load sensors for this zone."));
  }, [zoneId, token]);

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
          <h1 className="text-xl font-semibold text-slate-900">Sensors</h1>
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
          <code>is_simulated</code> means this sensor&rsquo;s readings come from the simulator, not a real
          device — never presented as physical data. <code>is_faulted</code> is set automatically when hardware
          ingestion (see the Devices page) receives a value that&rsquo;s impossible for that sensor to
          physically report, and clears on the next clean reading.
        </p>

        {error && <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
          {sensors.length === 0 ? (
            <p className="p-6 text-sm text-slate-400">No sensors registered for this zone.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="px-6 py-3">Serial</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Source</th>
                  <th className="px-6 py-3">Active</th>
                  <th className="px-6 py-3">Health</th>
                </tr>
              </thead>
              <tbody>
                {sensors.map((s) => (
                  <tr key={s.id} className="border-b border-slate-100">
                    <td className="px-6 py-3 font-medium text-slate-900">{s.serial_number}</td>
                    <td className="px-6 py-3 text-slate-500">{s.sensor_type.replace(/_/g, " ")}</td>
                    <td className="px-6 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          s.is_simulated ? "bg-slate-100 text-slate-600" : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {s.is_simulated ? "SIMULATED" : "REAL DEVICE"}
                      </span>
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={s.is_active ? "ok" : "down"} />
                    </td>
                    <td className="px-6 py-3">
                      {s.is_faulted ? (
                        <div>
                          <StatusBadge status="down" />
                          {s.last_fault_reason && (
                            <p className="mt-1 max-w-xs text-xs text-red-600">{s.last_fault_reason}</p>
                          )}
                        </div>
                      ) : (
                        <StatusBadge status="ok" />
                      )}
                    </td>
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
