import { Request, Response } from "express";
import { readJSON, writeJSON } from "../services/db.js";
import { createServerContainer, startContainer, stopContainer, restartContainer, deleteContainer, getContainerStatus, sendContainerCommand, attachContainerSocket, getContainerStats } from "../services/docker.js";
import { v4 as uuidv4 } from "uuid";
import fs from "fs-extra";
import path from "path";
import { ZipArchive } from "archiver";
import extract from "extract-zip";

export const getServers = async (req: Request, res: Response) => {
  const user = (req as any).user;
  const servers = await readJSON("servers.json") || [];
  
  // Filter for normal users
  const userServers = user.role === "admin" ? servers : servers.filter((s: any) => s.owner === user.id);

  // Update statuses
  const updatedServers = await Promise.all(userServers.map(async (server: any) => {
    if (server.containerId) {
      const status = await getContainerStatus(server.containerId);
      server.status = status?.State?.Running ? "online" : "offline";
    }
    return server;
  }));

  res.json(updatedServers);
};

export const getServer = async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user;
  const servers = await readJSON("servers.json") || [];
  const server = servers.find((s: any) => s.id === id);
  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }
  if (user.role !== "admin" && server.owner !== user.id) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const status = await getContainerStatus(server.containerId);
  server.status = status?.State?.Running ? "online" : "offline";
  res.json(server);
};

export const getServerStats = async (req: Request, res: Response) => {
  const { id } = req.params;
  const user = (req as any).user;
  const servers = await readJSON("servers.json") || [];
  const server = servers.find((s: any) => s.id === id);
  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return;
  }
  if (user.role !== "admin" && server.owner !== user.id) {
    return res.status(403).json({ error: "Forbidden" });
  }

  if (server.containerId) {
    const stats = await getContainerStats(server.containerId);
    res.json({
      ...stats,
      limitRam: server.ram ? server.ram * 1024 : 1024,
      limitCpu: server.cpu || 100,
      limitDisk: server.disk || 10
    });
  } else {
    res.json({ cpu: 0, ram: 0, disk: 0, limitRam: server.ram ? server.ram * 1024 : 1024, limitCpu: server.cpu || 100, limitDisk: server.disk || 10 });
  }
};

const ALLOWED_SERVER_TYPES = new Set(["minecraft", "discord-bot", "game", "web"]);

function isSafeBannerUrl(value: string): boolean {
  if (!value) return true;
  if (/^https?:\/\//i.test(value)) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+$/i.test(value)) return true;
  return false;
}

function computeExpiryIso(durationDays: number): string {
  const days = Math.max(1, Math.min(3650, Math.round(durationDays)));
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

export const createServer = async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== "admin") {
    return res.status(403).json({ error: "Only admins can create servers" });
  }
  const { name, ram, port, version, theme, cpu, disk, owner, ipAlias, type, durationDays, bannerUrl } = req.body;
  const serverType = typeof type === "string" && ALLOWED_SERVER_TYPES.has(type) ? type : "minecraft";
  const resolvedVersion = typeof version === "string" && version.trim()
    ? version.trim()
    : serverType === "discord-bot"
      ? "Node 22"
      : serverType === "web"
        ? "Nginx"
        : "1.21.4";

  if (!name || !ram || !port || !cpu || !disk) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const safeBanner = typeof bannerUrl === "string" ? bannerUrl.trim() : "";
  if (safeBanner && !isSafeBannerUrl(safeBanner)) {
    res.status(400).json({ error: "Banner URL must start with https://, http://, or be a valid image upload." });
    return;
  }

  const parsedDays = Number(durationDays);
  const hasDuration = Number.isFinite(parsedDays) && parsedDays > 0;
  const normalizedDays = hasDuration ? Math.max(1, Math.min(3650, Math.round(parsedDays))) : null;

  const id = uuidv4();
  const serverData = {
    id,
    name: String(name).trim().slice(0, 80),
    type: serverType,
    owner: owner || user.id,
    ram: Number(ram),
    cpu: Number(cpu),
    disk: Number(disk),
    port: Number(port),
    ipAlias: typeof ipAlias === "string" ? ipAlias.trim() : "",
    bannerUrl: safeBanner,
    version: resolvedVersion,
    theme: theme || "default",
    durationDays: normalizedDays,
    expiresAt: normalizedDays ? computeExpiryIso(normalizedDays) : null,
    status: "installing",
    createdAt: new Date().toISOString(),
    containerId: null as string | null,
  };

  const servers = await readJSON("servers.json") || [];
  servers.push(serverData);
  await writeJSON("servers.json", servers);

  try {
    const containerId = await createServerContainer(serverData);
    serverData.containerId = containerId;
    serverData.status = "offline";
    const nextServers = servers.map((s: any) => (s.id === id ? serverData : s));
    await writeJSON("servers.json", nextServers);
    res.json(serverData);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const updateOwner = async (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user.role !== "admin") {
    return res.status(403).json({ error: "Only admins can update owner" });
  }

  const { id } = req.params;
  const { owner } = req.body;

  if (!owner) return res.status(400).json({ error: "Owner required" });

  const servers = await readJSON("servers.json") || [];
  const server = servers.find((s: any) => s.id === id);

  if (!server) return res.status(404).json({ error: "Server not found" });

  server.owner = owner;
  await writeJSON("servers.json", servers);
  
  res.json({ success: true });
};

export const updateIpAlias = async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { id } = req.params;
  const { ipAlias } = req.body;

  const servers = await readJSON("servers.json") || [];
  const server = servers.find((s: any) => s.id === id);

  if (!server) return res.status(404).json({ error: "Server not found" });

  if (user.role !== "admin" && server.owner !== user.id) {
    return res.status(403).json({ error: "Forbidden" });
  }

  server.ipAlias = ipAlias;
  await writeJSON("servers.json", servers);
  
  res.json({ success: true });
};

