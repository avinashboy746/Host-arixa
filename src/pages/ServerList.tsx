import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { Server, Plus, Blocks, Bot, Gamepad2, Globe, CalendarClock } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import ServerLiveStats from "../components/ServerLiveStats";
import mcDashboardBanner from "../assets/images/mc_dashboard_banner_1798090410516.jpg";
import { getDaysRemaining } from "../data/hostingCategories";

const TYPE_META: Record<string, { label: string; icon: React.ReactNode }> = {
  minecraft: { label: "Minecraft", icon: <Blocks size={14} /> },
  "discord-bot": { label: "Discord Bot", icon: <Bot size={14} /> },
  game: { label: "Game Server", icon: <Gamepad2 size={14} /> },
  web: { label: "Web Hosting", icon: <Globe size={14} /> },
};

export default function ServerList() {
  const [servers, setServers] = useState<any[]>([]);
  const { user } = useAuth();
  const { serverBannerUrl } = useSettings() || {};

  const fetchServers = async () => {
    try {
      const res = await axios.get("/api/servers");
      setServers(Array.isArray(res.data) ? res.data : []);
    } catch (e) {}
  };

  useEffect(() => {
    fetchServers();
    const interval = setInterval(fetchServers, 5000);
    return () => clearInterval(interval);
  }, []);

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 },
    },
  };

  const itemAnim = {
    hidden: { opacity: 0, y: 18 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="p-5 md:p-10 max-w-7xl mx-auto"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-2">
            Instances
          </h1>
          <p className="text-zinc-400">
            Manage your Minecraft servers, Discord bots, game instances, and web hosting.
          </p>
        </div>
        {user?.role === "admin" && (
          <Link
            to="/servers/create"
            className="px-5 py-2.5 bg-white text-black font-semibold rounded-xl hover:bg-zinc-200 transition-colors shadow-lg shadow-white/10 text-sm whitespace-nowrap inline-flex items-center self-start md:self-auto"
          >
            <Plus size={18} className="mr-2" />
            New Instance
          </Link>
        )}
      </div>

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6"
      >
        {servers.map((server) => {
          const banner = server.bannerUrl || serverBannerUrl || mcDashboardBanner;
          const typeInfo = TYPE_META[server.type || "minecraft"] || TYPE_META.minecraft;
          const daysLeft = getDaysRemaining(server.expiresAt);
          const isOnline = server.status === "online";

          return (
            <motion.div
              variants={itemAnim}
              key={server.id}
              className="bg-[#0a0d14] rounded-2xl border border-white/[0.08] hover:border-white/20 overflow-hidden shadow-xl transition-all group flex flex-col"
            >
              <Link to={`/servers/${server.id}`} className="flex flex-col flex-1">
                {/* Minecraft Banner Header */}
                <div className="relative h-32 w-full overflow-hidden bg-[#060910]">
                  <img
                    src={banner}
                    alt={`${server.name} banner`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105 opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-[#0a0d14]/45 to-black/25" />

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-black/55 backdrop-blur-md border border-white/15 px-2.5 py-1 rounded-lg">
                      {typeInfo.icon}
                      {typeInfo.label}
                    </span>

                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white bg-black/55 backdrop-blur-md border border-white/15 px-2.5 py-1 rounded-lg capitalize">
                      <span className="relative flex h-2 w-2">
                        {isOnline && (
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        )}
                        <span
                          className={`relative inline-flex rounded-full h-2 w-2 ${
                            isOnline ? "bg-emerald-500" : "bg-zinc-500"
                          }`}
                        />
                      </span>
                      {server.status}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <h2 className="font-bold tracking-tight text-white text-lg truncate drop-shadow">
                      {server.name}
                    </h2>
                    {daysLeft !== null && (
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-mono font-medium shrink-0 ${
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
                </div>

                {/* Specs Grid */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm tabular-nums">
                    <div>
                      <p className="text-zinc-500 text-[10px] mb-1 font-medium uppercase tracking-wider">CPU</p>
                      <p className="font-mono text-zinc-200 text-xs">{server.cpu || 100}%</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 text-[10px] mb-1 font-medium uppercase tracking-wider">RAM</p>
                      <ServerLiveStats serverId={server.id} limitRam={server.ram} status={server.status} />
                    </div>
                    <div>
                      <p className="text-zinc-500 text-[10px] mb-1 font-medium uppercase tracking-wider">Disk</p>
                      <p className="font-mono text-zinc-200 text-xs">{server.disk || 10} GB</p>
                    </div>
                    <div>
                      <p className="text-zinc-500 text-[10px] mb-1 font-medium uppercase tracking-wider">Version</p>
                      <p className="text-zinc-200 font-mono text-xs truncate" title={server.version}>
                        {server.version}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-mono truncate">
                      {server.ipAlias ? `${server.ipAlias}:${server.port}` : `Port ${server.port}`}
                    </span>
                    <span className="font-medium shrink-0 ml-2" style={{ color: "var(--oa-accent)" }}>
                      Open Console →
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}

        {servers.length === 0 && (
          <motion.div
            variants={itemAnim}
            className="col-span-full py-28 flex flex-col items-center justify-center text-zinc-500 border border-dashed border-white/10 rounded-3xl bg-white/[0.01]"
          >
            <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mb-6">
              <Server className="w-8 h-8 opacity-50" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">No Instances Running</h3>
            <p className="max-w-sm text-center mb-6 text-sm">
              You haven&apos;t deployed any servers yet. Create one to start managing your instances.
            </p>
            {user?.role === "admin" && (
              <Link
                to="/servers/create"
                className="px-5 py-2.5 bg-white text-black font-semibold rounded-xl hover:bg-zinc-200 transition-colors shadow-lg shadow-white/10 text-sm"
              >
                Deploy your first server
              </Link>
            )}
          </motion.div>
        )}
      </motion.div>
    </motion.div>
  );
}
