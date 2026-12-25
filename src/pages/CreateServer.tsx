import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Server,
  ArrowLeft,
  Cpu,
  HardDrive,
  MemoryStick,
  Globe,
  User,
  AlertTriangle,
  Blocks,
  Bot,
  Gamepad2,
  CalendarClock,
  Image as ImageIcon,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import SearchableDropdown from "../components/SearchableDropdown";
import mcDashboardBanner from "../assets/images/mc_dashboard_banner_1798090410516.jpg";

type InstanceType = "minecraft" | "discord-bot" | "game" | "web";

const INSTANCE_TYPES: {
  id: InstanceType;
  label: string;
  desc: string;
  defaultPort: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "minecraft",
    label: "Minecraft Server",
    desc: "Paper / Purpur / Spigot",
    defaultPort: "25565",
    icon: <Blocks size={18} />,
  },
  {
    id: "discord-bot",
    label: "Discord Bot",
    desc: "Node.js 22 runtime",
    defaultPort: "8081",
    icon: <Bot size={18} />,
  },
  {
    id: "game",
    label: "Game Server",
    desc: "Multiplayer game node",
    defaultPort: "25566",
    icon: <Gamepad2 size={18} />,
  },
  {
    id: "web",
    label: "Web Hosting",
    desc: "Fast Nginx static host",
    defaultPort: "8082",
    icon: <Globe size={18} />,
  },
];

