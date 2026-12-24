export interface HostingPlan {
  id: string;
  name: string;
  price: string;
  billingCycle: string;
  specs: string[];
  location?: string;
}

export interface HostingSubcategory {
  id: string;
  name: string;
  description: string;
  processorNote?: string;
  plans: HostingPlan[];
}

export interface HostingCategory {
  id: string;
  group: "vps" | "minecraft" | "discord" | "games";
  name: string;
  shortLabel: string;
  description: string;
  highlights?: string[];
  processorNote?: string;
  icon: "server" | "layers" | "zap" | "blocks" | "bot" | "gamepad" | "globe";
  subcategories?: HostingSubcategory[];
  plans: HostingPlan[];
}

/**
 * Set VITE_DISCORD_TICKET_URL in your .env file (e.g. https://discord.gg/your-invite)
 * to send users directly to your Discord server when they choose a plan or category.
 */
export const DISCORD_TICKET_URL = (
  import.meta.env.VITE_DISCORD_TICKET_URL || ""
).trim();

/**
 * OA PANEL hosting categories and plans.
 */
export const HOSTING_CATEGORIES: HostingCategory[] = [
  {
    id: "minecraft-hosting",
    group: "minecraft",
    name: "Minecraft Hosting",
    shortLabel: "Minecraft",
    description:
      "High-performance Minecraft servers hosted in India with NVMe storage and always-on DDoS protection.",
    processorNote: "AMD Ryzen 7 Processor",
    highlights: [
      "AMD Ryzen 7 Processor",
      "24/7 DDoS Protection",
      "India Location",
      "Premium NVMe Storage",
      "High Performance CPU",
      "24/7 Online",
    ],
    icon: "blocks",
    plans: [
      {
        id: "mc-starter",
        name: "Starter",
        price: "₹40",
        billingCycle: "/mo",
        specs: ["2 GB RAM", "100% CPU", "10 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-bronze",
        name: "Bronze",
        price: "₹65",
        billingCycle: "/mo",
        specs: ["4 GB RAM", "150% CPU", "20 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-silver",
        name: "Silver",
        price: "₹95",
        billingCycle: "/mo",
        specs: ["6 GB RAM", "200% CPU", "30 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-gold",
        name: "Gold",
        price: "₹125",
        billingCycle: "/mo",
        specs: ["8 GB RAM", "250% CPU", "50 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-platinum",
        name: "Platinum",
        price: "₹175",
        billingCycle: "/mo",
        specs: ["12 GB RAM", "350% CPU", "75 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-diamond",
        name: "Diamond",
        price: "₹225",
        billingCycle: "/mo",
        specs: ["16 GB RAM", "450% CPU", "100 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-kohinoor",
        name: "Kohinoor",
        price: "₹320",
        billingCycle: "/mo",
        specs: ["24 GB RAM", "600% CPU", "150 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-obsidian",
        name: "Obsidian",
        price: "₹420",
        billingCycle: "/mo",
        specs: ["32 GB RAM", "750% CPU", "200 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-netherite",
        name: "Netherite",
        price: "₹600",
        billingCycle: "/mo",
        specs: ["48 GB RAM", "900% CPU", "300 GB NVMe"],
        location: "India Location",
      },
      {
        id: "mc-titan",
        name: "Titan",
        price: "₹800",
        billingCycle: "/mo",
        specs: ["64 GB RAM", "1200% CPU", "400 GB NVMe"],
        location: "India Location",
      },
    ],
  },
  {
    id: "vps-hosting",
    group: "vps",
    name: "VPS Hosting",
    shortLabel: "VPS",
    description:
      "Virtual private servers with dedicated IPv4 addresses across budget and future high-tier options.",
    icon: "server",
    subcategories: [
      {
        id: "budget-vps-hosting",
        name: "Budget VPS Hosting",
        description:
          "Affordable virtual private servers built for bots, panels, hosting nodes, and everyday workloads.",
        processorNote: "Intel Xeon E5-2680 v4 / E5-2690 v2 @ 3.00GHz",
        plans: [
          {
            id: "vps-1",
            name: "VPS-1",
            price: "₹250",
            billingCycle: "/month",
            specs: ["8 GB RAM", "2 vCore", "40 GB Storage", "1 Dedicated IPv4"],
          },
          {
            id: "vps-2",
            name: "VPS-2",
            price: "₹400",
            billingCycle: "/month",
            specs: ["16 GB RAM", "4 vCore", "80 GB Storage", "1 Dedicated IPv4"],
          },
          {
            id: "vps-3",
            name: "VPS-3",
            price: "₹600",
            billingCycle: "/month",
            specs: ["32 GB RAM", "6 vCore", "120 GB Storage", "1 Dedicated IPv4"],
          },
          {
            id: "vps-4",
            name: "VPS-4",
            price: "₹850",
            billingCycle: "/month",
            specs: ["48 GB RAM", "8 vCore", "180 GB Storage", "1 Dedicated IPv4"],
          },
          {
            id: "vps-5",
            name: "VPS-5",
            price: "₹999",
            billingCycle: "/month",
            specs: ["64 GB RAM", "10 vCore", "200 GB Storage", "1 Dedicated IPv4"],
          },
          {
            id: "vps-6",
            name: "VPS-6",
            price: "₹1,450",
            billingCycle: "/month",
            specs: ["94 GB RAM", "12 vCore", "250 GB Storage", "1 Dedicated IPv4"],
          },
        ],
      },
      {
        id: "paid-vps-hosting",
        name: "Paid VPS Hosting",
        description:
          "Higher-tier dedicated virtual server category reserved for upcoming production plans.",
        plans: [],
      },
    ],
    plans: [],
  },
  {
    id: "discord-bot-hosting",
    group: "discord",
    name: "Discord Bot Hosting",
    shortLabel: "Discord Bots",
    description:
      "Always-on runtime category prepared for custom Discord bots and automation services.",
    icon: "bot",
    plans: [],
  },
  {
    id: "game-server-hosting",
    group: "games",
    name: "Game Server Hosting",
    shortLabel: "Game Servers",
    description:
      "Primary category for popular multiplayer game server instances and communities.",
    icon: "gamepad",
    plans: [],
  },
  {
    id: "other-game-hosting",
    group: "games",
    name: "Other Game Hosting",
    shortLabel: "Other Games",
    description:
      "Flexible category reserved for additional titles and custom game server runtimes.",
    icon: "globe",
    plans: [],
  },
];

export const CATEGORY_FILTERS = [
  { id: "all", label: "All Categories" },
  { id: "minecraft", label: "Minecraft" },
  { id: "vps", label: "VPS Hosting" },
  { id: "discord", label: "Discord Bots" },
  { id: "games", label: "Game Hosting" },
] as const;

export type CategoryFilterId = (typeof CATEGORY_FILTERS)[number]["id"];