export const updateServerMeta = async (req: Request, res: Response) => {
  const user = (req as any).user;
  const { id } = req.params;
  const { bannerUrl, ipAlias, durationDays } = req.body;

  const servers = await readJSON("servers.json") || [];
  const server = servers.find((s: any) => s.id === id);

  if (!server) return res.status(404).json({ error: "Server not found" });

  if (user.role !== "admin" && server.owner !== user.id) {
    return res.status(403).json({ error: "Forbidden" });
  }

  if (typeof bannerUrl === "string") {
    const trimmed = bannerUrl.trim();
    if (trimmed.length > 2_000_000) {
      return res.status(400).json({ error: "Banner image is too large." });
    }
    if (!isSafeBannerUrl(trimmed)) {
      return res.status(400).json({ error: "Banner URL must start with https://, http://, or be a valid image upload." });
    }
    server.bannerUrl = trimmed;
  }

  if (typeof ipAlias === "string") {
    server.ipAlias = ipAlias.trim().slice(0, 120);
  }

  if (durationDays !== undefined) {
    if (user.role !== "admin") {
      return res.status(403).json({ error: "Only admins can change server duration / expiry." });
    }
    if (durationDays === null || durationDays === "" || Number(durationDays) === 0) {
      server.durationDays = null;
      server.expiresAt = null;
    } else {
      const days = Number(durationDays);
      if (!Number.isFinite(days) || days < 1 || days > 3650) {
        return res.status(400).json({ error: "Duration must be between 1 and 3650 days." });
      }
      server.durationDays = Math.round(days);
      server.expiresAt = computeExpiryIso(days);
    }
  }

  await writeJSON("servers.json", servers);
  res.json({ success: true, server });
};

export const deleteServer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const user = (req as any).user;
    
    let servers = await readJSON("servers.json") || [];
    const server = servers.find((s: any) => s.id === id);
    
    if (!server) {
      return res.status(404).json({ error: "Server not found" });
    }

    if (user.role !== "admin") {
      return res.status(403).json({ error: "Only admins can delete servers" });
    }

    if (server.containerId) {
      await deleteContainer(server.containerId);
    }
    
    servers = servers.filter((s: any) => s.id !== id);
    await writeJSON("servers.json", servers);
    
    // Remove files
    const serverDir = path.join(process.cwd(), ".data", "servers", id);
    try {
      await fs.remove(serverDir);
    } catch (e) {
      console.error("Failed to remove server directory", e);
    }
    
    res.json({ success: true });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

export const startServer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const servers = await readJSON("servers.json") || [];
    const server = servers.find((s: any) => s.id === id);
    if (!server || !server.containerId) {
      return res.status(404).json({ error: "Not found" });
    }
    await startContainer(server.containerId);
    await attachContainerSocket(server.containerId, server.id);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Start server error:", err);
    res.status(500).json({ error: err.message || "Failed to start server" });
  }
};

