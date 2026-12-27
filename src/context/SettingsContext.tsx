import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";
import type { NewsArticle, VillageSettings } from "../types";

const DEFAULT_SETTINGS: VillageSettings = {
  village_name: "Emerald Valley Village",
  tagline: "Village Tourism",
  location_short: "Mountain Region, Evergreen State",
  address: "123 Mountain Road, Emerald Valley, Evergreen State, 12345",
  phone: "+1 (555) 123-4567",
  email: "info@emeraldvalley.com",
  support_email: "support@emeraldvalley.com",
  office_hours: "Mon-Fri: 9AM-5PM | Sat: 10AM-2PM",
  hall_rate_morning: "75.00",
  hall_rate_afternoon: "90.00",
  hall_rate_full_day: "150.00",
  utility_admin_fee: "1.50",
  established_year: "1843",
};

interface SettingsContextValue {
  settings: VillageSettings;
  alerts: NewsArticle[];
  refreshSettings: () => Promise<void>;
  refreshAlerts: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<VillageSettings>(DEFAULT_SETTINGS);
  const [alerts, setAlerts] = useState<NewsArticle[]>([]);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await apiRequest<{ settings: VillageSettings }>("/api/settings");
      setSettings((prev) => ({ ...prev, ...res.settings }));
    } catch {
      // keep fallback settings
    }
  }, []);

  const refreshAlerts = useCallback(async () => {
    try {
      const res = await apiRequest<{ articles: NewsArticle[] }>("/api/news?alertsOnly=true");
      setAlerts(res.articles || []);
    } catch {
      setAlerts([]);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
    refreshAlerts();
  }, [refreshSettings, refreshAlerts]);

  return (
    <SettingsContext.Provider value={{ settings, alerts, refreshSettings, refreshAlerts }}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}
