import React, { useEffect, useRef, useState } from "react";
import {
  Terminal as XTerm,
  Trash2,
  Copy,
  Check,
  ArrowDown,
  Send,
  Zap,
} from "lucide-react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import axios from "axios";

const QUICK_COMMANDS_MC = ["list", "save-all", "tps", "stop"];
const QUICK_COMMANDS_BOT = ["status", "restart", "help"];

export default function ServerConsole({ serverId, server }: { serverId: string; server?: any }) {
  const [logs, setLogs] = useState<string[]>([]);
  const [command, setCommand] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [copied, setCopied] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [stats, setStats] = useState({
    cpu: 0,
    ram: 0,
    disk: 0,
    limitRam: 1024,
    limitCpu: 100,
    limitDisk: 10,
  });

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const { token } = useAuth();

  useEffect(() => {
    const socket: Socket = io({
      auth: { token },
    });

    socket.on("connect", () => {
      socket.emit("joinServer", serverId);
      setLogs((prev) => [...prev, "[System] Connected to console stream."]);
    });

    socket.on("log", (data: string) => {
      const lines = data.split(/\r?\n/).filter((line) => line.trim() !== "");
      setLogs((prev) => [...prev, ...lines].slice(-500));
    });

    socket.on("disconnect", () => {
      setLogs((prev) => [...prev, "[System] Disconnected from server."]);
    });

    return () => {
      socket.emit("leaveServer", serverId);
      socket.disconnect();
    };
  }, [serverId, token]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await axios.get(`/api/servers/${serverId}/stats`);
        setStats(res.data);
      } catch (err) {}
    };
    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, [serverId]);

  useEffect(() => {
    if (autoScroll) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, autoScroll]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setAutoScroll(distanceFromBottom < 80);
  };

  const dispatchCommand = async (cmdText: string) => {
    const cmd = cmdText.trim();
    if (!cmd) return;
    setHistory((prev) => [cmd, ...prev.filter((item) => item !== cmd)].slice(0, 30));
    setHistoryIndex(-1);
    setCommand("");
    try {
      await axios.post(`/api/servers/${serverId}/command`, { command: cmd });
    } catch (e) {
      setLogs((prev) => [...prev, "[System Error] Failed to send command"]);
    }
  };

  const sendCommand = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatchCommand(command);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIndex = Math.min(historyIndex + 1, history.length - 1);
      setHistoryIndex(nextIndex);
      setCommand(history[nextIndex]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setCommand("");
        return;
      }
      const nextIndex = historyIndex - 1;
      setHistoryIndex(nextIndex);
      setCommand(history[nextIndex]);
    }
  };

  const handleCopyLogs = async () => {
    try {
      const cleaned = logs
        .map((l) => l.replace(/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g, ""))
        .join("\n");
      await navigator.clipboard.writeText(cleaned);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const scrollToBottom = () => {
    setAutoScroll(true);
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const formatLogLine = (rawLog: string) => {
    const log = rawLog.replace(/\x1B(?:[@-Z\\-_]|\[[0-?]*[ -/]*[@-~])/g, "");
    const timestampMatch = log.match(/^(\[\d{2}:\d{2}:\d{2}\s[^\]]+\]|\d{2}:\d{2}:\d{2})/);
    let levelClass = "text-gray-300";
    if (log.includes("INFO")) levelClass = "text-blue-300";
    if (log.includes("WARN")) levelClass = "text-amber-300";
    if (log.includes("ERROR") || log.includes("Exception") || log.includes("FATAL")) {
      levelClass = "text-red-400";
    }
    if (log.startsWith(">")) levelClass = "text-emerald-400 font-semibold";
    if (log.startsWith("[System]")) levelClass = "text-sky-300/90";

    if (timestampMatch) {
      const prefix = timestampMatch[0];
      const rest = log.substring(prefix.length);
      return (
        <span className={`break-words whitespace-pre-wrap flex-1 ${levelClass}`}>
          <span className="text-zinc-500 mr-2">{prefix}</span>
          {rest}
        </span>
      );
    }
    return <span className={`break-words whitespace-pre-wrap flex-1 ${levelClass}`}>{log}</span>;
  };

  const isBot = server?.type === "discord-bot";
  const quickCommands = isBot ? QUICK_COMMANDS_BOT : QUICK_COMMANDS_MC;

  return (
    <div className="flex flex-col flex-1 bg-[#0a0a0c] h-full min-h-[460px] overflow-y-auto custom-scrollbar p-3 md:p-6 text-white">
      <div className="flex flex-col w-full max-w-6xl mx-auto gap-4 flex-1 min-h-0">
        {/* Console Window */}
        <div className="flex flex-col flex-1 min-h-[380px] md:min-h-[460px] max-h-[68vh] bg-[#05070c] border border-white/[0.08] rounded-2xl overflow-hidden shadow-2xl">
          {/* Toolbar */}
          <div className="px-4 py-2.5 bg-[#090c14] border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
              <XTerm size={14} style={{ color: "var(--oa-accent)" }} />
              <span>Live Console</span>
              <span className="text-zinc-600">·</span>
              <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                {logs.length} lines
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyLogs}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 text-xs transition-colors cursor-pointer"
                title="Copy logs"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/15 hover:text-red-300 text-zinc-300 text-xs transition-colors cursor-pointer"
                title="Clear console"
              >
                <Trash2 size={13} />
                <span className="hidden sm:inline">Clear</span>
              </button>
              <button
                type="button"
                onClick={scrollToBottom}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 text-xs transition-colors cursor-pointer"
                title="Scroll to bottom"
              >
                <ArrowDown size={13} />
                <span className="hidden sm:inline">Bottom</span>
              </button>
            </div>
          </div>

          {/* Log Stream */}
          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto p-4 font-mono text-xs md:text-[13px] custom-scrollbar leading-relaxed"
          >
            {logs.length === 0 ? (
              <p className="text-zinc-600 text-xs">
                Console cleared. Output will appear here automatically.
              </p>
            ) : (
              logs.map((log, i) => (
                <div
                  key={i}
                  className="flex py-0.5 hover:bg-white/[0.025] px-2 -mx-2 rounded transition-colors group"
                >
                  <span className="text-zinc-600 mr-3 select-none shrink-0 w-9 text-right pr-2.5 border-r border-white/[0.06] opacity-55 group-hover:opacity-100 tabular-nums">
                    {String(i + 1).padStart(4, "0")}
                  </span>
                  {formatLogLine(log)}
                </div>
              ))
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Commands Bar */}
          {server?.type !== "web" && (
            <div className="px-3 py-2 bg-[#080b12] border-t border-white/[0.05] flex flex-wrap items-center gap-1.5 shrink-0">
              <span className="text-[11px] text-zinc-500 flex items-center gap-1 mr-1">
                <Zap size={12} /> Quick:
              </span>
              {quickCommands.map((qc) => (
                <button
                  key={qc}
                  type="button"
                  onClick={() => dispatchCommand(qc)}
                  className="px-2.5 py-1 rounded-md bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.07] font-mono text-[11px] text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  {qc}
                </button>
              ))}
              <span className="ml-auto text-[11px] text-zinc-600 hidden sm:inline">
                Use ↑ / ↓ for history
              </span>
            </div>
          )}

          {/* Input */}
          <form onSubmit={sendCommand} className="p-2.5 bg-[#090c14] flex gap-2 shrink-0 border-t border-white/[0.07]">
            <div className="flex-1 flex items-center bg-[#04060b] rounded-xl px-3.5 border border-white/10 focus-within:border-blue-500/60 transition-colors">
              <span className="text-emerald-400 font-mono mr-2.5 select-none text-xs sm:text-sm">
                &gt;_
              </span>
              <input
                type="text"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                onKeyDown={handleKeyDown}
                className="flex-1 bg-transparent py-2.5 text-gray-200 focus:outline-none font-mono text-xs sm:text-sm"
                placeholder="Type a command and press Enter..."
                spellCheck={false}
                autoComplete="off"
              />
            </div>
            <button
              type="submit"
              disabled={!command.trim()}
              className="px-4 sm:px-5 py-2.5 rounded-xl text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              style={{
                background: "var(--oa-accent-soft)",
                border: "1px solid var(--oa-accent-border)",
              }}
            >
              <Send size={14} />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>

        {/* Live Resource Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 shrink-0">
          <div className="bg-[#0e1118] border border-white/[0.07] rounded-xl p-4">
            <div className="flex justify-between items-center mb-2">
              <p className="text-zinc-500 text-[11px] font-semibold uppercase tracking-wider">CPU</p>
              <p className="text-sm text-zinc-200 font-mono tabular-nums">{stats.cpu.toFixed(1)}%</p>
            </div>
            <div className="w-full bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${Math.min((stats.cpu / (stats.limitCpu || 100)) * 100, 100)}%`,
                  background: "var(--oa-accent)",
                }}
              />
            </div>
          </div>

          <div className="bg-[#0e1118] border border-white/[0.07] rounded-xl p-4">
            <div className="flex justify-between items-center mb-2">
              <p className="text-zinc-500 text-[11px] font-semibold uppercase tracking-wider">RAM</p>
              <p className="text-sm text-zinc-200 font-mono tabular-nums">
                {Math.floor(stats.ram)} MB
              </p>
            </div>
            <div className="w-full bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{
                  width: `${Math.min((stats.ram / (stats.limitRam || 1024)) * 100, 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="bg-[#0e1118] border border-white/[0.07] rounded-xl p-4">
            <div className="flex justify-between items-center mb-2">
              <p className="text-zinc-500 text-[11px] font-semibold uppercase tracking-wider">Disk</p>
              <p className="text-sm text-zinc-200 font-mono tabular-nums">
                {stats.disk.toFixed(1)} GB
              </p>
            </div>
            <div className="w-full bg-white/[0.06] h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-amber-500 h-full transition-all duration-500"
                style={{
                  width: `${Math.min((stats.disk / (stats.limitDisk || 10)) * 100, 100)}%`,
                }}
              />
            </div>
          </div>

          <div className="bg-[#0e1118] border border-white/[0.07] rounded-xl p-4 flex flex-col justify-center">
            <p className="text-zinc-500 text-[11px] font-semibold uppercase tracking-wider mb-1">
              Runtime / Version
            </p>
            <p className="text-sm text-zinc-200 font-mono truncate">{server?.version || "Unknown"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
