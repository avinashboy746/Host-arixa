import express from "express";
import { getPaperVersions } from "../services/docker.js";
import { requireAuth } from "../middleware/auth.js";
import os from "os";
import { readJSON, writeJSON } from "../services/db.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";

const router = express.Router();

router.use(requireAuth);

router.get("/paper-versions", async (req, res) => {
  const versions = await getPaperVersions();
  res.json(versions);
});

router.get("/stats", (req, res) => {
  const cpus = os.cpus();
  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();
  
  res.json({
    cpuUsage: Math.round(os.loadavg()[0] * 100) / 100, // rough approx
    totalMemory,
    freeMemory,
    ramUsage: Math.round(((totalMemory - freeMemory) / totalMemory) * 100),
    diskUsage: 0, // Mocked for now
  });
});

router.get("/users", async (req, res) => {
  const user = (req as any).user;
  if(user.role !== "admin") return res.status(403).json({ error: "Forbidden"});
  const users = await readJSON("users.json") || [];
  // never return passwords
  res.json(users.map((u: any) => ({ id: u.id, username: u.username, role: u.role || 'admin', createdAt: u.createdAt })));
});

router.post("/users", async (req, res) => {
  const user = (req as any).user;
  if(user.role !== "admin") return res.status(403).json({ error: "Forbidden"});
  const { username, password, role } = req.body;
  if (!username || !password || !role) return res.status(400).json({ error: "Missing fields" });

  const users = await readJSON("users.json") || [];
  if (users.find((u: any) => u.username === username)) return res.status(400).json({ error: "Username taken" });

  const hashedPassword = await bcrypt.hash(password, 10);
  users.push({
    id: Date.now().toString(),
    username,
    password: hashedPassword,
    role,
    createdAt: new Date().toISOString()
  });

  await writeJSON("users.json", users);
  res.json({ success: true });
});

router.delete("/users/:id", async (req, res) => {
  const user = (req as any).user;
  if(user.role !== "admin") return res.status(403).json({ error: "Forbidden"});
  
  let users = await readJSON("users.json") || [];
  users = users.filter((u: any) => u.id !== req.params.id);
  await writeJSON("users.json", users);
  res.json({ success: true });
});

const ALLOWED_THEMES = new Set(["blue", "emerald", "purple", "red", "amber"]);