export const stopServer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const servers = await readJSON("servers.json") || [];
    const server = servers.find((s: any) => s.id === id);
    if (!server || !server.containerId) {
      return res.status(404).json({ error: "Not found" });
    }
    await stopContainer(server.containerId);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Stop server error:", err);
    res.status(500).json({ error: err.message || "Failed to stop server" });
  }
};

export const restartServer = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const servers = await readJSON("servers.json") || [];
    const server = servers.find((s: any) => s.id === id);
    if (!server || !server.containerId) {
      return res.status(404).json({ error: "Not found" });
    }
    await restartContainer(server.containerId);
    await attachContainerSocket(server.containerId, server.id);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Restart server error:", err);
    res.status(500).json({ error: err.message || "Failed to restart server" });
  }
};

export const sendCommand = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { command } = req.body;
    const servers = await readJSON("servers.json") || [];
    const server = servers.find((s: any) => s.id === id);
    if (!server || !server.containerId) {
      return res.status(404).json({ error: "Not found" });
    }
    await sendContainerCommand(server.containerId, command);
    res.json({ success: true });
  } catch (err: any) {
    console.error("Command error:", err);
    res.status(500).json({ error: err.message || "Failed to send command" });
  }
};

export const changeServerVersion = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { version } = req.body;
    const user = (req as any).user;
    
    if (!version) return res.status(400).json({ error: "Version is required" });
    
    let servers = await readJSON("servers.json") || [];
    const server = servers.find((s: any) => s.id === id);
    
    if (!server) {
      return res.status(404).json({ error: "Server not found" });
    }

    if (user.role !== "admin" && server.owner !== user.id) {
      return res.status(403).json({ error: "Only admins or owners can change version" });
    }

    if (server.containerId) {
      const status = await getContainerStatus(server.containerId);
      if (status?.State?.Running) {
        return res.status(400).json({ error: "Server must be stopped before changing version. Please stop the server first." });
      }
      // Delete old container
      await deleteContainer(server.containerId);
    }
    
    // Automatically delete paper config files when changing version to avoid NumberFormatException
    const serverDir = path.join(process.cwd(), ".data", "servers", id);
    const filesToDelete = [
      "paper-global.yml", "paper-world-defaults.yml", "paper.yml",
      "config/paper-global.yml", "config/paper-world-defaults.yml",
      "world/data/random_sequences.dat"
    ];
    
    for (const file of filesToDelete) {
      const filePath = path.join(serverDir, file);
      try {
        if (await fs.pathExists(filePath)) {
          await fs.remove(filePath);
        }
      } catch (e) {
        console.error(`Failed to delete ${file}`, e);
      }
    }
    
    server.version = version;
    // Recreate container with new version env
    const newContainerId = await createServerContainer(server);
    server.containerId = newContainerId;
    
    await writeJSON("servers.json", servers);
    
    res.json({ success: true, version });
  } catch (err: any) {
    console.error("Change version error", err);
    res.status(500).json({ error: err.message });
  }
};

