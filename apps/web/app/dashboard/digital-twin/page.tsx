"use client";

import React, { useEffect, useState } from "react";
import { Twin3D } from "@/components/digital-twin/Twin3D";
import {
  api,
  ApiError,
  HydraulicLink,
  HydraulicNode,
  HydraulicSimulationResult,
  WaterZone,
} from "@/lib/api";

export default function DigitalTwinPage() {
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncSuccess, setSyncSuccess] = useState<string | null>(null);

  const [zones, setZones] = useState<WaterZone[]>([]);
  const [targetZoneId, setTargetZoneId] = useState<string>("");

  // Simulation parameters
  const [leakNode, setLeakNode] = useState<string>("none");
  const [leakArea, setLeakArea] = useState<number>(0.0006);
  const [durationHours, setDurationHours] = useState<number>(24);

  // Simulation result data
  const [simResult, setSimResult] = useState<HydraulicSimulationResult | null>(null);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("J4");

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const fetchBaseline = async () => {
    if (!token) return;
    try {
      setLoading(true);
      setError(null);

      const [zonesData, initialSim] = await Promise.all([
        api.listZones(token),
        api.runHydraulicSimulation(token, {
          network_id: "DMA-01",
          leak_node: null,
          leak_area: 0.0005,
          duration_hours: 24,
        }),
      ]);

      setZones(zonesData);
      if (zonesData.length > 0) {
        setTargetZoneId(zonesData[0].id);
      }
      setSimResult(initialSim);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load hydraulic model");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBaseline();
  }, []);

  const handleRunSimulation = async () => {
    if (!token) return;
    try {
      setSimulating(true);
      setError(null);
      setSyncSuccess(null);

      const res = await api.runHydraulicSimulation(token, {
        network_id: "DMA-01",
        leak_node: leakNode === "none" ? null : leakNode,
        leak_area: leakArea,
        duration_hours: durationHours,
      });

      setSimResult(res);
      setCurrentStep(0);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Simulation execution failed");
    } finally {
      setSimulating(false);
    }
  };

  const handleSyncToZone = async () => {
    if (!token || !targetZoneId) return;
    try {
      setSyncing(true);
      setError(null);
      setSyncSuccess(null);

      const res = await api.syncHydraulicTelemetry(token, {
        zone_id: targetZoneId,
        leak_node: leakNode === "none" ? null : leakNode,
        leak_area: leakArea,
        duration_hours: durationHours,
      });

      setSyncSuccess(
        `Synchronized ${res.records_created.water_readings_created} water readings & ${res.records_created.consumption_readings_created} billing records into zone database!`
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Telemetry synchronization failed");
    } finally {
      setSyncing(false);
    }
  };

  const handleDownloadInp = () => {
    const qNode = leakNode === "none" ? "" : `leak_node=${leakNode}&`;
    const url = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/hydraulics/export-inp?${qNode}leak_area=${leakArea}`;
    window.open(url, "_blank");
  };

  const selectedNode = simResult?.nodes.find((n) => n.id === selectedNodeId) ?? null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-100 font-mono">
              3D Hydraulic Digital Twin
            </h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-mono font-medium bg-cyan-950 text-cyan-400 border border-cyan-800">
              EPANET 2.2 / WNTR
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            District Metered Area (DMA-01) spatial pressure-flow simulation, orifice leak injection, and telemetry sync.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadInp}
            className="px-3 py-2 text-xs font-mono font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition"
          >
            Export .INP Model
          </button>
          <button
            onClick={fetchBaseline}
            className="px-3 py-2 text-xs font-mono font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition"
          >
            Reset Baseline
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/80 border border-rose-800 rounded-md text-rose-300 text-sm font-mono">
          {error}
        </div>
      )}

      {syncSuccess && (
        <div className="p-4 bg-emerald-950/80 border border-emerald-800 rounded-md text-emerald-300 text-sm font-mono">
          ✓ {syncSuccess}
        </div>
      )}

      {/* KPI Cards */}
      {simResult && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 font-mono">
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 uppercase">Total Inflow</div>
            <div className="text-lg font-bold text-slate-100 mt-1">
              {simResult.summary.inflow_total_m3.toLocaleString()} m³
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Reservoir R1 supply</div>
          </div>

          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 uppercase">Authorized Consumption</div>
            <div className="text-lg font-bold text-cyan-400 mt-1">
              {simResult.summary.authorized_consumption_m3.toLocaleString()} m³
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Billed consumer demand</div>
          </div>

          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 uppercase">Physical Loss</div>
            <div className={`text-lg font-bold mt-1 ${simResult.summary.physical_loss_m3 > 0 ? "text-rose-400" : "text-emerald-400"}`}>
              {simResult.summary.physical_loss_m3.toLocaleString()} m³
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Orifice leak volume</div>
          </div>

          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 uppercase">Hydraulic NRW %</div>
            <div className={`text-lg font-bold mt-1 ${simResult.summary.nrw_percentage > 5 ? "text-amber-400" : "text-emerald-400"}`}>
              {simResult.summary.nrw_percentage}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Formula-derived loss</div>
          </div>

          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 uppercase">Min System Pressure</div>
            <div className={`text-lg font-bold mt-1 ${simResult.summary.min_system_pressure_bar < 1.5 ? "text-amber-400" : "text-emerald-400"}`}>
              {simResult.summary.min_system_pressure_bar} bar
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Critical junction pressure</div>
          </div>

          <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg">
            <div className="text-[11px] text-slate-400 uppercase">Max System Pressure</div>
            <div className="text-lg font-bold text-slate-100 mt-1">
              {simResult.summary.max_system_pressure_bar} bar
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Inlet junction head</div>
          </div>
        </div>
      )}

      {/* Main 3D View & Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* 3D Viewport Column */}
        <div className="lg:col-span-3 space-y-4">
          {loading ? (
            <div className="h-[520px] rounded-lg border border-slate-800 bg-slate-950 flex items-center justify-center text-slate-400 font-mono">
              Loading EPANET hydraulic network...
            </div>
          ) : simResult ? (
            <Twin3D
              nodes={simResult.nodes}
              links={simResult.links}
              currentStepIndex={currentStep}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => setSelectedNodeId(id)}
            />
          ) : null}

          {/* Time Scrubber */}
          {simResult && (
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg space-y-2">
              <div className="flex items-center justify-between text-xs font-mono text-slate-300">
                <span className="font-semibold text-slate-400 uppercase">
                  Diurnal Simulation Step: Hour {currentStep} / {simResult.duration_hours - 1}
                </span>
                <span className="text-cyan-400">
                  {String(currentStep).padStart(2, "0")}:00 hrs UTC
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={simResult.duration_hours - 1}
                value={currentStep}
                onChange={(e) => setCurrentStep(parseInt(e.target.value, 10))}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span>00:00 (Night Min)</span>
                <span>06:00 (Morning Peak)</span>
                <span>12:00 (Midday)</span>
                <span>18:00 (Evening Peak)</span>
                <span>23:00 (Late Night)</span>
              </div>
            </div>
          )}
        </div>

        {/* Right Inspector & Simulation Controls */}
        <div className="space-y-4 font-mono text-xs">
          {/* Simulation Controls Card */}
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg space-y-4">
            <div className="font-semibold text-slate-200 uppercase tracking-wider text-xs border-b border-slate-800 pb-2">
              Hydraulic Scenario
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Leak Injection Node</label>
              <select
                value={leakNode}
                onChange={(e) => setLeakNode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="none">None (Closed System / Zero Leak)</option>
                <option value="J4">Junction J4 (Urban Main — High Impact)</option>
                <option value="J7">Junction J7 (Downstream Commercial Sector)</option>
                <option value="J2">Junction J2 (Trunk Line Segment)</option>
                <option value="J6">Junction J6 (Low Elevation Branch)</option>
              </select>
            </div>

            {leakNode !== "none" && (
              <div>
                <label className="block text-slate-400 mb-1">
                  Orifice Area: {(leakArea * 10000).toFixed(1)} cm²
                </label>
                <input
                  type="range"
                  min={0.0001}
                  max={0.002}
                  step={0.0001}
                  value={leakArea}
                  onChange={(e) => setLeakArea(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-slate-800 rounded appearance-none cursor-pointer accent-rose-500"
                />
              </div>
            )}

            <div>
              <label className="block text-slate-400 mb-1">Duration</label>
              <select
                value={durationHours}
                onChange={(e) => setDurationHours(parseInt(e.target.value, 10))}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-slate-200 focus:outline-none"
              >
                <option value={12}>12 Hours</option>
                <option value={24}>24 Hours (Full Diurnal Cycle)</option>
                <option value={48}>48 Hours (Multi-Day Baseline)</option>
              </select>
            </div>

            <button
              onClick={handleRunSimulation}
              disabled={simulating}
              className="w-full py-2 px-3 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-semibold rounded transition shadow-md"
            >
              {simulating ? "Executing WNTR Solver..." : "Run Hydraulic Simulation"}
            </button>
          </div>

          {/* Database Telemetry Sync Card */}
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg space-y-3">
            <div className="font-semibold text-slate-200 uppercase tracking-wider text-xs border-b border-slate-800 pb-2">
              Sync Telemetry to DB
            </div>
            <p className="text-[11px] text-slate-400">
              Converts this physical simulation into actual time-series readings in the database for AI anomaly scoring.
            </p>

            <div>
              <label className="block text-slate-400 mb-1">Target Zone</label>
              <select
                value={targetZoneId}
                onChange={(e) => setTargetZoneId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-slate-200"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} ({z.code})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleSyncToZone}
              disabled={syncing || !targetZoneId}
              className="w-full py-2 px-3 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white font-semibold rounded transition"
            >
              {syncing ? "Writing Telemetry Records..." : "Sync Simulation Readings"}
            </button>
          </div>

          {/* Node Inspector Card */}
          {selectedNode && (
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-lg space-y-2">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="font-bold text-slate-100 uppercase">
                  Node: {selectedNode.id}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                  selectedNode.has_leak ? "bg-rose-950 text-rose-400 border border-rose-800" : "bg-slate-800 text-slate-300"
                }`}>
                  {selectedNode.has_leak ? "LEAK ACTIVE" : selectedNode.type.toUpperCase()}
                </span>
              </div>

              <div className="space-y-1.5 text-[11px] text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Elevation:</span>
                  <span>{selectedNode.elevation} m</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Base Demand:</span>
                  <span>{selectedNode.base_demand_lpm.toFixed(1)} L/min</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Step Pressure:</span>
                  <span className="font-bold text-cyan-400">
                    {selectedNode.pressures_bar?.[currentStep]?.toFixed(2) ?? "N/A"} bar
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">24h Avg Pressure:</span>
                  <span>{selectedNode.avg_pressure_bar.toFixed(2)} bar</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
