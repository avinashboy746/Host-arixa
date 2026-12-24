import React, { createContext, useContext, useState, useEffect } from "react";
import axios from "axios";

export const SettingsContext = createContext<any>(null);

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const [panelName, setPanelName] = useState<string>("OA PANEL");
  const [discordTicketUrl, setDiscordTicketUrl] = useState<string>("");

  const fetchSettings = async () => {
    try {
      const res = await axios.get("/api/settings");
      if (res.data.panelName) {
        setPanelName(res.data.panelName);
      }
      if (typeof res.data.discordTicketUrl === "string") {
        setDiscordTicketUrl(res.data.discordTicketUrl);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        panelName,
        setPanelName,
        discordTicketUrl,
        setDiscordTicketUrl,
        fetchSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => useContext(SettingsContext);
