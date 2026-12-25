import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";
import { HOSTING_CATEGORIES, THEME_ACCENTS, type HostingCategory, type ThemeAccentKey } from "../data/hostingCategories";

export const SettingsContext = createContext<any>(null);

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const [panelName, setPanelName] = useState<string>("OA PANEL");
  const [discordTicketUrl, setDiscordTicketUrl] = useState<string>("");
  const [logoUrl, setLogoUrl] = useState<string>("");
  const [loginBannerUrl, setLoginBannerUrl] = useState<string>("");
  const [serverBannerUrl, setServerBannerUrl] = useState<string>("");
  const [themeAccent, setThemeAccent] = useState<ThemeAccentKey>("blue");
  const [hostingCategories, setHostingCategories] = useState<HostingCategory[] | null>(null);

  const applyTheme = (accentKey: string) => {
    const key = (accentKey in THEME_ACCENTS ? accentKey : "blue") as ThemeAccentKey;
    const token = THEME_ACCENTS[key];
    document.documentElement.style.setProperty("--oa-accent", token.hex);
    document.documentElement.style.setProperty("--oa-accent-soft", token.soft);
    document.documentElement.style.setProperty("--oa-accent-border", token.border);
  };

  const fetchSettings = async () => {
    try {
      const res = await axios.get("/api/settings");
      if (res.data.panelName) setPanelName(res.data.panelName);
      if (typeof res.data.discordTicketUrl === "string") setDiscordTicketUrl(res.data.discordTicketUrl);
      if (typeof res.data.logoUrl === "string") setLogoUrl(res.data.logoUrl);
      if (typeof res.data.loginBannerUrl === "string") setLoginBannerUrl(res.data.loginBannerUrl);
      if (typeof res.data.serverBannerUrl === "string") setServerBannerUrl(res.data.serverBannerUrl);
      if (typeof res.data.themeAccent === "string" && res.data.themeAccent in THEME_ACCENTS) {
        setThemeAccent(res.data.themeAccent as ThemeAccentKey);
        applyTheme(res.data.themeAccent);
      } else {
        applyTheme("blue");
      }
      if (Array.isArray(res.data.hostingCategories) && res.data.hostingCategories.length > 0) {
        setHostingCategories(res.data.hostingCategories);
      } else {
        setHostingCategories(null);
      }
    } catch (e) {
      applyTheme("blue");
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    applyTheme(themeAccent);
  }, [themeAccent]);

  const effectiveCategories = hostingCategories && hostingCategories.length > 0 ? hostingCategories : HOSTING_CATEGORIES;

  return (
    <SettingsContext.Provider
      value={{
        panelName,
        setPanelName,
        discordTicketUrl,
        setDiscordTicketUrl,
        logoUrl,
        setLogoUrl,
        loginBannerUrl,
        setLoginBannerUrl,
        serverBannerUrl,
        setServerBannerUrl,
        themeAccent,
        setThemeAccent,
        hostingCategories,
        setHostingCategories,
        effectiveCategories,
        fetchSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
