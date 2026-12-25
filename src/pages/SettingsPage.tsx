import React, { useEffect, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { motion } from "framer-motion";
import {
  Shield,
  User,
  Trash2,
  Palette,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Upload,
  Image as ImageIcon,
  Check,
} from "lucide-react";
import {
  HOSTING_CATEGORIES,
  THEME_ACCENTS,
  type HostingCategory,
  type HostingPlan,
  type ThemeAccentKey,
} from "../data/hostingCategories";
import oaBotLogo from "../assets/images/oa_bot_logo_1798089269814.jpg";
import mcHeroBanner from "../assets/images/mc_hero_banner_1798090409833.jpg";
import mcDashboardBanner from "../assets/images/mc_dashboard_banner_1798090410516.jpg";

type SettingsTab = "branding" | "plans" | "users";

function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      return reject(new Error("Please pick an image file (PNG, JPG, WebP, or GIF)."));
    }
    if (file.size > 1_200_000) {
      return reject(new Error("Image must be under 1.2 MB for direct upload."));
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

export default function SettingsPage() {
  const { user } = useAuth();
  const {
    panelName,
    discordTicketUrl,
    logoUrl,
    loginBannerUrl,
    serverBannerUrl,
    themeAccent,
    effectiveCategories,
    fetchSettings,
  } = useSettings();

  const [activeTab, setActiveTab] = useState<SettingsTab>("branding");
  const [users, setUsers] = useState<any[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");

  // Branding state
  const [newPanelName, setNewPanelName] = useState(panelName || "OA PANEL");
  const [newDiscordUrl, setNewDiscordUrl] = useState(discordTicketUrl || "");
  const [newLogoUrl, setNewLogoUrl] = useState(logoUrl || "");
  const [newLoginBanner, setNewLoginBanner] = useState(loginBannerUrl || "");
  const [newServerBanner, setNewServerBanner] = useState(serverBannerUrl || "");
  const [newThemeAccent, setNewThemeAccent] = useState<ThemeAccentKey>(themeAccent || "blue");
  const [savingBranding, setSavingBranding] = useState(false);

  // Plans CMS state
  const [draftCategories, setDraftCategories] = useState<HostingCategory[]>(() =>
    JSON.parse(JSON.stringify(effectiveCategories || HOSTING_CATEGORIES))
  );
  const [selectedCatId, setSelectedCatId] = useState<string>("minecraft-hosting");
  const [selectedSubId, setSelectedSubId] = useState<string>("");
  const [savingPlans, setSavingPlans] = useState(false);

  // Feedback banners
  const [settingsFeedback, setSettingsFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [plansFeedback, setPlansFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [userFeedback, setUserFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => { setNewPanelName(panelName || "OA PANEL"); }, [panelName]);
  useEffect(() => { setNewDiscordUrl(discordTicketUrl || ""); }, [discordTicketUrl]);
  useEffect(() => { setNewLogoUrl(logoUrl || ""); }, [logoUrl]);
  useEffect(() => { setNewLoginBanner(loginBannerUrl || ""); }, [loginBannerUrl]);
  useEffect(() => { setNewServerBanner(serverBannerUrl || ""); }, [serverBannerUrl]);
  useEffect(() => { if (themeAccent) setNewThemeAccent(themeAccent); }, [themeAccent]);
  useEffect(() => {
    if (effectiveCategories) {
      setDraftCategories(JSON.parse(JSON.stringify(effectiveCategories)));
    }
  }, [effectiveCategories]);

  const fetchUsers = async () => {
    if (user?.role !== "admin") return;
    try {
      const res = await axios.get("/api/system/users");
      setUsers(res.data);
    } catch (e) {}
  };

  useEffect(() => {
    fetchUsers();
  }, [user]);

  const handleFileUpload = async (
    file: File | undefined,
    setter: (v: string) => void
  ) => {
    if (!file) return;
    setSettingsFeedback(null);
    try {
      const dataUrl = await readImageAsDataUrl(file);
      setter(dataUrl);
    } catch (err: any) {
      setSettingsFeedback({ type: "error", message: err.message });
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsFeedback(null);
    setSavingBranding(true);
    try {
      await axios.put("/api/system/settings", {
        panelName: newPanelName,
        discordTicketUrl: newDiscordUrl,
        logoUrl: newLogoUrl,
        loginBannerUrl: newLoginBanner,
        serverBannerUrl: newServerBanner,
        themeAccent: newThemeAccent,
      });
      await fetchSettings();
      setSettingsFeedback({
        type: "success",
        message: "Branding, custom banners, theme, and Discord link saved live.",
      });
    } catch (err: any) {
      setSettingsFeedback({
        type: "error",
        message: err.response?.data?.error || "Error updating settings.",
      });
    } finally {
      setSavingBranding(false);
    }
  };

  // Plans CMS helpers
  const activeCategory = draftCategories.find((c) => c.id === selectedCatId) || draftCategories[0];
  const hasSubcategories = Boolean(activeCategory?.subcategories && activeCategory.subcategories.length > 0);
  const activeSub = hasSubcategories
    ? activeCategory.subcategories!.find((s) => s.id === selectedSubId) || activeCategory.subcategories![0]
    : null;
  const activePlans: HostingPlan[] = activeSub ? activeSub.plans : activeCategory?.plans || [];

  const updatePlansList = (updater: (plans: HostingPlan[]) => HostingPlan[]) => {
    if (!activeCategory) return;
    setDraftCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== activeCategory.id) return cat;
        if (activeSub && cat.subcategories) {
          return {
            ...cat,
            subcategories: cat.subcategories.map((sub) =>
              sub.id === activeSub.id ? { ...sub, plans: updater(sub.plans) } : sub
            ),
          };
        }
        return { ...cat, plans: updater(cat.plans) };
      })
    );
  };

  const handleAddPlan = () => {
    updatePlansList((plans) => [
      ...plans,
      {
        id: `plan-${Date.now()}`,
        name: "New Plan",
        price: "₹99",
        billingCycle: "/mo",
        specs: ["4 GB RAM", "200% CPU", "20 GB NVMe"],
        location: "India Location",
      },
    ]);
  };

  const handleUpdatePlanField = (
    planId: string,
    field: keyof HostingPlan,
    value: string | string[]
  ) => {
    updatePlansList((plans) =>
      plans.map((p) => (p.id === planId ? { ...p, [field]: value } : p))
    );
  };

  const handleDeletePlan = (planId: string) => {
    updatePlansList((plans) => plans.filter((p) => p.id !== planId));
  };

  const handleSavePlans = async () => {
    setPlansFeedback(null);
    setSavingPlans(true);
    try {
      await axios.put("/api/system/settings", {
        hostingCategories: draftCategories,
      });
      await fetchSettings();
      setPlansFeedback({
        type: "success",
        message: "Hosting plans saved live! Home/Login page updated immediately.",
      });
    } catch (err: any) {
      setPlansFeedback({
        type: "error",
        message: err.response?.data?.error || "Failed to save hosting plans.",
      });
    } finally {
      setSavingPlans(false);
    }
  };

  const handleResetPlans = async () => {
    setPlansFeedback(null);
    setSavingPlans(true);
    try {
      await axios.put("/api/system/settings", { hostingCategories: null });
      await fetchSettings();
      setDraftCategories(JSON.parse(JSON.stringify(HOSTING_CATEGORIES)));
      setPlansFeedback({
        type: "success",
        message: "Reset plans back to built-in OA PANEL defaults.",
      });
    } catch (err: any) {
      setPlansFeedback({
        type: "error",
        message: err.response?.data?.error || "Failed to reset plans.",
      });
    } finally {
      setSavingPlans(false);
    }
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setUserFeedback(null);
    try {
      await axios.post("/api/system/users", { username, password, role });
      setUsername("");
      setPassword("");
      fetchUsers();
      setUserFeedback({ type: "success", message: "User created successfully." });
    } catch (e: any) {
      setUserFeedback({ type: "error", message: e.response?.data?.error || "Error creating user." });
    }
  };

  const deleteUser = async (id: string) => {
    try {
      await axios.delete(`/api/system/users/${id}`);
      fetchUsers();
    } catch (e) {}
  };

  const isAdmin = user?.role === "admin";

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="p-5 md:p-10 max-w-7xl mx-auto"
    >
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-2">
            Dashboard Settings
          </h1>
          <p className="text-zinc-400">
            Customize branding, custom banners, theme colors, hosting plans, and user accounts.
          </p>
        </div>

        {isAdmin && (
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.08] self-start">
            {([
              { id: "branding", label: "Branding & Theme", icon: <Palette size={15} /> },
              { id: "plans", label: "Hosting Plans", icon: <Layers size={15} /> },
              { id: "users", label: "Users", icon: <Shield size={15} /> },
            ] as const).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    active ? "bg-white/10 text-white" : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Account Summary */}
      <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl p-5 md:p-6 mb-8 shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white"
            style={{ background: "var(--oa-accent-soft)", border: "1px solid var(--oa-accent-border)" }}
          >
            <User className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Signed In As</p>
            <p className="text-lg font-bold text-white flex items-center gap-2">
              {user.username}
              <span className="text-xs font-medium capitalize text-zinc-400 px-2 py-0.5 rounded bg-white/5 border border-white/10">
                {user.role}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* TAB 1: BRANDING, BANNERS & THEME */}
      {isAdmin && activeTab === "branding" && (
        <form onSubmit={handleSaveBranding} className="space-y-6">
          <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl p-6 md:p-8 shadow-xl space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                <Palette className="w-5 h-5" style={{ color: "var(--oa-accent)" }} />
                Branding & Custom Theme
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Changes apply immediately across the Login page, Sidebar, Dashboard, and all Server views.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">Panel Name</label>
                <input
                  required
                  value={newPanelName}
                  onChange={(e) => setNewPanelName(e.target.value)}
                  type="text"
                  placeholder="OA PANEL"
                  className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-white outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                  Discord Ticket / Server Invite Link
                </label>
                <input
                  value={newDiscordUrl}
                  onChange={(e) => setNewDiscordUrl(e.target.value)}
                  type="url"
                  placeholder="https://discord.gg/your-invite"
                  className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-white placeholder:text-zinc-600 outline-none transition-colors"
                />
              </div>
            </div>

            {/* Theme Accent Swatches */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-3">Theme Accent Color</label>
              <div className="flex flex-wrap gap-3">
                {(Object.keys(THEME_ACCENTS) as ThemeAccentKey[]).map((key) => {
                  const accent = THEME_ACCENTS[key];
                  const selected = newThemeAccent === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNewThemeAccent(key)}
                      className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                        selected
                          ? "bg-white/10 border-white/30 text-white"
                          : "bg-white/[0.02] border-white/[0.08] text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                      }`}
                    >
                      <span className={`w-4 h-4 rounded-full ${accent.swatchClass} flex items-center justify-center`}>
                        {selected && <Check size={11} className="text-white" strokeWidth={3} />}
                      </span>
                      <span>{accent.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Custom Images & Banners */}
          <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl p-6 md:p-8 shadow-xl space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                <ImageIcon className="w-5 h-5" style={{ color: "var(--oa-accent)" }} />
                Custom Logo & Minecraft Banners
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Paste an image URL (https://...) or upload a small image directly. Leave empty to use built-in defaults.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <ImageFieldCard
                label="Custom Logo"
                value={newLogoUrl}
                preview={newLogoUrl || oaBotLogo}
                onChange={setNewLogoUrl}
                onUpload={(f) => handleFileUpload(f, setNewLogoUrl)}
                aspect="square"
                placeholder="https://.../logo.png"
              />
              <ImageFieldCard
                label="Login / Home Background"
                value={newLoginBanner}
                preview={newLoginBanner || mcHeroBanner}
                onChange={setNewLoginBanner}
                onUpload={(f) => handleFileUpload(f, setNewLoginBanner)}
                aspect="banner"
                placeholder="https://.../hero-banner.jpg"
              />
              <ImageFieldCard
                label="Global Server & Dashboard Banner"
                value={newServerBanner}
                preview={newServerBanner || mcDashboardBanner}
                onChange={setNewServerBanner}
                onUpload={(f) => handleFileUpload(f, setNewServerBanner)}
                aspect="banner"
                placeholder="https://.../mc-server-banner.jpg"
              />
            </div>

            {settingsFeedback && (
              <div
                role="status"
                className={`text-sm rounded-xl px-4 py-3 border ${
                  settingsFeedback.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                    : "bg-red-500/10 border-red-500/30 text-red-300"
                }`}
              >
                {settingsFeedback.message}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingBranding}
                className="inline-flex items-center gap-2 bg-white text-zinc-900 hover:bg-zinc-200 font-semibold px-6 py-2.5 rounded-xl transition-all active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                <Save size={16} />
                <span>{savingBranding ? "Saving..." : "Save Branding & Theme"}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: HOSTING PLANS CMS */}
      {isAdmin && activeTab === "plans" && (
        <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl p-6 md:p-8 shadow-xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
                <Layers className="w-5 h-5" style={{ color: "var(--oa-accent)" }} />
                Live Hosting Plans Editor
              </h2>
              <p className="text-sm text-zinc-400 mt-1">
                Edit, add, or delete plans for Minecraft, VPS, Discord Bots, Web Hosting, and Games.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleResetPlans}
                disabled={savingPlans}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-zinc-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw size={14} /> Reset Defaults
              </button>
              <button
                type="button"
                onClick={handleSavePlans}
                disabled={savingPlans}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-white text-zinc-900 hover:bg-zinc-200 text-xs font-bold transition-colors cursor-pointer"
              >
                <Save size={14} /> {savingPlans ? "Saving..." : "Save Plans Live"}
              </button>
            </div>
          </div>

          {/* Category selector */}
          <div className="flex flex-wrap gap-2 pb-4 border-b border-white/[0.07]">
            {draftCategories.map((cat) => {
              const selected = cat.id === activeCategory?.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCatId(cat.id);
                    setSelectedSubId(cat.subcategories?.[0]?.id || "");
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                    selected
                      ? "bg-white/10 border-white/25 text-white"
                      : "bg-white/[0.02] border-white/[0.06] text-zinc-400 hover:text-white"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Subcategory selector if present */}
          {hasSubcategories && activeCategory?.subcategories && (
            <div className="flex flex-wrap gap-2">
              {activeCategory.subcategories.map((sub) => {
                const selected = sub.id === activeSub?.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setSelectedSubId(sub.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                      selected
                        ? "border-blue-400/40 bg-blue-500/15 text-blue-200"
                        : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-white"
                    }`}
                  >
                    {sub.name}
                  </button>
                );
              })}
            </div>
          )}

          {plansFeedback && (
            <div
              role="status"
              className={`text-sm rounded-xl px-4 py-3 border ${
                plansFeedback.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-red-500/10 border-red-500/30 text-red-300"
              }`}
            >
              {plansFeedback.message}
            </div>
          )}

          <div className="space-y-3">
            {activePlans.map((plan) => (
              <div
                key={plan.id}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl bg-white/[0.02] border border-white/[0.07] items-end"
              >
                <div className="md:col-span-2">
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Plan Name</label>
                  <input
                    value={plan.name}
                    onChange={(e) => handleUpdatePlanField(plan.id, "name", e.target.value)}
                    className="w-full bg-[#05070d] border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Price</label>
                  <input
                    value={plan.price}
                    onChange={(e) => handleUpdatePlanField(plan.id, "price", e.target.value)}
                    className="w-full bg-[#05070d] border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono outline-none focus:border-blue-500"
                  />
                </div>
                <div className="md:col-span-1">
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Cycle</label>
                  <input
                    value={plan.billingCycle}
                    onChange={(e) => handleUpdatePlanField(plan.id, "billingCycle", e.target.value)}
                    className="w-full bg-[#05070d] border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-mono outline-none focus:border-blue-500"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">
                    Specs (comma separated)
                  </label>
                  <input
                    value={plan.specs.join(", ")}
                    onChange={(e) =>
                      handleUpdatePlanField(
                        plan.id,
                        "specs",
                        e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                      )
                    }
                    className="w-full bg-[#05070d] border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] uppercase tracking-wider text-zinc-500 mb-1">Location</label>
                  <input
                    value={plan.location || ""}
                    onChange={(e) => handleUpdatePlanField(plan.id, "location", e.target.value)}
                    placeholder="India"
                    className="w-full bg-[#05070d] border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleDeletePlan(plan.id)}
                    className="p-2.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-colors cursor-pointer"
                    title="Delete plan"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}

            {activePlans.length === 0 && (
              <div className="text-sm text-zinc-500 py-8 text-center border border-dashed border-white/10 rounded-xl">
                No plans in this category yet. Click Add Plan below.
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddPlan}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-white/20 hover:border-white/40 text-sm font-medium text-zinc-200 hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            <Plus size={16} /> Add Plan to {activeSub ? activeSub.name : activeCategory?.name}
          </button>
        </div>
      )}

      {/* TAB 3: USERS & ACCOUNTS */}
      {isAdmin && activeTab === "users" && (
        <div className="bg-[#0a0a0c] border border-white/5 rounded-2xl p-6 md:p-8 shadow-xl relative overflow-hidden">
          <h2 className="text-xl font-bold mb-8 flex items-center text-white relative z-10">
            <Shield className="mr-3 text-purple-400 w-5 h-5" /> Administrator Controls
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
            <div className="lg:col-span-4 lg:border-r border-white/5 lg:pr-8">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-zinc-500 mb-6">
                Provision Identity
              </h3>
              <form onSubmit={createUser} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Username</label>
                  <input
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    type="text"
                    className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Password</label>
                  <input
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="password"
                    className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-400 mb-1.5">Role Privileges</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full bg-white/[0.03] border border-white/10 focus:border-blue-500 rounded-xl px-4 py-2.5 text-white outline-none"
                  >
                    <option value="user" className="bg-zinc-900">Standard User</option>
                    <option value="admin" className="bg-zinc-900">Administrator</option>
                  </select>
                </div>
                {userFeedback && (
                  <div
                    role="status"
                    className={`text-xs rounded-xl px-3 py-2 border ${
                      userFeedback.type === "success"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-red-500/10 border-red-500/30 text-red-300"
                    }`}
                  >
                    {userFeedback.message}
                  </div>
                )}
                <button
                  type="submit"
                  className="w-full mt-2 bg-white text-zinc-900 hover:bg-zinc-200 font-semibold py-2.5 rounded-xl transition-all active:scale-[0.98] cursor-pointer"
                >
                  Create Identity
                </button>
              </form>
            </div>

            <div className="lg:col-span-8">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-zinc-500 mb-6">
                Active Identities ({users.length})
              </h3>
              <div className="space-y-3">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="flex justify-between items-center p-4 bg-white/[0.02] border border-white/5 rounded-xl hover:bg-white/[0.04] transition-colors"
                  >
                    <div>
                      <p className="font-medium text-white flex items-center">
                        {u.username}
                        {u.id === user.id && (
                          <span className="ml-3 text-[10px] uppercase font-bold tracking-wider bg-indigo-500/20 text-indigo-400 px-2.5 py-0.5 rounded border border-indigo-500/20">
                            You
                          </span>
                        )}
                      </p>
                      <p
                        className={`text-xs mt-1 capitalize font-medium ${
                          u.role === "admin" ? "text-purple-400" : "text-zinc-500"
                        }`}
                      >
                        Role: {u.role}
                      </p>
                    </div>
                    {u.id !== user.id && (
                      <button
                        type="button"
                        onClick={() => deleteUser(u.id)}
                        className="p-2.5 text-zinc-500 bg-white/[0.03] border border-transparent hover:border-red-500/30 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-all cursor-pointer"
                        title="Revoke access"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

function ImageFieldCard({
  label,
  value,
  preview,
  onChange,
  onUpload,
  aspect,
  placeholder,
}: {
  label: string;
  value: string;
  preview: string;
  onChange: (v: string) => void;
  onUpload: (file?: File) => void;
  aspect: "square" | "banner";
  placeholder: string;
}) {
  return (
    <div className="rounded-xl bg-white/[0.02] border border-white/[0.08] p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-zinc-200">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="text-[11px] text-zinc-400 hover:text-red-300 cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      <div
        className={`w-full rounded-lg overflow-hidden border border-white/10 bg-[#05070d] flex items-center justify-center ${
          aspect === "square" ? "h-28" : "h-28"
        }`}
      >
        <img
          src={preview}
          alt={label}
          referrerPolicy="no-referrer"
          className={aspect === "square" ? "h-20 w-20 rounded-xl object-cover" : "w-full h-full object-cover"}
        />
      </div>

      <input
        type="text"
        value={value.startsWith("data:") ? "" : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={value.startsWith("data:") ? "Uploaded image selected" : placeholder}
        className="w-full bg-[#05070d] border border-white/10 focus:border-blue-500 rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-600 outline-none"
      />

      <label className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-zinc-200 transition-colors cursor-pointer">
        <Upload size={13} />
        <span>Upload Image</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => onUpload(e.target.files?.[0])}
        />
      </label>
    </div>
  );
}
