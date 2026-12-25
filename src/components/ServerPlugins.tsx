import React, { useEffect, useState } from "react";
import axios from "axios";
import { Puzzle, Search, Download, Trash2, Loader2, Package, CheckCircle2, AlertCircle } from "lucide-react";

interface PluginResult {
  projectId: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  downloads: number;
  iconUrl: string;
  categories: string[];
}

interface InstalledPlugin {
  filename: string;
  size: number;
  updatedAt: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDownloads(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num || 0);
}

export default function ServerPlugins({ serverId, server }: { serverId: string; server?: any }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PluginResult[]>([]);
  const [installed, setInstalled] = useState<InstalledPlugin[]>([]);
  const [searching, setSearching] = useState(false);
  const [installingId, setInstallingId] = useState<string | null>(null);
  const [deletingFile, setDeletingFile] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const loadInstalled = async () => {
    try {
      const res = await axios.get(`/api/servers/${serverId}/plugins/installed`);
      setInstalled(Array.isArray(res.data) ? res.data : []);
    } catch {}
  };

  const runSearch = async (searchText: string) => {
    setSearching(true);
    setFeedback(null);
    try {
      const res = await axios.get(`/api/servers/${serverId}/plugins/search`, {
        params: { q: searchText },
      });
      setResults(Array.isArray(res.data?.hits) ? res.data.hits : []);
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err.response?.data?.error || "Could not search Modrinth plugins right now.",
      });
    } finally {
      setSearching(false);
    }
  };

  useEffect(() => {
    loadInstalled();
    runSearch("essentials");
  }, [serverId]);

  const handleInstall = async (plugin: PluginResult) => {
    setInstallingId(plugin.projectId);
    setFeedback(null);
    try {
      const res = await axios.post(`/api/servers/${serverId}/plugins/install`, {
        projectId: plugin.projectId,
      });
      await loadInstalled();
      setFeedback({
        type: "success",
        message: `Installed ${res.data.filename} (${res.data.versionNumber || "latest"}). Restart your server to load it.`,
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err.response?.data?.error || `Failed to install ${plugin.title}.`,
      });
    } finally {
      setInstallingId(null);
    }
  };

  const handleDelete = async (filename: string) => {
    setDeletingFile(filename);
    setFeedback(null);
    try {
      await axios.delete(`/api/servers/${serverId}/plugins/${encodeURIComponent(filename)}`);
      await loadInstalled();
      setFeedback({ type: "success", message: `Removed ${filename}.` });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err.response?.data?.error || `Failed to remove ${filename}.`,
      });
    } finally {
      setDeletingFile(null);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar text-white">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2.5">
              <Puzzle className="w-6 h-6" style={{ color: "var(--oa-accent)" }} />
              Plugin Installer
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Search and install Paper / Purpur / Spigot plugins directly from Modrinth into{" "}
              <span className="font-mono text-zinc-300">/plugins</span>
              {server?.version ? ` (targeting ${server.version})` : ""}.
            </p>
          </div>
        </div>

        {/* Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plugins (e.g. EssentialsX, LuckPerms, WorldEdit, ViaVersion)..."
              className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-zinc-500 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-6 py-3 rounded-xl bg-white text-zinc-900 hover:bg-zinc-200 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {searching ? "Searching..." : "Search"}
          </button>
        </form>

        {feedback && (
          <div
            role="status"
            className={`flex items-center gap-2.5 text-sm rounded-xl px-4 py-3 border ${
              feedback.type === "success"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-red-500/10 border-red-500/30 text-red-300"
            }`}
          >
            {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Installed Plugins */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
            <Package size={15} /> Installed Plugins ({installed.length})
          </h3>
          {installed.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.01] p-6 text-sm text-zinc-500">
              No `.jar` plugins installed yet. Search below and click Install to add one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {installed.map((file) => (
                <div
                  key={file.filename}
                  className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-mono font-medium text-white truncate" title={file.filename}>
                      {file.filename}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">{formatBytes(file.size)}</p>
                  </div>
                  <button
                    type="button"
                    disabled={deletingFile === file.filename}
                    onClick={() => handleDelete(file.filename)}
                    className="p-2 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                    title="Remove plugin"
                  >
                    {deletingFile === file.filename ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Modrinth Search Results */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Modrinth Catalog
          </h3>

          {searching ? (
            <div className="py-12 flex items-center justify-center text-zinc-400 gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Loading plugins from Modrinth...</span>
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-zinc-500">
              No plugins matched your search.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {results.map((plugin) => (
                <div
                  key={plugin.projectId}
                  className="rounded-2xl bg-[#0e1118] border border-white/[0.07] hover:border-white/20 p-5 flex items-start justify-between gap-4 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-white/[0.05] border border-white/10 shrink-0 flex items-center justify-center">
                      {plugin.iconUrl ? (
                        <img
                          src={plugin.iconUrl}
                          alt={plugin.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Puzzle className="w-5 h-5 text-zinc-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-white text-base truncate">{plugin.title}</h4>
                      <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                        by {plugin.author} · {formatDownloads(plugin.downloads)} downloads
                      </p>
                      <p className="text-xs text-zinc-400 mt-2 line-clamp-2 leading-relaxed">
                        {plugin.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={installingId === plugin.projectId}
                    onClick={() => handleInstall(plugin)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {installingId === plugin.projectId ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Installing</span>
                      </>
                    ) : (
                      <>
                        <Download size={14} />
                        <span>Install</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
