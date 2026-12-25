import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import {
  Network,
  Plus,
  Trash2,
  Copy,
  Check,
  Terminal,
  ShieldAlert,
  MapPin,
  HardDrive,
  MemoryStick,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface VpsNode {
  id: string;
  name: string;
  host: string;
  port: number;
  location: string;
  memoryGB: number;
  diskGB: number;
  token: string;
  status: string;
  createdAt: string;
}

export default function NodesPage() {
  const { user } = useAuth();
  const [nodes, setNodes] = useState<VpsNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Add node form
  const [name, setName] = useState("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState("8080");
  const [location, setLocation] = useState("India");
  const [memoryGB, setMemoryGB] = useState("16");
  const [diskGB, setDiskGB] = useState("100");
  const [creating, setCreating] = useState(false);

  const fetchNodes = async () => {
    if (user?.role !== "admin") return;
    try {
      const res = await axios.get("/api/system/nodes");
      setNodes(Array.isArray(res.data) ? res.data : []);
    } catch (e: any) {
      setFeedback({ type: "error", message: e.response?.data?.error || "Failed to load nodes." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNodes();
  }, [user]);

  if (user?.role !== "admin") {
    return (
      <div className="p-8 max-w-3xl mx-auto">
        <div className="rounded-2xl bg-red-500/10 border border-red-500/25 p-6 text-red-200 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-red-400" />
          <p className="text-sm">Only administrators can manage VPS nodes.</p>
        </div>
      </div>
    );
  }

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  const handleCreateNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setCreating(true);
    try {
      await axios.post("/api/system/nodes", {
        name,
        host,
        port: Number(port),
        location,
        memoryGB: Number(memoryGB),
        diskGB: Number(diskGB),
      });
      setName("");
      setHost("");
      setFeedback({ type: "success", message: "VPS node registered. Copy the setup command below to configure your VPS." });
      await fetchNodes();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.response?.data?.error || "Failed to add node." });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteNode = async (id: string) => {
    setFeedback(null);
    try {
      await axios.delete(`/api/system/nodes/${id}`);
      setConfirmDeleteId(null);
      await fetchNodes();
    } catch (err: any) {
      setFeedback({ type: "error", message: err.response?.data?.error || "Failed to delete node." });
    }
  };

  const getSetupCommand = (node: VpsNode) =>
    `curl -fsSL https://raw.githubusercontent.com/avinashboy746/Host-arixa/main/install.sh -o install.sh && bash install.sh  # Node: ${node.name} | Token: ${node.token}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="p-5 md:p-10 max-w-7xl mx-auto space-y-8"
    >
      <div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-2">
          VPS Nodes
        </h1>
        <p className="text-zinc-400">
          Register your VPS machines, generate secure node tokens, and copy the node setup command.
        </p>
      </div>

      {/* Add VPS Node Form */}
      <form
        onSubmit={handleCreateNode}
        className="bg-[#0a0a0c] border border-white/5 rounded-2xl p-6 md:p-8 shadow-xl space-y-6"
      >
        <h2 className="text-lg font-bold text-white flex items-center gap-2.5">
          <Plus className="w-5 h-5" style={{ color: "var(--oa-accent)" }} />
          Add VPS Node
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Node Name</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. India-Node-01"
              className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">VPS IP / Hostname</label>
            <input
              required
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="e.g. 203.0.113.10"
              className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white font-mono outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Daemon Port</label>
            <input
              required
              type="number"
              min={1}
              max={65535}
              value={port}
              onChange={(e) => setPort(e.target.value)}
              className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white font-mono outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="India"
              className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">RAM Capacity (GB)</label>
            <input
              required
              type="number"
              min={1}
              value={memoryGB}
              onChange={(e) => setMemoryGB(e.target.value)}
              className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white font-mono outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Disk Capacity (GB)</label>
            <input
              required
              type="number"
              min={1}
              value={diskGB}
              onChange={(e) => setDiskGB(e.target.value)}
              className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white font-mono outline-none"
            />
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`text-sm rounded-xl px-4 py-3 border ${
              feedback.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-red-500/10 border-red-500/30 text-red-300"
            }`}
          >
            {feedback.message}
          </div>
        )}

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-2 bg-white text-zinc-900 hover:bg-zinc-200 font-semibold px-6 py-2.5 rounded-xl text-sm transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
        >
          <Plus size={16} />
          <span>{creating ? "Registering..." : "Register Node & Generate Token"}</span>
        </button>
      </form>

      {/* Nodes List */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2.5">
          <Network className="w-5 h-5" style={{ color: "var(--oa-accent)" }} />
          Registered Nodes ({nodes.length})
        </h2>

        {loading ? (
          <div className="text-sm text-zinc-500 py-10 text-center">Loading nodes...</div>
        ) : nodes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.01] p-12 text-center">
            <Network className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
            <p className="text-white font-semibold mb-1">No VPS Nodes Added Yet</p>
            <p className="text-sm text-zinc-500">
              Add your first VPS above to generate a node token and setup command.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            <AnimatePresence>
              {nodes.map((node) => (
                <motion.div
                  key={node.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-[#0a0a0c] border border-white/[0.07] rounded-2xl p-6 shadow-xl space-y-5"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ background: "var(--oa-accent-soft)", border: "1px solid var(--oa-accent-border)" }}
                      >
                        <Network className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-lg font-bold text-white">{node.name}</h3>
                          <span className="text-xs font-medium text-amber-300 bg-amber-500/10 border border-amber-500/25 px-2.5 py-0.5 rounded">
                            {node.status || "Pending setup"}
                          </span>
                        </div>
                        <p className="text-xs font-mono text-zinc-400 mt-1">
                          {node.host}:{node.port}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 text-xs text-zinc-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin size={14} className="text-zinc-500" /> {node.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <MemoryStick size={14} className="text-zinc-500" /> {node.memoryGB} GB RAM
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                        <HardDrive size={14} className="text-zinc-500" /> {node.diskGB} GB Disk
                      </span>

                      {confirmDeleteId === node.id ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteNode(node.id)}
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(node.id)}
                          className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                          title="Remove node"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Token + Setup snippet */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-4 border-t border-white/[0.06]">
                    <div className="rounded-xl bg-[#05070d] border border-white/[0.08] p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Node Token</p>
                        <p className="text-xs font-mono text-zinc-200 truncate">{node.token}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(node.token, `${node.id}-token`)}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 text-xs text-zinc-200 cursor-pointer"
                      >
                        {copiedId === `${node.id}-token` ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        <span>{copiedId === `${node.id}-token` ? "Copied" : "Copy"}</span>
                      </button>
                    </div>

                    <div className="rounded-xl bg-[#05070d] border border-white/[0.08] p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-zinc-500 mb-1 flex items-center gap-1.5">
                          <Terminal size={12} /> VPS Setup Command
                        </p>
                        <p className="text-xs font-mono text-emerald-300 truncate">{getSetupCommand(node)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(getSetupCommand(node), `${node.id}-cmd`)}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/10 text-xs text-zinc-200 cursor-pointer"
                      >
                        {copiedId === `${node.id}-cmd` ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                        <span>{copiedId === `${node.id}-cmd` ? "Copied" : "Copy"}</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
}
