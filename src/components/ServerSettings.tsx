import React, { useState, useEffect } from "react";
import {
  Trash2,
  AlertTriangle,
  User,
  Save,
  Globe,
  Image as ImageIcon,
  CalendarClock,
  Upload,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { getDaysRemaining } from "../data/hostingCategories";
import mcDashboardBanner from "../assets/images/mc_dashboard_banner_1798090410516.jpg";
import SearchableDropdown from "./SearchableDropdown";

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      return reject(new Error("Please pick an image file (PNG, JPG, WebP, or GIF)."));
    }
    if (file.size > 1_200_000) {
      return reject(new Error("Image must be under 1.2 MB."));
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export default function ServerSettings({
  serverId,
  server,
  onUpdated,
}: {
  serverId: string;
  server: any;
  onUpdated?: () => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [owner, setOwner] = useState(server?.owner || "");
  const [ipAlias, setIpAlias] = useState(server?.ipAlias || "");
  const [bannerUrl, setBannerUrl] = useState(server?.bannerUrl || "");
  const [durationDays, setDurationDays] = useState(
    server?.durationDays ? String(server.durationDays) : ""
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingAlias, setIsSavingAlias] = useState(false);
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [isSavingDuration, setIsSavingDuration] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [versions, setVersions] = useState<string[]>([]);
  const [selectedVersion, setSelectedVersion] = useState(server?.version || "");
  const [isChangingVersion, setIsChangingVersion] = useState(false);
  const [versionProgress, setVersionProgress] = useState(0);
  const [showDowngradeRestartPopup, setShowDowngradeRestartPopup] = useState(false);
  const [isRestarting, setIsRestarting] = useState(false);

  const navigate = useNavigate();
  const { user } = useAuth();
  const { serverBannerUrl } = useSettings() || {};

  useEffect(() => {
    setOwner(server?.owner || "");
    setIpAlias(server?.ipAlias || "");
    setBannerUrl(server?.bannerUrl || "");
    setSelectedVersion(server?.version || "");
    setDurationDays(server?.durationDays ? String(server.durationDays) : "");
  }, [server?.id]);

  useEffect(() => {
    axios
      .get("/api/system/paper-versions")
      .then((res) => {
        setVersions(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {});

    if (user?.role === "admin") {
      axios
        .get("/api/auth/users")
        .then((res) => {
          setUsers(res.data);
        })
        .catch(() => {});
    }
  }, [user]);

  if (!server) return null;
  const canManage = user?.role === "admin" || server.owner === user?.id;
  const isMinecraft = !server.type || server.type === "minecraft" || server.type === "game";
  const daysLeft = getDaysRemaining(server.expiresAt);

  const showStatus = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/servers/${serverId}`);
      navigate("/servers");
    } catch (e: any) {
      showStatus("error", e.response?.data?.error || "Failed to delete server.");
      setIsDeleting(false);
    }
  };

  const handleChangeVersion = async () => {
    setFeedback(null);
    try {
      setIsChangingVersion(true);
      setVersionProgress(0);
      const interval = setInterval(() => {
        setVersionProgress((prev) => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 10;
        });
      }, 500);

      await axios.put(`/api/servers/${serverId}/version`, { version: selectedVersion });
      clearInterval(interval);
      setVersionProgress(100);
      onUpdated?.();

      setTimeout(() => {
        setShowDowngradeRestartPopup(true);
        setIsChangingVersion(false);
        setVersionProgress(0);
      }, 500);
    } catch (e: any) {
      showStatus(
        "error",
        e.response?.data?.error || "Failed to update server version. Ensure the server is stopped."
      );
      setIsChangingVersion(false);
      setVersionProgress(0);
    }
  };

  const handleDowngradeRestart = async () => {
    try {
      setIsRestarting(true);
      await axios.post(`/api/servers/${serverId}/restart`);
      setShowDowngradeRestartPopup(false);
      showStatus("success", "Server restarted with the new version.");
    } catch (e: any) {
      showStatus("error", "Failed to restart server: " + (e.response?.data?.error || e.message));
    } finally {
      setIsRestarting(false);
    }
  };

  const handleUpdateOwner = async () => {
    setFeedback(null);
    try {
      setIsSaving(true);
      await axios.put(`/api/servers/${serverId}/owner`, { owner });
      onUpdated?.();
      showStatus("success", "Server owner updated successfully.");
    } catch (e: any) {
      showStatus("error", e.response?.data?.error || "Failed to update owner.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateIpAlias = async () => {
    setFeedback(null);
    try {
      setIsSavingAlias(true);
      await axios.put(`/api/servers/${serverId}/meta`, { ipAlias });
      onUpdated?.();
      showStatus("success", "IP alias updated successfully.");
    } catch (e: any) {
      showStatus("error", e.response?.data?.error || "Failed to update IP alias.");
    } finally {
      setIsSavingAlias(false);
    }
  };

  const handleUpdateBanner = async () => {
    setFeedback(null);
    try {
      setIsSavingBanner(true);
      await axios.put(`/api/servers/${serverId}/meta`, { bannerUrl });
      onUpdated?.();
      showStatus("success", "Server banner updated.");
    } catch (e: any) {
      showStatus("error", e.response?.data?.error || "Failed to update banner.");
    } finally {
      setIsSavingBanner(false);
    }
  };

  const handleUpdateDuration = async (customDays?: string) => {
    const val = customDays !== undefined ? customDays : durationDays;
    setFeedback(null);
    try {
      setIsSavingDuration(true);
      await axios.put(`/api/servers/${serverId}/meta`, {
        durationDays: val === "" ? null : Number(val),
      });
      setDurationDays(val);
      onUpdated?.();
      showStatus(
        "success",
        val === "" ? "Server set to no expiry." : `Server expiry renewed for ${val} days.`
      );
    } catch (e: any) {
      showStatus("error", e.response?.data?.error || "Failed to update duration.");
    } finally {
      setIsSavingDuration(false);
    }
  };

  const handleBannerFile = async (file?: File) => {
    if (!file) return;
    setFeedback(null);
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setBannerUrl(dataUrl);
    } catch (e: any) {
      showStatus("error", e.message);
    }
  };

  const previewBanner = bannerUrl || serverBannerUrl || mcDashboardBanner;

  return (
    <>
      {showDowngradeRestartPopup && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0a0a0c] border border-white/10 p-6 rounded-2xl max-w-md w-full shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-amber-500" />
            <div className="flex items-start mb-4">
              <div className="bg-amber-500/20 p-3 rounded-xl mr-4 text-amber-400">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white mb-1">Restart Required</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Restart the server to ensure files are processed correctly.
                </p>
              </div>
            </div>
            <div className="flex justify-end mt-6">
              <button
                onClick={handleDowngradeRestart}
                disabled={isRestarting}
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-semibold rounded-xl transition-all disabled:opacity-50 cursor-pointer"
              >
                {isRestarting ? "Restarting..." : "Restart Now"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar text-white">
        <div className="max-w-3xl space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-1">Server Settings</h2>
            <p className="text-zinc-400 text-sm">
              Manage custom banner, expiry duration, IP alias, software version, and access.
            </p>
          </div>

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

          {canManage ? (
            <>
              {/* Custom Server Banner */}
              <div className="border border-white/10 bg-white/[0.02] rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold flex items-center gap-2 text-white">
                    <ImageIcon className="w-5 h-5" style={{ color: "var(--oa-accent)" }} />
                    Custom Server Banner
                  </h3>
                  {bannerUrl && (
                    <button
                      type="button"
                      onClick={() => setBannerUrl("")}
                      className="text-xs text-zinc-400 hover:text-red-300 cursor-pointer"
                    >
                      Use Global Banner
                    </button>
                  )}
                </div>

                <div className="relative h-28 rounded-xl overflow-hidden border border-white/10 bg-[#05070d]">
                  <img
                    src={previewBanner}
                    alt="Banner preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-center opacity-80"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end p-3">
                    <span className="text-sm font-bold text-white">{server.name}</span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={bannerUrl.startsWith("data:") ? "" : bannerUrl}
                    onChange={(e) => setBannerUrl(e.target.value)}
                    placeholder={
                      bannerUrl.startsWith("data:")
                        ? "Uploaded banner ready — click Save"
                        : "https://.../my-minecraft-banner.jpg"
                    }
                    className="flex-1 bg-[#0a0a0c] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2 text-sm text-white placeholder:text-zinc-600 outline-none"
                  />
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-zinc-200 cursor-pointer whitespace-nowrap">
                    <Upload size={14} /> Upload
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                      onChange={(e) => handleBannerFile(e.target.files?.[0])}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleUpdateBanner}
                    disabled={isSavingBanner}
                    className="px-5 py-2 bg-white text-zinc-900 hover:bg-zinc-200 font-semibold rounded-xl text-sm transition-all disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" /> Save
                  </button>
                </div>
              </div>

              {/* Admin Expiry / Duration Days */}
              {user?.role === "admin" && (
                <div className="border border-white/10 bg-white/[0.02] rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold flex items-center gap-2 text-white">
                      <CalendarClock className="w-5 h-5" style={{ color: "var(--oa-accent)" }} />
                      Server Duration / Expiry Days
                    </h3>
                    <span className="text-xs font-mono text-zinc-400">
                      {daysLeft === null
                        ? "No expiry set"
                        : daysLeft <= 0
                          ? "Expired"
                          : `${daysLeft} days remaining`}
                    </span>
                  </div>
                  <p className="text-zinc-400 text-sm">
                    Quickly set or renew this server for 30, 40, 50, or custom days from today.
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {["30", "40", "50", "90"].map((d) => (
                      <button
                        key={d}
                        type="button"
                        disabled={isSavingDuration}
                        onClick={() => handleUpdateDuration(d)}
                        className={`px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          durationDays === d
                            ? "bg-white text-zinc-900 border-white"
                            : "bg-white/[0.03] border-white/10 text-zinc-200 hover:bg-white/[0.08]"
                        }`}
                      >
                        {d} Days
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={isSavingDuration}
                      onClick={() => handleUpdateDuration("")}
                      className="px-4 py-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
                    >
                      No Expiry
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <input
                      type="number"
                      min={1}
                      max={3650}
                      value={durationDays}
                      onChange={(e) => setDurationDays(e.target.value)}
                      placeholder="Custom days (e.g. 45)"
                      className="flex-1 bg-[#0a0a0c] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2 text-sm text-white font-mono outline-none"
                    />
                    <button
                      type="button"
                      disabled={isSavingDuration}
                      onClick={() => handleUpdateDuration()}
                      className="px-5 py-2 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl border border-white/15 transition-all disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Save className="w-4 h-4" /> Apply Days
                    </button>
                  </div>
                </div>
              )}

              {/* Server IP Alias */}
              <div className="border border-white/10 bg-white/[0.02] rounded-2xl p-6">
                <h3 className="text-indigo-400 font-bold mb-2 flex items-center">
                  <Globe className="w-5 h-5 mr-2" /> Server IP Alias
                </h3>
                <p className="text-zinc-400 text-sm mb-4">
                  Set a custom domain or IP to display on the console page.
                </p>
                <div className="flex flex-col sm:flex-row gap-4">
                  <input
                    type="text"
                    value={ipAlias}
                    onChange={(e) => setIpAlias(e.target.value)}
                    placeholder="e.g. play.example.com"
                    className="flex-1 bg-[#0a0a0c] border border-white/10 focus:border-indigo-500 rounded-xl px-4 py-2 text-white outline-none font-mono"
                  />
                  <button
                    onClick={handleUpdateIpAlias}
                    disabled={isSavingAlias || ipAlias === (server.ipAlias || "")}
                    className="px-6 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 font-medium rounded-xl border border-indigo-500/20 transition-all disabled:opacity-50 flex items-center justify-center cursor-pointer"
                  >
                    <Save className="w-4 h-4 mr-2" /> Save
                  </button>
                </div>
              </div>

              {/* PaperMC Version Switcher */}
              {isMinecraft && (
                <div className="border border-white/10 bg-white/[0.02] rounded-2xl p-6">
                  <h3 className="text-amber-400 font-bold mb-2 flex items-center">
                    <AlertTriangle className="w-5 h-5 mr-2" /> Change Server Version
                  </h3>
                  <p className="text-zinc-400 text-sm mb-4">
                    Update the PaperMC version. Stop the server first and take a backup before switching versions.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                      <SearchableDropdown
                        value={selectedVersion}
                        onChange={setSelectedVersion}
                        options={versions.map((v) => ({ value: v, label: v }))}
                        placeholder="Select Version"
                        searchPlaceholder="Search versions..."
                        disabled={isChangingVersion}
                        className="font-mono bg-[#0a0a0c]"
                      />
                    </div>
                    <button
                      onClick={handleChangeVersion}
                      disabled={isChangingVersion || selectedVersion === server.version}
                      className="px-6 py-2 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 font-medium rounded-xl border border-amber-500/20 transition-all disabled:opacity-50 flex items-center min-w-[160px] justify-center cursor-pointer"
                    >
                      {isChangingVersion ? "Updating..." : "Change Version"}
                    </button>
                  </div>

                  {isChangingVersion && (
                    <div className="mt-6 p-4 border border-zinc-800 bg-black/20 rounded-xl">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-amber-400">
                          Downloading {selectedVersion} and recreating server...
                        </span>
                        <span className="text-sm font-mono text-amber-400/80">{versionProgress}%</span>
                      </div>
                      <div className="w-full bg-zinc-800/50 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="bg-amber-500 h-2.5 rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${versionProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {user?.role === "admin" ? (
                <>
                  <div className="border border-white/10 bg-white/[0.02] rounded-2xl p-6">
                    <h3 className="text-indigo-400 font-bold mb-2 flex items-center">
                      <User className="w-5 h-5 mr-2" /> Server Ownership
                    </h3>
                    <p className="text-zinc-400 text-sm mb-4">
                      Transfer the ownership of this server to another user.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="flex-1">
                        <SearchableDropdown
                          value={owner}
                          onChange={setOwner}
                          options={users.map((u) => ({ value: u.id, label: `${u.username} (${u.role})` }))}
                          placeholder="Select an owner..."
                          searchPlaceholder="Search users..."
                          className="bg-[#0a0a0c]"
                        />
                      </div>
                      <button
                        onClick={handleUpdateOwner}
                        disabled={isSaving || owner === server.owner}
                        className="px-6 py-2 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 font-medium rounded-xl border border-indigo-500/20 transition-all disabled:opacity-50 flex items-center justify-center cursor-pointer"
                      >
                        <Save className="w-4 h-4 mr-2" /> Save
                      </button>
                    </div>
                  </div>

                  <div className="border border-red-500/20 bg-red-500/5 rounded-2xl p-6">
                    <h3 className="text-red-400 font-bold mb-2 flex items-center">
                      <AlertTriangle className="w-5 h-5 mr-2" /> Danger Zone
                    </h3>
                    <p className="text-zinc-400 text-sm mb-6">
                      Permanently delete this server instance and all of its data. This action cannot be undone.
                    </p>
                    {!isDeleting ? (
                      <button
                        onClick={() => setIsDeleting(true)}
                        className="px-6 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 font-semibold rounded-xl border border-red-500/20 transition-all flex items-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 mr-2" /> Delete Server
                      </button>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-red-500/10 p-4 rounded-xl border border-red-500/30">
                        <span className="text-red-400 font-medium text-sm">Are you absolutely sure?</span>
                        <div className="flex gap-2">
                          <button
                            onClick={handleDelete}
                            className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg transition-colors text-sm cursor-pointer"
                          >
                            Yes, Delete
                          </button>
                          <button
                            onClick={() => setIsDeleting(false)}
                            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-medium rounded-lg transition-colors text-sm cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-zinc-500 text-sm p-4 bg-white/5 rounded-xl border border-white/5">
                  Contact an administrator to change expiry duration, ownership, or delete this server.
                </div>
              )}
            </>
          ) : (
            <div className="text-zinc-500 text-sm p-4 bg-white/5 rounded-xl border border-white/5">
              You do not have permission to manage this server&apos;s settings.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
