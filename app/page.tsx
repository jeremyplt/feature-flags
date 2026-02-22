"use client";
import { useState, useEffect } from "react";

interface Flag {
  id: string;
  name: string;
  key: string;
  enabled: boolean;
  description: string;
  env: "production" | "staging" | "development";
  percentage: number; // rollout %
  createdAt: string;
}

const uid = () => Math.random().toString(36).slice(2, 9);
const KEY = "feature-flags-data";

const envColors: Record<string, string> = {
  production: "bg-red-500/20 text-red-400",
  staging: "bg-yellow-500/20 text-yellow-400",
  development: "bg-blue-500/20 text-blue-400",
};

export default function Home() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filterEnv, setFilterEnv] = useState("all");
  const [form, setForm] = useState({ name: "", key: "", description: "", env: "development" as Flag["env"], percentage: 100 });

  useEffect(() => { const s = localStorage.getItem(KEY); if (s) setFlags(JSON.parse(s)); }, []);
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(flags)); }, [flags]);

  const add = () => {
    if (!form.name || !form.key) return;
    setFlags([{ id: uid(), ...form, enabled: false, createdAt: new Date().toISOString() }, ...flags]);
    setForm({ name: "", key: "", description: "", env: "development", percentage: 100 });
    setShowForm(false);
  };

  const toggle = (id: string) => setFlags(flags.map((f) => f.id === id ? { ...f, enabled: !f.enabled } : f));
  const remove = (id: string) => setFlags(flags.filter((f) => f.id !== id));
  const updatePct = (id: string, pct: number) => setFlags(flags.map((f) => f.id === id ? { ...f, percentage: pct } : f));

  const filtered = flags.filter((f) => {
    if (filterEnv !== "all" && f.env !== filterEnv) return false;
    if (search && !f.name.toLowerCase().includes(search.toLowerCase()) && !f.key.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const exportJSON = () => {
    const obj: Record<string, { enabled: boolean; percentage: number }> = {};
    flags.forEach((f) => { obj[f.key] = { enabled: f.enabled, percentage: f.percentage }; });
    navigator.clipboard.writeText(JSON.stringify(obj, null, 2));
    alert("Copied JSON config!");
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">🚩 Feature Flags</h1>
          <p className="text-gray-400">{flags.filter((f) => f.enabled).length} active / {flags.length} total</p>
        </div>
        <div className="flex gap-2">
          <button onClick={exportJSON} className="bg-gray-800 hover:bg-gray-700 px-3 py-2 rounded-lg text-sm">📋 Export JSON</button>
          <button onClick={() => setShowForm(!showForm)} className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm">+ New Flag</button>
        </div>
      </div>

      {showForm && (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 mb-6">
          <div className="grid grid-cols-2 gap-4 mb-4">
            <input placeholder="Flag name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, key: e.target.value.toLowerCase().replace(/\s+/g, "_") })} className="bg-gray-800 rounded-lg px-3 py-2 text-sm" />
            <input placeholder="flag_key" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} className="bg-gray-800 rounded-lg px-3 py-2 text-sm font-mono" />
            <select value={form.env} onChange={(e) => setForm({ ...form, env: e.target.value as Flag["env"] })} className="bg-gray-800 rounded-lg px-3 py-2 text-sm">
              <option value="development">Development</option>
              <option value="staging">Staging</option>
              <option value="production">Production</option>
            </select>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">Rollout:</span>
              <input type="range" min={0} max={100} value={form.percentage} onChange={(e) => setForm({ ...form, percentage: Number(e.target.value) })} className="flex-1" />
              <span className="text-sm w-10">{form.percentage}%</span>
            </div>
          </div>
          <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full bg-gray-800 rounded-lg px-3 py-2 text-sm mb-4" />
          <button onClick={add} className="bg-blue-600 hover:bg-blue-500 px-4 py-2 rounded-lg text-sm">Create</button>
        </div>
      )}

      <div className="flex gap-3 mb-6">
        <input placeholder="Search flags..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm" />
        {["all", "development", "staging", "production"].map((e) => (
          <button key={e} onClick={() => setFilterEnv(e)} className={`px-3 py-2 rounded-lg text-sm capitalize ${filterEnv === e ? "bg-blue-600" : "bg-gray-800"}`}>{e}</button>
        ))}
      </div>

      <div className="space-y-2">
        {filtered.map((f) => (
          <div key={f.id} className="bg-gray-900 rounded-xl p-4 border border-gray-800 flex items-center gap-4">
            <button onClick={() => toggle(f.id)} className={`w-12 h-6 rounded-full relative transition-colors ${f.enabled ? "bg-green-500" : "bg-gray-700"}`}>
              <div className={`w-5 h-5 rounded-full bg-white absolute top-0.5 transition-all ${f.enabled ? "left-6" : "left-0.5"}`} />
            </button>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{f.name}</span>
                <code className="text-xs text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded">{f.key}</code>
                <span className={`text-xs px-2 py-0.5 rounded ${envColors[f.env]}`}>{f.env}</span>
              </div>
              {f.description && <div className="text-sm text-gray-400 mt-1">{f.description}</div>}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <input type="range" min={0} max={100} value={f.percentage} onChange={(e) => updatePct(f.id, Number(e.target.value))} className="w-20" />
              <span className="w-10 text-gray-400">{f.percentage}%</span>
            </div>
            <button onClick={() => remove(f.id)} className="text-red-400 hover:text-red-300 text-sm">Delete</button>
          </div>
        ))}
        {filtered.length === 0 && <div className="text-center py-8 text-gray-500">No flags found. Create one to get started.</div>}
      </div>
    </main>
  );
}
