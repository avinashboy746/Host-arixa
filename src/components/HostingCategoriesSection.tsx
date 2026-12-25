import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Server,
  Blocks,
  Bot,
  Gamepad2,
  Globe,
  Layers,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  Check,
  Copy,
  X,
} from "lucide-react";
import {
  DISCORD_TICKET_URL,
  HOSTING_CATEGORIES,
  CATEGORY_FILTERS,
  type CategoryFilterId,
  type HostingCategory,
  type HostingPlan,
} from "../data/hostingCategories";
import { useSettings } from "../context/SettingsContext";

const ICON_MAP: Record<HostingCategory["icon"], React.ReactNode> = {
  server: <Server className="w-5 h-5" strokeWidth={1.75} />,
  layers: <Layers className="w-5 h-5" strokeWidth={1.75} />,
  zap: <Server className="w-5 h-5" strokeWidth={1.75} />,
  blocks: <Blocks className="w-5 h-5" strokeWidth={1.75} />,
  bot: <Bot className="w-5 h-5" strokeWidth={1.75} />,
  gamepad: <Gamepad2 className="w-5 h-5" strokeWidth={1.75} />,
  globe: <Globe className="w-5 h-5" strokeWidth={1.75} />,
};

function DiscordMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export default function HostingCategoriesSection() {
  const [activeFilter, setActiveFilter] = useState<CategoryFilterId>("all");
  const [expandedIds, setExpandedIds] = useState<string[]>([
    "minecraft-hosting",
    "vps-hosting",
  ]);
  const [selectedTicketLabel, setSelectedTicketLabel] = useState<string | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  const { discordTicketUrl, effectiveCategories, panelName } = useSettings() || {};
  const activeDiscordUrl = (discordTicketUrl || DISCORD_TICKET_URL || "").trim();
  const hasInviteUrl = /^https?:\/\//i.test(activeDiscordUrl);
  const categories: HostingCategory[] = effectiveCategories || HOSTING_CATEGORIES;
  const activePanelName = panelName || "OA PANEL";

  const visibleCategories =
    activeFilter === "all"
      ? categories
      : categories.filter((cat) => cat.group === activeFilter);

  const toggleCategory = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCopyMessage = async (label: string) => {
    const message = `Hi ${activePanelName} team, I would like to order ${label} and receive my panel login credentials.`;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const renderTicketButton = (label: string, compact = false) => {
    const sizeClasses = compact
      ? "px-3.5 py-2 text-xs rounded-lg"
      : "px-4 py-2.5 text-xs rounded-xl";

    if (hasInviteUrl) {
      return (
        <a
          href={activeDiscordUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center gap-2 bg-gradient-to-b from-[#6470f5] to-[#4f5ce0] hover:from-[#707bf7] hover:to-[#5865f2] text-white font-semibold shadow-[0_6px_20px_rgba(88,101,242,0.28)] transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${sizeClasses}`}
        >
          <DiscordMark className="w-3.5 h-3.5 shrink-0" />
          <span>Order on Discord</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </a>
      );
    }

    return (
      <button
        type="button"
        onClick={() => {
          setCopied(false);
          setSelectedTicketLabel(label);
        }}
        className={`inline-flex items-center justify-center gap-2 bg-gradient-to-b from-[#6470f5] to-[#4f5ce0] hover:from-[#707bf7] hover:to-[#5865f2] text-white font-semibold shadow-[0_6px_20px_rgba(88,101,242,0.28)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${sizeClasses}`}
      >
        <DiscordMark className="w-3.5 h-3.5 shrink-0" />
        <span>Order on Discord</span>
      </button>
    );
  };

  const renderPlanGrid = (categoryLabel: string, plans: HostingPlan[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {plans.map((plan) => {
        const ticketLabel = `${categoryLabel} — ${plan.name} (${plan.price}${plan.billingCycle})`;
        return (
          <div
            key={plan.id}
            className="rounded-2xl bg-[#080f1d]/75 border border-white/[0.08] hover:border-blue-400/35 p-5 backdrop-blur-md flex flex-col justify-between gap-5 transition-colors duration-200"
          >
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <h4
                  className="text-base font-semibold text-white tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {plan.name}
                </h4>
                <div className="flex items-baseline shrink-0 tabular-nums font-mono">
                  <span className="text-lg font-bold text-blue-300">
                    {plan.price}
                  </span>
                  <span className="text-[11px] text-slate-500 ml-0.5">
                    {plan.billingCycle}
                  </span>
                </div>
              </div>

              <ul className="mt-4 pt-3.5 border-t border-white/[0.06] space-y-2 text-xs text-slate-300">
                {plan.specs.map((spec) => (
                  <li key={spec} className="tabular-nums">
                    {spec}
                  </li>
                ))}
                {plan.location && (
                  <li className="text-slate-400">{plan.location}</li>
                )}
              </ul>
            </div>

            {renderTicketButton(ticketLabel, true)}
          </div>
        );
      })}
    </div>
  );

  return (
    <section
      id="hosting-categories"
      className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 py-20 lg:py-24 border-t border-white/[0.06]"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wider mb-3" style={{ color: "var(--oa-accent)" }}>
            {activePanelName} Plans
          </p>
          <h2
            className="text-3xl sm:text-4xl font-bold text-white tracking-tight"
            style={{ fontFamily: "var(--font-display)", textWrap: "balance" }}
          >
            Hosting Plans & Categories
          </h2>
          <p className="mt-3 text-base text-slate-400 leading-relaxed max-w-[64ch]">
            Pick any plan to open a ticket on Discord. Our team will share your
            account username and password in the ticket so you can sign in above
            and enter your dashboard.
          </p>
        </div>

        {/* Interactive segmented filter control */}
        <div
          role="tablist"
          aria-label="Filter hosting categories"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.07] self-start lg:self-auto"
        >
          {CATEGORY_FILTERS.map((filter) => {
            const isActive = activeFilter === filter.id;
            return (
              <button
                key={filter.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveFilter(filter.id)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/70 ${
                  isActive
                    ? "bg-blue-500/20 text-blue-100 shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category structure list */}
      <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
        {visibleCategories.map((category, index) => {
          const isExpanded = expandedIds.includes(category.id);
          const totalPlans =
            category.plans.length +
            (category.subcategories?.reduce(
              (acc, sub) => acc + sub.plans.length,
              0
            ) || 0);

          return (
            <motion.div
              key={category.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: index * 0.04 }}
              className="group"
            >
              <button
                type="button"
                onClick={() => toggleCategory(category.id)}
                aria-expanded={isExpanded}
                className="w-full py-6 sm:py-7 flex items-start sm:items-center justify-between gap-4 text-left transition-colors hover:bg-white/[0.015] px-2 -mx-2 rounded-xl cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/[0.08] border border-blue-400/15 text-blue-300 transition-colors group-hover:bg-blue-500/[0.14] group-hover:text-blue-200">
                    {ICON_MAP[category.icon]}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h3
                        className="text-lg sm:text-xl font-semibold text-white tracking-tight"
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {category.name}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {totalPlans > 0
                          ? `${totalPlans} plans · Order via Discord ticket`
                          : "Plans coming soon · Order via Discord ticket"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-400 max-w-[68ch] leading-relaxed">
                      {category.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center gap-2 text-xs font-medium text-slate-400 group-hover:text-blue-300 transition-colors pt-1 sm:pt-0 whitespace-nowrap">
                  <span className="hidden sm:inline">
                    {isExpanded ? "Hide plans" : "View plans"}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </div>
              </button>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pb-8 pt-1 space-y-6">
                      {/* Highlights row for Minecraft Hosting */}
                      {category.highlights && category.highlights.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-300 pb-2 border-b border-white/[0.06]">
                          {category.highlights.map((item, idx) => (
                            <React.Fragment key={item}>
                              <span>{item}</span>
                              {idx < category.highlights!.length - 1 && (
                                <span
                                  className="text-slate-600"
                                  aria-hidden="true"
                                >
                                  ·
                                </span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      )}

                      {/* Direct category plans (e.g. Minecraft Hosting) */}
                      {category.plans.length > 0 &&
                        renderPlanGrid(category.name, category.plans)}

                      {/* Subcategories (e.g. VPS Hosting -> Budget & Paid) */}
                      {category.subcategories &&
                        category.subcategories.length > 0 && (
                          <div className="space-y-8">
                            {category.subcategories.map((sub) => (
                              <div key={sub.id} className="space-y-4">
                                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-white/[0.06]">
                                  <div>
                                    <h4
                                      className="text-base sm:text-lg font-semibold text-white"
                                      style={{
                                        fontFamily: "var(--font-display)",
                                      }}
                                    >
                                      {sub.name}
                                    </h4>
                                    <p className="text-xs sm:text-sm text-slate-400 mt-1">
                                      {sub.description}
                                    </p>
                                  </div>
                                  {sub.processorNote && (
                                    <span className="text-xs font-mono text-slate-400">
                                      {sub.processorNote}
                                    </span>
                                  )}
                                </div>

                                {sub.plans.length > 0 ? (
                                  renderPlanGrid(sub.name, sub.plans)
                                ) : (
                                  <div className="rounded-2xl bg-[#080f1d]/60 border border-white/[0.07] p-5 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 max-w-2xl">
                                    <p className="text-sm text-slate-400 leading-relaxed">
                                      Upcoming plans will be added soon. Open a
                                      ticket on Discord to inquire.
                                    </p>
                                    {renderTicketButton(sub.name, true)}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                      {/* Empty placeholder for future categories */}
                      {category.plans.length === 0 &&
                        (!category.subcategories ||
                          category.subcategories.length === 0) && (
                          <div className="rounded-2xl bg-[#080f1d]/60 border border-white/[0.07] p-6 backdrop-blur-md max-w-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                            <div>
                              <p className="text-sm font-medium text-slate-200">
                                {category.name}
                              </p>
                              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">
                                Plans and pricing will be added soon. Open a
                                ticket on Discord to request access and receive
                                your login details.
                              </p>
                            </div>
                            {renderTicketButton(category.name)}
                          </div>
                        )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>

      {/* Inline modal when VITE_DISCORD_TICKET_URL is not yet configured */}
      <AnimatePresence>
        {selectedTicketLabel && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ticket-modal-title"
            onClick={() => setSelectedTicketLabel(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl bg-[#070f1e] border border-blue-400/20 p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setSelectedTicketLabel(null)}
                aria-label="Close"
                className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-4 pr-6">
                <div className="w-10 h-10 rounded-xl bg-[#5865F2]/15 border border-[#5865F2]/30 flex items-center justify-center text-[#8e98ff] shrink-0">
                  <DiscordMark className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="ticket-modal-title"
                    className="text-base font-semibold text-white truncate"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    Order via Discord Ticket
                  </h3>
                  <p className="text-xs text-slate-400 truncate">
                    {selectedTicketLabel}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3.5 text-sm text-slate-200 leading-relaxed">
                Hi {activePanelName} team, I would like to order{" "}
                <span className="text-white font-medium">
                  {selectedTicketLabel}
                </span>{" "}
                and receive my panel login credentials.
              </div>

              <div className="mt-4 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => handleCopyMessage(selectedTicketLabel)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium px-4 py-2.5 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Message copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy ticket message</span>
                    </>
                  )}
                </button>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Admin setup: sign in to the dashboard and paste your Discord
                  invite link in{" "}
                  <span className="text-slate-200 font-medium">
                    Settings → Platform Preferences
                  </span>
                  . Every order button will open Discord automatically.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
