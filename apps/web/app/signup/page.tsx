"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError } from "@/lib/api";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");
  const [password, setPassword] = useState("");
  const [requestedRole, setRequestedRole] = useState("operator");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.signup({
        email,
        password,
        full_name: fullName,
        organization: organization || undefined,
        requested_role: requestedRole,
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Registration failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 bg-slate-50">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">SmartNRW Access Request</h1>
        <p className="mt-1 text-sm text-slate-500">
          Utility Personnel Self-Registration — Pending Admin Approval
        </p>

        {success ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
              <h2 className="font-semibold text-emerald-800">Registration Submitted Successfully</h2>
              <p className="mt-1 text-emerald-700">
                Your account for <span className="font-mono">{email}</span> has been created in{" "}
                <span className="font-semibold">PENDING</span> status. An administrator must approve
                your account before access to telemetry and operations is granted.
              </p>
            </div>
            <button
              onClick={() => router.push("/login")}
              className="w-full rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Return to Login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                placeholder="e.g. Rajesh Kumar"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Official Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                placeholder="name@waterboard.gov.in"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Organization / Division</label>
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                placeholder="e.g. Bangalore Water Supply Board — Zone 1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Requested Operational Role</label>
              <select
                value={requestedRole}
                onChange={(e) => setRequestedRole(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="operator">Operator (Alert handling, maintenance updates)</option>
                <option value="engineer">Engineer (Hydraulics, simulations, analytics)</option>
                <option value="viewer">Viewer (Read-only monitoring dashboard)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            {error && (
              <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {submitting ? "Submitting request…" : "Submit Access Request"}
            </button>

            <div className="text-center pt-2">
              <a href="/login" className="text-xs text-brand-600 hover:underline">
                Already registered? Sign in
              </a>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
