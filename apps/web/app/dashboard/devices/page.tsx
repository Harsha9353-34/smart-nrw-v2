"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import { api, WaterZone, Device, DeviceRegisterResult, ConnectionTestResult, ApiError } from "@/lib/api";
import { StatusBadge } from "@/components/StatusBadge";

export default function DevicesPage() {
  const { token, user, loading } = useAuth();
  const router = useRouter();
  const [zones, setZones] = useState<WaterZone[]>([]);
  const [devices, setDevices] = useState<Device[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [deviceId, setDeviceId] = useState("");
  const [name, setName] = useState("");
  const [zoneId, setZoneId] = useState("");
  const [registering, setRegistering] = useState(false);
  const [justRegistered, setJustRegistered] = useState<DeviceRegisterResult | null>(null);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);

  const isAdmin = user?.role === "admin";

  async function loadAll() {
    if (!token) return;
    try {
      const [z, d] = await Promise.all([api.listZones(token), api.listDevices(token)]);
      setZones(z);
      setDevices(d);
      if (z.length > 0 && !zoneId) setZoneId(z[0].id);
      setError(null);
    } catch {
      setError("Could not load devices.");
    }
  }

  useEffect(() => {
    if (loading) return;
    if (!token) {
      router.replace("/login");
      return;
    }
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, loading, router]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !deviceId.trim() || !name.trim() || !zoneId) return;
    setRegistering(true);
    setJustRegistered(null);
    try {
      const result = await api.registerDevice(token, {
        device_id: deviceId.trim(),
        name: name.trim(),
        zone_id: zoneId,
      });
      setJustRegistered(result);
      setDeviceId("");
      setName("");
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not register device.");
    } finally {
      setRegistering(false);
    }
  }

  async function handleRevoke(device: Device) {
    if (!token) return;
    setBusyId(device.id);
    try {
      await api.revokeDevice(token, device.device_id);
      await loadAll();
    } catch {
      setError(`Could not revoke ${device.device_id}.`);
    } finally {
      setBusyId(null);
    }
  }

  async function handleTest(device: Device) {
    if (!token) return;
    setBusyId(device.id);
    setTestResult(null);
    try {
      setTestResult(await api.testDeviceConnection(token, device.device_id));
    } catch {
      setError(`Could not test connection for ${device.device_id}.`);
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
        <h1 className="text-xl font-semibold text-slate-900">Devices (Hardware)</h1>
        <p className="mt-1 text-sm text-slate-500">
          Real or simulated IoT gateways authorized to submit readings via{" "}
          <code>POST /api/v1/readings/batch</code>, authenticated by device key — not a user login. Physical
          hardware is optional: the same ingestion contract works whether a device is real or a test client
          hitting this API directly.
        </p>

        {error && <div className="mt-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {justRegistered && (
          <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-medium">
              Device &lsquo;{justRegistered.device_id}&rsquo; registered. Copy this API key now — it will not be
              shown again.
            </p>
            <code className="mt-2 block break-all rounded bg-white px-2 py-1 text-xs text-slate-800">
              {justRegistered.api_key}
            </code>
          </div>
        )}

        {isAdmin && (
          <form
            onSubmit={handleRegister}
            className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-sm font-semibold text-slate-900">Register a device</h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Device ID (e.g. GW-001)"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Display name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.code} — {z.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={registering}
              className="mt-3 rounded-md bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {registering ? "Registering…" : "Register device"}
            </button>
          </form>
        )}

        {testResult && (
          <div
            className={`mt-4 rounded-md border px-4 py-3 text-sm ${
              testResult.overall === "PASSED"
                ? "border-green-300 bg-green-50 text-green-900"
                : "border-red-300 bg-red-50 text-red-900"
            }`}
          >
            <p className="font-medium">
              Connection test for {testResult.device_id}: {testResult.overall}
            </p>
            <ul className="mt-2 space-y-1 text-xs">
              {testResult.checks.map((c) => (
                <li key={c.name}>
                  {c.passed ? "✓" : "✗"} {c.name.replace(/_/g, " ")}
                  {c.detail ? ` — ${c.detail}` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
          {devices.length === 0 ? (
            <p className="p-6 text-sm text-slate-400">No devices registered yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="px-6 py-3">Device</th>
                  <th className="px-6 py-3">Zone</th>
                  <th className="px-6 py-3">Online</th>
                  <th className="px-6 py-3">Credential</th>
                  <th className="px-6 py-3">Last heartbeat</th>
                  {isAdmin && <th className="px-6 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => (
                  <tr key={d.id} className="border-b border-slate-100">
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">{d.device_id}</p>
                      <p className="text-xs text-slate-400">{d.name}</p>
                    </td>
                    <td className="px-6 py-3 text-slate-500">
                      {zones.find((z) => z.id === d.zone_id)?.code || d.zone_id.slice(0, 8)}
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={d.is_online ? "ok" : "down"} />
                    </td>
                    <td className="px-6 py-3">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-6 py-3 text-slate-500">
                      {d.last_heartbeat_at ? new Date(d.last_heartbeat_at).toLocaleString() : "Never"}
                    </td>
                    {isAdmin && (
                      <td className="px-6 py-3">
                        <div className="flex gap-2">
                          <button
                            disabled={busyId === d.id}
                            onClick={() => handleTest(d)}
                            className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                          >
                            Test
                          </button>
                          {d.status === "active" && (
                            <button
                              disabled={busyId === d.id}
                              onClick={() => handleRevoke(d)}
                              className="rounded-md border border-red-300 px-2.5 py-1 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50"
                            >
                              Revoke
                            </button>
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