// File manager basics
export const getFiles = async (req: Request, res: Response) => {
  const { id } = req.params;
  const dirPath = req.query.path ? String(req.query.path) : "/";
  const targetPath = path.join(process.cwd(), ".data", "servers", id, dirPath);
  
  if (!targetPath.startsWith(path.join(process.cwd(), ".data", "servers", id))) {
    return res.status(403).json({ error: "Invalid path" });
  }

  try {
    const stats = await fs.stat(targetPath).catch(() => null);
    if (!stats) {
      // Return empty if not found
      return res.json([]);
    }
    if (stats.isFile()) {
       const content = await fs.readFile(targetPath, "utf-8");
       return res.json({ isFile: true, content });
    }
    const files = await fs.readdir(targetPath, { withFileTypes: true });
    res.json(files.map(f => ({
      name: f.name,
      isDirectory: f.isDirectory(),
      size: f.isDirectory() ? 0 : fs.statSync(path.join(targetPath, f.name)).size
    })));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

export const uploadFile = async (req: Request, res: Response) => {
  const { id } = req.params;
  const dirPath = req.body.path || "/";
  const targetPath = path.join(process.cwd(), ".data", "servers", id, dirPath);
  
  if (req.file) {
    await fs.ensureDir(targetPath);
    await fs.move(req.file.path, path.join(targetPath, req.file.originalname), { overwrite: true });
  }
  res.json({ success: true });
};

export const deleteFile = async (req: Request, res: Response) => {
  const { id } = req.params;
  const filePaths = req.body.paths || (req.body.path ? [req.body.path] : []);
  
  try {
    for (const filePath of filePaths) {
      const targetPath = path.join(process.cwd(), ".data", "servers", id, filePath);
      
      if (!targetPath.startsWith(path.join(process.cwd(), ".data", "servers", id))) {
        return res.status(403).json({ error: "Invalid path" });
      }
      
      await fs.remove(targetPath);
    }
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
};

export const zipFiles = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { dirPath, fileNames, outputName } = req.body;
  
  const baseDir = path.join(process.cwd(), ".data", "servers", id, dirPath);
  const outZipPath = path.join(baseDir, outputName || "archive.zip");

  if (!baseDir.startsWith(path.join(process.cwd(), ".data", "servers", id))) {
    return res.status(403).json({ error: "Invalid path" });
  }

  try {
    const output = fs.createWriteStream(outZipPath);
    const archive = new ZipArchive({ zlib: { level: 9 } });

    output.on("close", () => {
      res.json({ success: true, filename: outputName || "archive.zip" });
    });

    archive.on("error", (err: any) => {
      console.error("Archive error:", err);
      if (!res.headersSent) res.status(500).json({ error: err.message });
    });

    archive.pipe(output);

    for (const name of fileNames) {
      const filePath = path.join(baseDir, name);
      const stat = await fs.stat(filePath);
      if (stat.isDirectory()) {
        archive.directory(filePath, name);
      } else {
        archive.file(filePath, { name });
      }
    }

    await archive.finalize();
  } catch (e: any) {
    if (!res.headersSent) res.status(500).json({ error: e.message });
  }
};

export const renameFile = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { oldPath, newPath } = req.body;

  const targetOldPath = path.join(process.cwd(), ".data", "servers", id, oldPath);
  const targetNewPath = path.join(process.cwd(), ".data", "servers", id, newPath);

  if (!targetOldPath.startsWith(path.join(process.cwd(), ".data", "servers", id)) ||
      !targetNewPath.startsWith(path.join(process.cwd(), ".data", "servers", id))) {
    return res.status(403).json({ error: "Invalid path" });
  }

  try {
    await fs.rename(targetOldPath, targetNewPath);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
}

export const unzipFile = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { path: filePath } = req.body;

  const targetPath = path.join(process.cwd(), ".data", "servers", id, filePath);
  
  if (!targetPath.startsWith(path.join(process.cwd(), ".data", "servers", id))) {
    return res.status(403).json({ error: "Invalid path" });
  }

  try {
    const destDir = path.dirname(targetPath);
    await extract(targetPath, { dir: destDir });
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
};

export const saveFileContent = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { filePath, content } = req.body;

  const targetPath = path.join(process.cwd(), ".data", "servers", id, filePath);

  if (!targetPath.startsWith(path.join(process.cwd(), ".data", "servers", id))) {
    return res.status(403).json({ error: "Invalid path" });
  }

  try {
    await fs.writeFile(targetPath, content, "utf-8");
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
}

export const getBackups = async (req: Request, res: Response) => {
  const { id } = req.params;
  const backupsDir = path.join(process.cwd(), ".data", "backups", id);
  await fs.ensureDir(backupsDir);

  try {
    const files = await fs.readdir(backupsDir);
    const backups = [];
    for (const file of files) {
      if (file.endsWith(".zip")) {
        const stats = await fs.stat(path.join(backupsDir, file));
        backups.push({
          filename: file,
          size: stats.size,
          createdAt: stats.birthtime,
        });
      }
    }
    backups.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    res.json(backups);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
};

export const createBackup = async (req: Request, res: Response) => {
  const { id } = req.params;
  const serverDir = path.join(process.cwd(), ".data", "servers", id);
  const backupsDir = path.join(process.cwd(), ".data", "backups", id);
  await fs.ensureDir(backupsDir);

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `backup-${timestamp}.zip`;
  const backupPath = path.join(backupsDir, filename);

  try {
    const serverExists = await fs.pathExists(serverDir);
    if (!serverExists) {
       await fs.ensureDir(serverDir); // ensure it acts properly if empty
    }

    const output = fs.createWriteStream(backupPath);
    const archive = new ZipArchive({ zlib: { level: 9 } });

    output.on("close", () => {
      if (!res.headersSent) res.json({ success: true, filename });
    });

    archive.on("error", (err: any) => {
      console.error("Archive error:", err);
      if (!res.headersSent) res.status(500).json({ error: err.message });
    });

    archive.pipe(output);
    archive.directory(serverDir, false);
    await archive.finalize();
  } catch (e: any) {
    if (!res.headersSent) res.status(500).json({ error: e.message });
  }
};

export const downloadBackup = async (req: Request, res: Response) => {
  const { id, filename } = req.params;
  const backupPath = path.join(process.cwd(), ".data", "backups", id, filename);

  // basic path traversal prevention
  if (!backupPath.startsWith(path.join(process.cwd(), ".data", "backups", id))) {
    return res.status(403).send("Invalid path");
  }

  if (await fs.pathExists(backupPath)) {
    res.download(backupPath);
  } else {
    res.status(404).send("Backup not found");
  }
};

export const deleteBackup = async (req: Request, res: Response) => {
  const { id, filename } = req.params;
  const backupPath = path.join(process.cwd(), ".data", "backups", id, filename);

  if (!backupPath.startsWith(path.join(process.cwd(), ".data", "backups", id))) {
    return res.status(403).json({ error: "Invalid path" });
  }

  try {
    await fs.remove(backupPath);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
};

// ==============================================================================
// Plugin Installer (Modrinth API proxy + safe .jar management)
// ==============================================================================

async function requireServerAccess(req: Request, res: Response) {
  const { id } = req.params;
  const user = (req as any).user;
  const servers = await readJSON("servers.json") || [];
  const server = servers.find((s: any) => s.id === id);
  if (!server) {
    res.status(404).json({ error: "Server not found" });
    return null;
  }
  if (user.role !== "admin" && server.owner !== user.id) {
    res.status(403).json({ error: "Forbidden" });
    return null;
  }
  return server;
}

function getPluginsDir(serverId: string): string {
  const safeId = path.basename(String(serverId));
  return path.resolve(process.cwd(), ".data", "servers", safeId, "plugins");
}

export const getInstalledPlugins = async (req: Request, res: Response) => {
  const server = await requireServerAccess(req, res);
  if (!server) return;
  try {
    const pluginsDir = getPluginsDir(server.id);
    await fs.ensureDir(pluginsDir);
    const entries = await fs.readdir(pluginsDir, { withFileTypes: true });
    const plugins = [];
    for (const entry of entries) {
      if (entry.isFile() && entry.name.toLowerCase().endsWith(".jar")) {
        const stat = await fs.stat(path.join(pluginsDir, entry.name));
        plugins.push({
          filename: entry.name,
          size: stat.size,
          updatedAt: stat.mtime.toISOString(),
        });
      }
    }
    plugins.sort((a, b) => a.filename.localeCompare(b.filename));
    res.json(plugins);
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Failed to list plugins" });
  }
};

export const searchPlugins = async (req: Request, res: Response) => {
  const server = await requireServerAccess(req, res);
  if (!server) return;
  const query = String(req.query.q || "").trim().slice(0, 80);
  try {
    const facets = encodeURIComponent(
      JSON.stringify([["project_type:plugin"], ["categories:paper", "categories:spigot", "categories:purpur"]])
    );
    const url = `https://api.modrinth.com/v2/search?query=${encodeURIComponent(query)}&facets=${facets}&limit=12`;
    const response = await fetch(url, {
      headers: { "User-Agent": "OA-PANEL/1.0 (self-hosted hosting panel)" },
    });
    if (!response.ok) {
      return res.status(502).json({ error: `Modrinth returned status ${response.status}.` });
    }
    const data: any = await response.json();
    const hits = Array.isArray(data?.hits)
      ? data.hits.map((hit: any) => ({
          projectId: hit.project_id,
          slug: hit.slug,
          title: hit.title,
          description: hit.description,
          author: hit.author,
          downloads: hit.downloads,
          iconUrl: hit.icon_url || "",
          latestVersion: hit.latest_version || "",
          categories: Array.isArray(hit.categories) ? hit.categories.slice(0, 5) : [],
        }))
      : [];
    res.json({ hits });
  } catch (e: any) {
    res.status(502).json({ error: "Could not reach Modrinth right now. Check outbound internet access." });
  }
};

export const installPlugin = async (req: Request, res: Response) => {
  const server = await requireServerAccess(req, res);
  if (!server) return;
  const projectId = String(req.body?.projectId || "").trim();
  if (!projectId || !/^[a-zA-Z0-9_-]{1,64}$/.test(projectId)) {
    return res.status(400).json({ error: "Invalid Modrinth project ID." });
  }

  try {
    const versionsUrl = `https://api.modrinth.com/v2/project/${encodeURIComponent(projectId)}/version?loaders=${encodeURIComponent(
      JSON.stringify(["paper", "purpur", "spigot"])
    )}`;
    const verRes = await fetch(versionsUrl, {
      headers: { "User-Agent": "OA-PANEL/1.0 (self-hosted hosting panel)" },
    });
    if (!verRes.ok) {
      return res.status(502).json({ error: "Failed to fetch plugin versions from Modrinth." });
    }
    const versions: any[] = await verRes.json();
    if (!Array.isArray(versions) || versions.length === 0) {
      return res.status(404).json({ error: "No compatible Paper/Spigot/Purpur release found for this plugin." });
    }

    const mcVersion = String(server.version || "").trim();
    const matched =
      versions.find((v) => Array.isArray(v.game_versions) && mcVersion && v.game_versions.includes(mcVersion)) ||
      versions[0];
    const files: any[] = Array.isArray(matched?.files) ? matched.files : [];
    const primaryFile =
      files.find((f) => f.primary && String(f.filename || "").toLowerCase().endsWith(".jar")) ||
      files.find((f) => String(f.filename || "").toLowerCase().endsWith(".jar"));

    if (!primaryFile?.url || !primaryFile?.filename) {
      return res.status(404).json({ error: "No downloadable .jar file found." });
    }

    const parsedUrl = new URL(primaryFile.url);
    if (parsedUrl.protocol !== "https:" || !(parsedUrl.hostname.endsWith("modrinth.com"))) {
      return res.status(400).json({ error: "Unexpected download host blocked for safety." });
    }

    const safeFilename = path.basename(String(primaryFile.filename)).replace(/[^a-zA-Z0-9._-]/g, "_");
    if (!safeFilename.toLowerCase().endsWith(".jar")) {
      return res.status(400).json({ error: "Downloaded file must be a .jar plugin." });
    }

    const pluginsDir = getPluginsDir(server.id);
    await fs.ensureDir(pluginsDir);
    const destPath = path.resolve(pluginsDir, safeFilename);
    if (!destPath.startsWith(pluginsDir + path.sep)) {
      return res.status(403).json({ error: "Invalid plugin destination path." });
    }

    const jarRes = await fetch(primaryFile.url, {
      headers: { "User-Agent": "OA-PANEL/1.0 (self-hosted hosting panel)" },
    });
    if (!jarRes.ok) {
      return res.status(502).json({ error: "Failed to download plugin file from Modrinth CDN." });
    }

    const arrayBuf = await jarRes.arrayBuffer();
    if (arrayBuf.byteLength > 80 * 1024 * 1024) {
      return res.status(400).json({ error: "Plugin file exceeds 80 MB safety limit." });
    }
    await fs.writeFile(destPath, Buffer.from(arrayBuf));

    res.json({
      success: true,
      filename: safeFilename,
      versionNumber: matched.version_number || "",
      size: arrayBuf.byteLength,
    });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Failed to install plugin." });
  }
};

export const deletePlugin = async (req: Request, res: Response) => {
  const server = await requireServerAccess(req, res);
  if (!server) return;
  const rawName = String(req.params.filename || "");
  const safeName = path.basename(rawName);
  if (!safeName || safeName !== rawName || !safeName.toLowerCase().endsWith(".jar")) {
    return res.status(400).json({ error: "Invalid plugin filename." });
  }
  const pluginsDir = getPluginsDir(server.id);
  const targetPath = path.resolve(pluginsDir, safeName);
  if (!targetPath.startsWith(pluginsDir + path.sep)) {
    return res.status(403).json({ error: "Invalid plugin path." });
  }
  try {
    if (!(await fs.pathExists(targetPath))) {
      return res.status(404).json({ error: "Plugin not found." });
    }
    await fs.remove(targetPath);
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ error: e.message || "Failed to delete plugin." });
  }
};