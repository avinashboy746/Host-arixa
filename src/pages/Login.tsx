import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, AlertCircle, Loader2 } from "lucide-react";
import oaBotLogo from "../assets/images/oa_bot_logo_1798089269814.jpg";
import mcHeroBanner from "../assets/images/mc_hero_banner_1798090409833.jpg";
import HostingCategoriesSection from "../components/HostingCategoriesSection";
import { useSettings } from "../context/SettingsContext";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const { login } = useAuth();
  const { panelName, logoUrl, loginBannerUrl } = useSettings() || {};
  const activeName = panelName || "OA PANEL";
  const activeLogo = logoUrl || oaBotLogo;
  const activeBanner = loginBannerUrl || mcHeroBanner;
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await axios.post("/api/auth/login", { username, password });
      login(res.data.token, res.data.user);
      navigate("/");
    } catch (err: any) {
      setError(err.response?.data?.error || "Invalid username or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#03060d] text-slate-100 font-sans relative overflow-x-clip flex flex-col">
      {/* Premium animated Minecraft + dark blue background layers */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {!bannerError && (
          <motion.img
            src={activeBanner}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBannerError(true)}
            initial={{ scale: 1.04, opacity: 0.42 }}
            animate={{ scale: [1.04, 1.09, 1.04], opacity: 0.42 }}
            transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_60%_at_70%_-10%,rgba(37,99,235,0.28),transparent_65%),radial-gradient(ellipse_75%_55%_at_15%_85%,rgba(29,78,216,0.18),transparent_60%),linear-gradient(180deg,rgba(3,6,13,0.68)_0%,rgba(5,10,22,0.82)_55%,#03060d_100%)]" />

        <motion.div
          animate={{ x: [0, 32, -16, 0], y: [0, -24, 18, 0], scale: [1, 1.08, 0.96, 1] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-40 right-[-10%] w-[640px] h-[640px] rounded-full bg-blue-600/18 blur-[140px]"
        />
        <motion.div
          animate={{ x: [0, -28, 20, 0], y: [0, 26, -14, 0], scale: [1, 0.94, 1.06, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[38%] -left-40 w-[560px] h-[560px] rounded-full bg-sky-500/10 blur-[140px]"
        />

        <div className="absolute inset-0 oa-grid-bg opacity-65" />
      </div>

      {/* Top Header — OA BOT Logo & OA PANEL Branding in the top-right corner */}
      <header className="relative z-20 w-full max-w-6xl mx-auto px-6 sm:px-10 py-5 flex items-center justify-between gap-8">
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-7 text-sm font-medium text-slate-400 min-w-0"
        >
          <a
            href="#login"
            className="text-slate-100 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 rounded"
          >
            Sign In
          </a>
          <a
            href="#hosting-categories"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 rounded"
          >
            Hosting Plans
          </a>
        </nav>

        <a
          href="#login"
          className="flex items-center gap-3 group shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 rounded-xl"
          aria-label={`${activeName} Home`}
        >
          <span
            className="text-lg sm:text-xl font-bold tracking-tight text-white group-hover:text-blue-200 transition-colors"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {activeName}
          </span>
          <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden bg-[#081020] border border-blue-400/25 shadow-[0_0_24px_rgba(59,130,246,0.22)] shrink-0">
            {!logoError ? (
              <img
                src={activeLogo}
                alt={`${activeName} logo`}
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-600/30 to-slate-900 text-blue-200 font-bold text-sm">
                {activeName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
        </a>
      </header>

      {/* Primary Hero & Login Section */}
      <main
        id="login"
        className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-6 sm:px-10 py-10 sm:py-16 lg:py-20 flex items-center"
      >
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 text-left"
          >
            <p className="text-xs sm:text-sm font-medium tracking-wide text-blue-400 mb-4">
              Hosting Control Panel
            </p>
            <h1
              className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold text-white leading-[1.08] tracking-tight"
              style={{ fontFamily: "var(--font-display)", textWrap: "balance" }}
            >
              Manage your servers with clarity and control.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-300/85 leading-relaxed max-w-[54ch]">
              Choose a hosting category below to open a ticket on Discord. Once
              our team shares your login credentials, sign in here to enter your
              dashboard.
            </p>

            {/* Clear 3-step ticket-to-dashboard flow */}
            <div className="mt-10 pt-8 border-t border-white/[0.08] max-w-xl">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-sm">
                <div>
                  <p className="font-mono text-xs text-blue-400 mb-1">01</p>
                  <p className="font-medium text-white">Choose a category</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Pick VPS, Minecraft, Bot, or Game hosting below.
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-blue-400 mb-1">02</p>
                  <p className="font-medium text-white">Open a Discord ticket</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Get your panel username and password from our team.
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-blue-400 mb-1">03</p>
                  <p className="font-medium text-white">Sign in to dashboard</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Access your servers directly in the control panel.
                  </p>
                </div>
              </div>

              <a
                href="#hosting-categories"
                className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 rounded"
              >
                <span>Browse hosting categories</span>
                <ArrowDown className="w-4 h-4 transition-transform duration-200 group-hover:translate-y-0.5" />
              </a>
            </div>
          </motion.div>

          {/* Right Column: Glassmorphic Credentials Login Card */}
          <motion.div
            initial={{ opacity: 0, y: 22, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 w-full max-w-[440px] lg:ml-auto mx-auto"
          >
            <div className="relative rounded-3xl bg-[#070f1e]/72 backdrop-blur-2xl border border-blue-400/[0.16] shadow-[0_24px_80px_rgba(2,6,23,0.8)] p-7 sm:p-9 overflow-hidden">
              <div
                className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/60 to-transparent"
                aria-hidden="true"
              />
              <div
                className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-blue-500/15 blur-3xl pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative z-10">
                <h2
                  className="text-2xl font-bold text-white tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Sign in to {activeName}
                </h2>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Enter the username and password provided in your Discord
                  ticket to open your dashboard.
                </p>

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      role="alert"
                      className="mt-5 flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-400/25 px-4 py-3 text-sm text-red-200"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleLogin} className="mt-7 space-y-5">
                  <div>
                    <label
                      htmlFor="oa-username"
                      className="block text-sm font-medium text-slate-300 mb-1.5"
                    >
                      Username
                    </label>
                    <input
                      id="oa-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      placeholder="Enter your username"
                      className="w-full rounded-xl bg-white/[0.04] border border-white/[0.1] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/25 transition-all"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="oa-password"
                      className="block text-sm font-medium text-slate-300 mb-1.5"
                    >
                      Password
                    </label>
                    <input
                      id="oa-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Enter your password"
                      className="w-full rounded-xl bg-white/[0.04] border border-white/[0.1] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/25 transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-xl bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white font-semibold text-[15px] px-6 py-3.5 shadow-[0_10px_30px_rgba(37,99,235,0.35)] hover:shadow-[0_12px_36px_rgba(37,99,235,0.48)] transition-all duration-200 active:scale-[0.985] disabled:opacity-70 cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070f1e]"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{loading ? "Signing in..." : "Sign In to Dashboard"}</span>
                  </button>
                </form>

                <div className="mt-6 pt-5 border-t border-white/[0.08] text-center">
                  <p className="text-xs text-slate-400">
                    Need hosting access?{" "}
                    <a
                      href="#hosting-categories"
                      className="text-blue-400 hover:text-blue-300 font-medium transition-colors"
                    >
                      Choose a category below
                    </a>{" "}
                    to open a ticket on Discord.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>

      {/* Future Hosting Plans Category Structure */}
      <HostingCategoriesSection />

      {/* Minimal Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 py-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <p>© {new Date().getFullYear()} {activeName}. All rights reserved.</p>
        <a
          href="#login"
          className="hover:text-slate-300 transition-colors whitespace-nowrap"
        >
          Back to Sign In
        </a>
      </footer>
    </div>
  );
}
