import express from "express";
import jwt from "jsonwebtoken";
import { readJSON } from "../services/db.js";

const router = express.Router();
import authRoutes from "./auth.js";
import serverRoutes from "./servers.js";
import systemRoutes from "./system.js";

router.use("/auth", authRoutes);
router.use("/servers", serverRoutes);
router.use("/system", systemRoutes);

router.get("/settings", async (req, res) => {
  const settings = await readJSON("settings.json") || {};
  res.json({
    panelName: settings.panelName || "OA PANEL",
    discordTicketUrl: settings.discordTicketUrl || "",
    logoUrl: settings.logoUrl || "",
    loginBannerUrl: settings.loginBannerUrl || "",
    serverBannerUrl: settings.serverBannerUrl || "",
    themeAccent: settings.themeAccent || "blue",
    hostingCategories: Array.isArray(settings.hostingCategories) ? settings.hostingCategories : null,
  });
});

export default router;
