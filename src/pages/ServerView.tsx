import React, { useEffect, useState } from "react";
import { useParams, Link, Routes, Route, useLocation } from "react-router-dom";
import axios from "axios";
import {
  Terminal,
  Folder,
  Play,
  Square,
  RefreshCw,
  ArrowLeft,
  Sliders,
  Archive,
  AlertTriangle,
  Copy,
  Check,
  Puzzle,
  Settings,
  CalendarClock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "../context/SettingsContext";
import { getDaysRemaining } from "../data/hostingCategories";
import mcDashboardBanner from "../assets/images/mc_dashboard_banner_1798090410516.jpg";

import ServerConsole from "../components/ServerConsole";
import FileManager from "../components/FileManager";
import ServerSettings from "../components/ServerSettings";
import ServerProperties from "../components/ServerProperties";
import ServerBackups from "../components/ServerBackups";
import ServerPlugins from "../components/ServerPlugins";

const TYPE_LABELS: Record<string, string> = {
  minecraft: "Minecraft",
  "discord-bot": "Discord Bot",
  game: "Game Server",
  web: "Web Hosting",
};

export default function ServerView() {
  const { id } = useParams();
  const [server, setServer] = useState<any>(null);
  const [totalSystemRam, setTotalSystemRam] = useState<number>(0);
  const [showRamWarning, setShowRamWarning] = useState(false);
  const [copied, setCopied] = useState(false);
  const location = useLocation();
  const { serverBannerUrl } = useSettings() || {};

  const handleCopyIp = () => {
    if (!server) return;
    const textToCopy = server.ipAlias
      ? `${server.ipAlias}:${server.port}`
      : `${window.location.hostname}:${server.port}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fetchServer = async () => {
    try {
      const res = await axios.get(`/api/servers/${id}`);
      setServer(res.data);
    } catch (e) {}
  };

  useEffect(() => {
    fetchServer();
    axios
      .get("/api/system/stats")
      .then((res) => {
        setTotalSystemRam(res.data.totalMemory / (1024 * 1024 * 1024));
      })
      .catch(() => {});
    const interval = setInterval(fetchServer, 5000);
    return () => clearInterval(interval);
  }, [id]);

  const executeAction = async (action: string) => {
    try {
      await axios.post(`/api/servers/${id}/${action}`);
      fetchServer();
    } catch (e) {}
  };

  const handleAction = async (action: string) => {
    if (action === "start" && totalSystemRam > 0 && server?.ram > totalSystemRam && !showRamWarning) {
      setShowRamWarning(true);
      return;
    }
    executeAction(action);
  };

  if (!server) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <motion.div
          animate={{ scale: [1, 1.2, 1], rotate: [0, 180, 360] }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-2 border-indigo-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  const activeBanner = server.bannerUrl || serverBannerUrl || mcDashboardBanner;
  const daysLeft = getDaysRemaining(server.expiresAt);
  const typeLabel = TYPE_LABELS[server.type || "minecraft"] || "Minecraft";

  const tabs = [
    { name: "Console", path: `/servers/${id}`, exactPath: "", icon: <Terminal size={18} /> },
    { name: "Plugins", path: `/servers/${id}/plugins`, exactPath: "plugins", icon: <Puzzle size={18} /> },
    { name: "Properties", path: `/servers/${id}/properties`, exactPath: "properties", icon: <Sliders size={18} /> },
    { name: "Files", path: `/servers/${id}/files`, exactPath: "files", icon: <Folder size={18} /> },
    { name: "Settings", path: `/servers/${id}/settings`, exactPath: "settings", icon: <Settings size={18} /> },
    { name: "Backup", path: `/servers/${id}/backup`, exactPath: "backup", icon: <Archive size={18} /> },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col h-full bg-transparent"
    >
      {/* Banner-backed Server Header */}
      <div className="relative border-b border-white/10 p-3 md:px-5 md:py-4 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-3 shrink-0 shadow-xl z-20 overflow-hidden bg-[#070a12]">
        <img
          src={activeBanner}
          alt=""
          referrerPolicy="no-referrer"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#05080f]/95 via-[#070c16]/85 to-[#05080f]/90 pointer-events-none"
          aria-hidden="true"
        />

        {/* Left Side: Info */}
        <div className="relative z-10 flex items-center justify-between w-full xl:w-auto">
          <div className="flex items-center space-x-3 min-w-0">
            <Link
              to="/servers"
              className="p-2 bg-black/40 hover:bg-black/60 border border-white/10 shadow-sm rounded-xl text-zinc-300 hover:text-white transition-all shrink-0"
            >
              <ArrowLeft size={16} />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h1 className="text-base md:text-lg font-bold tracking-tight text-white leading-none truncate">
                  {server.name}
                </h1>
                <span className="text-[11px] font-medium text-zinc-300 bg-white/10 border border-white/10 px-2 py-0.5 rounded-md">
                  {typeLabel}
                </span>
                {daysLeft !== null && (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-mono font-medium ${
                      daysLeft <= 0
                        ? "text-red-400"
                        : daysLeft <= 7
                          ? "text-amber-300"
                          : "text-emerald-300"
                    }`}
                  >
                    <CalendarClock size={12} />
                    {daysLeft <= 0 ? "Expired" : `${daysLeft}d left`}
                  </span>
                )}
              </div>

              <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mt-1.5">
                <span className="flex h-2 w-2 relative">
                  {server.status === "online" && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  )}
                  <span
                    className={`relative inline-flex rounded-full h-2 w-2 ${
                      server.status === "online" ? "bg-emerald-500" : "bg-zinc-500"
                    }`}
                  />
                </span>
                <span className="text-[11px] md:text-xs font-medium text-zinc-300 capitalize">
                  {server.status}
                </span>
                <span className="text-xs text-zinc-600">•</span>
                <button
                  onClick={handleCopyIp}
                  className="flex items-center space-x-1.5 px-2 py-0.5 rounded-md hover:bg-white/10 transition-colors group cursor-pointer -ml-1"
                  title="Copy Connection Info"
                >
                  <span className="text-[11px] md:text-xs font-mono text-zinc-300 group-hover:text-white transition-colors">
                    {server.ipAlias ? `${server.ipAlias}:${server.port}` : server.port}
                  </span>
                  {copied ? (
                    <Check size={12} className="text-emerald-400" />
                  ) : (
                    <Copy size={12} className="text-zinc-400 group-hover:text-white transition-colors" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center space-x-1.5 xl:hidden shrink-0">
            {server.status !== "online" ? (
              <button
                onClick={() => handleAction("start")}
                className="p-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-lg border border-emerald-500/30 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={() => handleAction("stop")}
                className="p-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg border border-red-500/30 cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => handleAction("restart")}
              className="p-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 rounded-lg border border-orange-500/30 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right Side: Tabs + Actions */}
        <div className="relative z-10 flex flex-col md:flex-row items-center w-full xl:w-auto gap-2 md:gap-3">
          <div className="flex bg-black/45 backdrop-blur-md p-1 rounded-xl border border-white/10 w-full md:w-auto overflow-x-auto custom-scrollbar">
            {tabs.map((tab) => {
              const isActive = location.pathname === tab.path || location.pathname === `${tab.path}/`;
              return (
                <Link
                  key={tab.name}
                  to={tab.path}
                  className={`flex flex-1 md:flex-none items-center justify-center space-x-1.5 px-3 py-1.5 text-[11px] md:text-xs font-medium transition-colors rounded-lg whitespace-nowrap ${
                    isActive
                      ? "bg-white/15 text-white shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200 hover:bg-white/5"
                  }`}
                >
                  <div className="hidden sm:block" style={isActive ? { color: "var(--oa-accent)" } : undefined}>
                    {React.cloneElement(tab.icon, { size: 14 })}
                  </div>
                  <span>{tab.name}</span>
                </Link>
              );
            })}
          </div>

          <div className="hidden xl:flex items-center space-x-2">
            {server.status !== "online" ? (
              <button
                onClick={() => handleAction("start")}
                className="px-3.5 py-2 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 font-semibold rounded-xl transition-colors border border-emerald-500/30 flex items-center text-xs shadow-sm cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 mr-1.5" /> Start
              </button>
            ) : (
              <button
                onClick={() => handleAction("stop")}
                className="px-3.5 py-2 bg-red-500/15 hover:bg-red-500/25 text-red-400 font-semibold rounded-xl transition-colors border border-red-500/30 flex items-center text-xs shadow-sm cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 mr-1.5" /> Stop
              </button>
            )}
            <button
              onClick={() => handleAction("restart")}
              className="p-2 bg-orange-500/15 hover:bg-orange-500/25 text-orange-400 font-medium rounded-xl transition-colors border border-orange-500/30 flex items-center shadow-sm cursor-pointer"
              title="Restart Unit"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 relative flex flex-col min-h-0 bg-transparent isolate">
        <div className="flex-1 flex flex-col relative overflow-hidden bg-[#0a0a0c]">
          <Routes>
            <Route path="/" element={<ServerConsole serverId={id!} server={server} />} />
            <Route path="/plugins" element={<ServerPlugins serverId={id!} server={server} />} />
            <Route path="/properties" element={<ServerProperties serverId={id!} />} />
            <Route path="/files" element={<FileManager serverId={id!} />} />
            <Route
              path="/settings"
              element={<ServerSettings serverId={id!} server={server} onUpdated={fetchServer} />}
            />
            <Route path="/backup" element={<ServerBackups serverId={id!} />} />
          </Routes>
        </div>
      </div>

      <AnimatePresence>
        {showRamWarning && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-[#121214] border border-red-500/30 shadow-2xl shadow-red-500/10 rounded-2xl p-6 max-w-md w-full relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-amber-500" />
              <div className="flex items-start mb-4">
                <div className="bg-red-500/10 p-3 rounded-full mr-4">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white mb-1">High RAM Allocation</h3>
                  <p className="text-zinc-400 text-sm leading-relaxed">
                    This instance is configured to use up to <strong className="text-white">{server?.ram}GB</strong>{" "}
                    of RAM, but this system only has{" "}
                    <strong className="text-white">{totalSystemRam.toFixed(1)}GB</strong> physically available.
                  </p>
                  <p className="text-zinc-400 text-sm leading-relaxed mt-2">
                    The container uses memory on-demand, but if actual memory usage exceeds the host&apos;s physical
                    RAM, the server will crash/be terminated by the OS.
                  </p>
                </div>
              </div>
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setShowRamWarning(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-white font-medium rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowRamWarning(false);
                    executeAction("start");
                  }}
                  className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold rounded-xl transition-colors border border-red-500/30 cursor-pointer"
                >
                  Start Anyway
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