function isSafeImageUrl(value: string): boolean {
  if (!value) return true;
  if (/^https?:\/\//i.test(value)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(value)) return true;
  return false;
}

function sanitizePlan(raw: any, index: number) {
  const name = typeof raw?.name === "string" ? raw.name.trim().slice(0, 80) : "";
  const price = typeof raw?.price === "string" ? raw.price.trim().slice(0, 40) : "";
  const billingCycle = typeof raw?.billingCycle === "string" ? raw.billingCycle.trim().slice(0, 24) : "/mo";
  const specs = Array.isArray(raw?.specs)
    ? raw.specs.map((s: any) => String(s).trim()).filter(Boolean).slice(0, 12)
    : [];
  const location = typeof raw?.location === "string" ? raw.location.trim().slice(0, 60) : undefined;
  return {
    id: typeof raw?.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : `plan-${Date.now()}-${index}`,
    name: name || `Plan ${index + 1}`,
    price: price || "₹0",
    billingCycle: billingCycle || "/mo",
    specs,
    ...(location ? { location } : {}),
  };
}

function sanitizeCategories(raw: any): any[] | null {
  if (!Array.isArray(raw)) return null;
  const allowedGroups = new Set(["vps", "minecraft", "discord", "games", "web"]);
  const allowedIcons = new Set(["server", "layers", "zap", "blocks", "bot", "gamepad", "globe"]);
  return raw.slice(0, 20).map((cat: any, idx: number) => ({
    id: typeof cat?.id === "string" && cat.id.trim() ? cat.id.trim().slice(0, 64) : `cat-${idx}`,
    group: allowedGroups.has(cat?.group) ? cat.group : "games",
    name: typeof cat?.name === "string" ? cat.name.trim().slice(0, 80) : "Category",
    shortLabel: typeof cat?.shortLabel === "string" ? cat.shortLabel.trim().slice(0, 40) : "Category",
    description: typeof cat?.description === "string" ? cat.description.trim().slice(0, 300) : "",
    ...(Array.isArray(cat?.highlights)
      ? { highlights: cat.highlights.map((h: any) => String(h).trim()).filter(Boolean).slice(0, 10) }
      : {}),
    ...(typeof cat?.processorNote === "string" && cat.processorNote.trim()
      ? { processorNote: cat.processorNote.trim().slice(0, 120) }
      : {}),
    icon: allowedIcons.has(cat?.icon) ? cat.icon : "server",
    ...(Array.isArray(cat?.subcategories)
      ? {
          subcategories: cat.subcategories.slice(0, 10).map((sub: any, sIdx: number) => ({
            id: typeof sub?.id === "string" && sub.id.trim() ? sub.id.trim().slice(0, 64) : `sub-${sIdx}`,
            name: typeof sub?.name === "string" ? sub.name.trim().slice(0, 80) : "Subcategory",
            description: typeof sub?.description === "string" ? sub.description.trim().slice(0, 300) : "",
            ...(typeof sub?.processorNote === "string" && sub.processorNote.trim()
              ? { processorNote: sub.processorNote.trim().slice(0, 120) }
              : {}),
            plans: Array.isArray(sub?.plans) ? sub.plans.slice(0, 40).map(sanitizePlan) : [],
          })),
        }
      : {}),
    plans: Array.isArray(cat?.plans) ? cat.plans.slice(0, 40).map(sanitizePlan) : [],
  }));
}

router.put("/settings", async (req, res) => {
  const user = (req as any).user;
  if (user.role !== "admin") return res.status(403).json({ error: "Forbidden" });
  const {
    panelName,
    discordTicketUrl,
    logoUrl,
    loginBannerUrl,
    serverBannerUrl,
    themeAccent,
    hostingCategories,
  } = req.body;
  const settings = await readJSON("settings.json") || {};

  if (typeof panelName === "string") {
    settings.panelName = panelName.trim().slice(0, 60) || "OA PANEL";
  }

  if (typeof discordTicketUrl === "string") {
    const trimmed = discordTicketUrl.trim();
    if (trimmed && !/^https?:\/\//i.test(trimmed)) {
      return res.status(400).json({ error: "Discord link must start with https:// or http://" });
    }
    settings.discordTicketUrl = trimmed;
  }

  for (const [key, val] of [
    ["logoUrl", logoUrl],
    ["loginBannerUrl", loginBannerUrl],
    ["serverBannerUrl", serverBannerUrl],
  ] as const) {
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (trimmed.length > 2_000_000) {
        return res.status(400).json({ error: `${key} is too large (max ~1.5 MB data URL).` });
      }
      if (!isSafeImageUrl(trimmed)) {
        return res.status(400).json({ error: `${key} must start with https://, http://, or be a valid image upload.` });
      }
      settings[key] = trimmed;
    }
  }

  if (typeof themeAccent === "string") {
    if (!ALLOWED_THEMES.has(themeAccent)) {
      return res.status(400).json({ error: "Invalid theme accent." });
    }
    settings.themeAccent = themeAccent;
  }

  if (hostingCategories === null) {
    settings.hostingCategories = null;
  } else if (hostingCategories !== undefined) {
    const cleaned = sanitizeCategories(hostingCategories);
    if (!cleaned) {
      return res.status(400).json({ error: "hostingCategories must be an array." });
    }
    settings.hostingCategories = cleaned;
  }

  await writeJSON("settings.json", settings);
  res.json({
    success: true,
    panelName: settings.panelName || "OA PANEL",
    discordTicketUrl: settings.discordTicketUrl || "",
    logoUrl: settings.logoUrl || "",
    loginBannerUrl: settings.loginBannerUrl || "",
    serverBannerUrl: settings.serverBannerUrl || "",
    themeAccent: settings.themeAccent || "blue",
    hostingCategories: Array.isArray(settings.hostingCategories) ? settings.hostingCategories : null,
  });
});

// VPS Nodes management (admin only)
router.get("/nodes", async (req, res) => {
  const user = (req as any).user;
  if (user.role !== "admin") return res.status(403).json({ error: "Forbidden" });
  const nodes = await readJSON("nodes.json");
  res.json(Array.isArray(nodes) ? nodes : []);
});

router.post("/nodes", async (req, res) => {
  const user = (req as any).user;
  if (user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

  const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 80) : "";
  const host = typeof req.body?.host === "string" ? req.body.host.trim().slice(0, 120) : "";
  const location = typeof req.body?.location === "string" ? req.body.location.trim().slice(0, 80) : "India";
  const port = Number(req.body?.port || 8080);
  const memoryGB = Number(req.body?.memoryGB || 0);
  const diskGB = Number(req.body?.diskGB || 0);

  if (!name || !host) {
    return res.status(400).json({ error: "Node name and host/IP are required." });
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return res.status(400).json({ error: "Port must be between 1 and 65535." });
  }
  if (memoryGB <= 0 || diskGB <= 0) {
    return res.status(400).json({ error: "Memory and disk capacity must be positive numbers." });
  }

  const rawNodes = await readJSON("nodes.json");
  const nodes = Array.isArray(rawNodes) ? rawNodes : [];
  const node = {
    id: `node-${crypto.randomBytes(6).toString("hex")}`,
    name,
    host,
    port,
    location: location || "India",
    memoryGB,
    diskGB,
    token: crypto.randomBytes(24).toString("hex"),
    status: "Pending setup",
    createdAt: new Date().toISOString(),
  };

  nodes.push(node);
  await writeJSON("nodes.json", nodes);
  res.json(node);
});

router.delete("/nodes/:id", async (req, res) => {
  const user = (req as any).user;
  if (user.role !== "admin") return res.status(403).json({ error: "Forbidden" });

  const rawNodes = await readJSON("nodes.json");
  const nodes = Array.isArray(rawNodes) ? rawNodes : [];
  const next = nodes.filter((n: any) => n.id !== req.params.id);
  if (next.length === nodes.length) {
    return res.status(404).json({ error: "Node not found" });
  }
  await writeJSON("nodes.json", next);
  res.json({ success: true });
});

export default router;
