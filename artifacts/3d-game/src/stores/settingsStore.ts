const SETTINGS_KEY = "xplay_settings";

export type LayoutPreset =
  | "default-grid"
  | "compact-grid"
  | "large-cards"
  | "list-view"
  | "two-col"
  | "four-col"
  | "icon-only"
  | "minimal"
  | "detailed"
  | "cozy";

export interface LayoutConfig {
  id: LayoutPreset;
  name: string;
  description: string;
  gridCols: string;
  cardStyle: "default" | "compact" | "large" | "icon" | "list" | "detailed" | "minimal" | "cozy";
}

export const LAYOUT_PRESETS: LayoutConfig[] = [
  { id: "default-grid", name: "Default Grid", description: "3-column card grid", gridCols: "grid-cols-3 sm:grid-cols-4", cardStyle: "default" },
  { id: "compact-grid", name: "Compact Grid", description: "Small 4-column tiles", gridCols: "grid-cols-4 sm:grid-cols-5", cardStyle: "compact" },
  { id: "large-cards", name: "Large Cards", description: "Big 2-column cards", gridCols: "grid-cols-2", cardStyle: "large" },
  { id: "list-view", name: "List View", description: "Single column list", gridCols: "grid-cols-1", cardStyle: "list" },
  { id: "two-col", name: "Two Columns", description: "2-column layout", gridCols: "grid-cols-2", cardStyle: "default" },
  { id: "four-col", name: "Four Columns", description: "4-column dense grid", gridCols: "grid-cols-4", cardStyle: "default" },
  { id: "icon-only", name: "Icon Only", description: "Icons without text", gridCols: "grid-cols-5 sm:grid-cols-6", cardStyle: "icon" },
  { id: "minimal", name: "Minimal", description: "Clean minimal cards", gridCols: "grid-cols-3", cardStyle: "minimal" },
  { id: "detailed", name: "Detailed", description: "Cards with extra info", gridCols: "grid-cols-2 sm:grid-cols-3", cardStyle: "detailed" },
  { id: "cozy", name: "Cozy", description: "Spacious comfortable layout", gridCols: "grid-cols-2 sm:grid-cols-3", cardStyle: "cozy" },
];

export interface AppSettings {
  layout: LayoutPreset;
  darkMode: boolean;
}

export function getSettings(): AppSettings {
  const stored = localStorage.getItem(SETTINGS_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fall through
    }
  }
  return { layout: "default-grid", darkMode: true };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function getLayoutConfig(): LayoutConfig {
  const settings = getSettings();
  return LAYOUT_PRESETS.find((l) => l.id === settings.layout) || LAYOUT_PRESETS[0];
}