export default function CreateServer() {
  const [instanceType, setInstanceType] = useState<InstanceType>("minecraft");
  const [name, setName] = useState("");
  const [ram, setRam] = useState<string>("2");
  const [cpu, setCpu] = useState<string>("100");
  const [disk, setDisk] = useState<string>("10");
  const [port, setPort] = useState<string>("25565");
  const [ipAlias, setIpAlias] = useState<string>("");
  const [bannerUrl, setBannerUrl] = useState<string>("");
  const [durationDays, setDurationDays] = useState<string>("30");
  const [version, setVersion] = useState("1.21.4");
  const [owner, setOwner] = useState("");
  const [versions, setVersions] = useState<string[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [createProgress, setCreateProgress] = useState(0);
  const [totalSystemRam, setTotalSystemRam] = useState<number>(0);
  const [showRamWarning, setShowRamWarning] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();
  const { serverBannerUrl } = useSettings() || {};

  useEffect(() => {
    axios.get("/api/system/paper-versions").then((res) => {
      if (Array.isArray(res.data) && res.data.length > 0) {
        setVersions(res.data);
        setVersion(res.data[0]);
      }
    }).catch(() => {});

    axios.get("/api/system/stats").then((res) => {
      setTotalSystemRam(res.data.totalMemory / (1024 * 1024 * 1024));
    }).catch(() => {});

    axios.get("/api/auth/users").then((res) => {
      if (Array.isArray(res.data)) {
        setUsers(res.data);
        if (res.data.length > 0) {
          const defaultOwner = res.data.find((u: any) => u.id === user?.id)?.id || res.data[0].id;
          setOwner(defaultOwner);
        }
      }
    }).catch(() => {});
  }, [user]);

  const selectType = (t: InstanceType) => {
    setInstanceType(t);
    const meta = INSTANCE_TYPES.find((item) => item.id === t);
    if (meta) setPort(meta.defaultPort);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (totalSystemRam > 0 && Number(ram) > totalSystemRam && !showRamWarning) {
      setShowRamWarning(true);
      return;
    }

    executeSubmit();
  };

  const executeSubmit = async () => {
    setShowRamWarning(false);
    setErrorMsg("");
    setLoading(true);
    setCreateProgress(0);

    const interval = setInterval(() => {
      setCreateProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 5;
      });
    }, 350);

    try {
      const payload: any = {
        name,
        type: instanceType,
        ram: Number(ram),
        cpu: Number(cpu),
        disk: Number(disk),
        port: Number(port),
        ipAlias,
        bannerUrl,
        durationDays: durationDays ? Number(durationDays) : null,
        version:
          instanceType === "discord-bot"
            ? "Node 22"
            : instanceType === "web"
              ? "Nginx"
              : version,
      };
      if (owner) payload.owner = owner;

      await axios.post("/api/servers", payload);

      clearInterval(interval);
      setCreateProgress(100);

      setTimeout(() => {
        navigate("/servers");
      }, 450);
    } catch (e: any) {
      clearInterval(interval);
      setCreateProgress(0);
      setErrorMsg(e.response?.data?.error || "Error creating server instance.");
      setLoading(false);
    }
  };

  const showVersionPicker = instanceType === "minecraft" || instanceType === "game";
  const previewBanner = bannerUrl || serverBannerUrl || mcDashboardBanner;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="p-5 md:p-10 max-w-4xl mx-auto"
    >
      <div className="mb-8">
        <Link
          to="/servers"
          className="inline-flex items-center text-sm font-medium text-zinc-400 hover:text-white transition-colors mb-4"
        >
          <ArrowLeft size={16} className="mr-2" /> Back to Instances
        </Link>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-2">
          Deploy Instance
        </h1>
        <p className="text-zinc-400">
          Launch a Minecraft server, Discord bot, game server, or web hosting site with expiry days and custom banner.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-[#0a0a0c] p-6 md:p-8 rounded-2xl border border-white/5 shadow-2xl space-y-8"
      >
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-400/25 px-4 py-3 text-sm text-red-200"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Instance Type Selector */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-3">Instance Type</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {INSTANCE_TYPES.map((item) => {
              const selected = instanceType === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectType(item.id)}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                    selected
                      ? "bg-white/[0.08] border-white/30 text-white"
                      : "bg-white/[0.02] border-white/[0.07] text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  <div style={selected ? { color: "var(--oa-accent)" } : undefined}>{item.icon}</div>
                  <div>
                    <p className="text-sm font-semibold">{item.label}</p>
                    <p className="text-[11px] text-zinc-500">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2 flex items-center">
            <Server className="w-4 h-4 mr-2" style={{ color: "var(--oa-accent)" }} /> Instance Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-white/[0.02] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-3 text-white outline-none"
            placeholder={
              instanceType === "discord-bot"
                ? "e.g. OA Music Bot"
                : instanceType === "web"
                  ? "e.g. My Hosting Site"
                  : "e.g. Production Survival SMP"
            }
          />
        </div>

        {/* Duration / Expiry Days */}
        <div className="space-y-3">
          <label className="block text-sm font-medium text-zinc-300 flex items-center">
            <CalendarClock className="w-4 h-4 mr-2" style={{ color: "var(--oa-accent)" }} />
            Server Duration (Expiry Days)
          </label>
          <div className="flex flex-wrap gap-2">
            {[
              { label: "30 Days", value: "30" },
              { label: "40 Days", value: "40" },
              { label: "50 Days", value: "50" },
              { label: "90 Days", value: "90" },
              { label: "No Expiry", value: "" },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setDurationDays(opt.value)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                  durationDays === opt.value
                    ? "bg-white text-zinc-900 border-white"
                    : "bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.08]"
                }`}
              >
                {opt.label}
              </button>
            ))}
            <input
              type="number"
              min={1}
              max={3650}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              placeholder="Custom days"
              className="w-32 bg-white/[0.02] border border-white/10 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
            />
          </div>
        </div>

        {/* Specs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-white/[0.015] p-5 rounded-2xl border border-white/[0.05]">
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2 flex items-center">
              <MemoryStick className="w-4 h-4 mr-2 text-purple-400" /> RAM Allocation (GB)
            </label>
            <input
              type="number"
              required
              min={1}
              value={ram}
              onChange={(e) => setRam(e.target.value)}
              className="w-full bg-white/[0.02] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-3 text-white outline-none font-mono"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2 flex items-center">
              <Cpu className="w-4 h-4 mr-2 text-blue-400" /> CPU Limit (%)
            </label>
            <input
              type="number"
              required
              min={10}
              value={cpu}
              onChange={(e) => setCpu(e.target.value)}
              className="w-full bg-white/[0.02] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-3 text-white outline-none font-mono"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2 flex items-center">
              <HardDrive className="w-4 h-4 mr-2 text-emerald-400" /> Disk Limit (GB)
            </label>
            <input
              type="number"
              required
              min={1}
              value={disk}
              onChange={(e) => setDisk(e.target.value)}
              className="w-full bg-white/[0.02] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-3 text-white outline-none font-mono"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2 flex items-center">
              <Globe className="w-4 h-4 mr-2 text-orange-400" /> Network Port
            </label>
            <input
              type="number"
              required
              value={port}
              onChange={(e) => setPort(e.target.value)}
              className="w-full bg-white/[0.02] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-3 text-white outline-none font-mono"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-zinc-300 mb-2 flex items-center">
              <Globe className="w-4 h-4 mr-2 text-indigo-400" /> IP Alias / Domain (optional)
            </label>
            <input
              type="text"
              value={ipAlias}
              onChange={(e) => setIpAlias(e.target.value)}
              placeholder="e.g. play.example.com"
              className="w-full bg-white/[0.02] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-3 text-white outline-none font-mono"
            />
          </div>
        </div>

        {/* Optional Custom Banner */}
        <div className="space-y-3">
          <label className="block text-sm font-medium text-zinc-300 flex items-center">
            <ImageIcon className="w-4 h-4 mr-2" style={{ color: "var(--oa-accent)" }} />
            Custom Server Banner URL (optional)
          </label>
          <div className="relative h-24 rounded-xl overflow-hidden border border-white/10 bg-[#05070d]">
            <img
              src={previewBanner}
              alt="Server banner preview"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-75"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-3">
              <span className="text-sm font-bold text-white">{name || "Server Preview"}</span>
            </div>
          </div>
          <input
            type="text"
            value={bannerUrl}
            onChange={(e) => setBannerUrl(e.target.value)}
            placeholder="Leave empty to use Global Server Banner from Dashboard Settings"
            className="w-full bg-white/[0.02] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-zinc-600 outline-none"
          />
        </div>

        {/* Owner */}
        <div>
          <label className="block text-sm font-medium text-zinc-300 mb-2 flex items-center">
            <User className="w-4 h-4 mr-2 text-indigo-400" /> Assign Server Owner
          </label>
          <SearchableDropdown
            value={owner}
            onChange={setOwner}
            options={users.map((u) => ({
              value: u.id,
              label: `${u.username} ${u.id === user?.id ? "(You)" : `(${u.role})`}`,
            }))}
            placeholder="Select a user..."
            searchPlaceholder="Search users..."
          />
        </div>

        {/* PaperMC Version (Minecraft / Game only) */}
        {showVersionPicker && (
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-2">
              PaperMC Software Version
            </label>
            <SearchableDropdown
              value={version}
              onChange={setVersion}
              options={versions.map((v) => ({ value: v, label: v }))}
              placeholder="Select a version..."
              searchPlaceholder="Search versions..."
              className="font-mono"
            />
          </div>
        )}

        <div className="pt-4 border-t border-white/5">
          {loading && (
            <div className="mb-6 p-4 border border-zinc-800 bg-black/20 rounded-xl">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-blue-400">
                  Creating {instanceType} container...
                </span>
                <span className="text-sm font-mono text-blue-300">{createProgress}%</span>
              </div>
              <div className="w-full bg-zinc-800/50 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300 ease-out"
                  style={{ width: `${createProgress}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-3.5 bg-white text-zinc-900 hover:bg-zinc-200 font-bold rounded-xl transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 flex justify-center items-center cursor-pointer"
          >
            {loading ? "Deploying..." : "Launch Instance"}
          </button>
        </div>
      </form>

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
                    You are allocating <strong className="text-white">{ram}GB</strong> of RAM, while
                    this host has <strong className="text-white">{totalSystemRam.toFixed(1)}GB</strong>{" "}
                    physically available.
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
                  onClick={executeSubmit}
                  className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-400 font-bold rounded-xl transition-colors border border-red-500/30 cursor-pointer"
                >
                  Yes, Proceed Anyway
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
