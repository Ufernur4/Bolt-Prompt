import { useState, useCallback } from "react";
import { Settings as SettingsIcon, Gift, Layout, Star, Crown, Check, AlertCircle, Palette, Eye, Type } from "lucide-react";
import { getSettings, saveSettings, applyAccessibilitySettings, LAYOUT_PRESETS, type LayoutPreset, type ThemeVariant, type ColorblindMode, type FontSize } from "@/stores/settingsStore";
import { redeemCode, getUser, setPremium } from "@/stores/userStore";

interface SettingsProps {
  onLayoutChange: () => void;
  onUserChange: () => void;
}

const THEME_VARIANTS: { id: ThemeVariant; name: string; description: string; colors: string }[] = [
  { id: "cyberpunk", name: "Cyberpunk Neon", description: "Animated grid, glowing effects, particles", colors: "from-cyan-500 to-blue-600" },
  { id: "minimalist", name: "Minimalist Clean", description: "Subtle gradients, smooth transitions", colors: "from-slate-500 to-zinc-600" },
  { id: "gaming", name: "Dark Gaming", description: "RGB lights, game icons, aggressive design", colors: "from-red-500 via-green-500 to-blue-500" },
];

export default function Settings({ onLayoutChange, onUserChange }: SettingsProps) {
  const [settings, setSettingsState] = useState(getSettings);
  const [bonusCode, setBonusCode] = useState("");
  const [codeResult, setCodeResult] = useState<{ success: boolean; message: string } | null>(null);
  const [user, setUser] = useState(getUser);

  const updateLayout = useCallback(
    (layout: LayoutPreset) => {
      const newSettings = { ...settings, layout };
      saveSettings(newSettings);
      setSettingsState(newSettings);
      onLayoutChange();
    },
    [settings, onLayoutChange]
  );

  const updateTheme = useCallback(
    (theme: ThemeVariant) => {
      const newSettings = { ...settings, theme };
      saveSettings(newSettings);
      setSettingsState(newSettings);
      onLayoutChange();
    },
    [settings, onLayoutChange]
  );

  const updateColorblindMode = useCallback(
    (colorblindMode: ColorblindMode) => {
      const newSettings = { ...settings, colorblindMode };
      saveSettings(newSettings);
      setSettingsState(newSettings);
      applyAccessibilitySettings(newSettings);
      onLayoutChange();
    },
    [settings, onLayoutChange]
  );

  const updateFontSize = useCallback(
    (fontSize: FontSize) => {
      const newSettings = { ...settings, fontSize };
      saveSettings(newSettings);
      setSettingsState(newSettings);
      applyAccessibilitySettings(newSettings);
    },
    [settings]
  );

  const handleRedeemCode = useCallback(() => {
    if (!bonusCode.trim()) return;
    const result = redeemCode(bonusCode);
    setCodeResult(result);
    if (result.success) {
      setBonusCode("");
      setUser(getUser());
      onUserChange();
    }
    setTimeout(() => setCodeResult(null), 3000);
  }, [bonusCode, onUserChange]);

  const togglePremium = useCallback(() => {
    const updated = setPremium(!user.isPremium);
    setUser(updated);
    onUserChange();
  }, [user.isPremium, onUserChange]);

  return (
    <div className="min-h-screen bg-[#0a0520] p-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-500 to-zinc-600 flex items-center justify-center">
            <SettingsIcon className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Settings</h1>
            <p className="text-white/40 text-xs">Customize your experience</p>
          </div>
        </div>

        <section className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Crown className="w-4 h-4 text-yellow-400" />
            <h2 className="text-sm font-semibold text-white/80">Premium</h2>
          </div>
          <div className="p-4 rounded-xl bg-gradient-to-br from-yellow-500/5 to-amber-500/5 border border-yellow-500/20">
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-sm font-medium text-white">Ad-Free Experience</div>
                <div className="text-xs text-white/40">Remove all ads, get premium badge</div>
              </div>
              {user.isPremium && (
                <span className="px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs border border-yellow-500/30 flex items-center gap-1">
                  <Star className="w-3 h-3" /> Active
                </span>
              )}
            </div>
            <button
              onClick={togglePremium}
              className={`w-full py-2.5 rounded-lg text-sm font-medium transition-colors ${
                user.isPremium
                  ? "bg-white/10 text-white/60 hover:bg-white/15"
                  : "bg-gradient-to-r from-yellow-500 to-amber-500 text-white hover:from-yellow-400 hover:to-amber-400"
              }`}
            >
              {user.isPremium ? "Cancel Premium" : "Upgrade — $4.99/month"}
            </button>
            <p className="text-xs text-white/20 mt-2 text-center">
              {user.isPremium ? "Premium features are active" : "Placeholder — no real payment"}
            </p>
          </div>
        </section>

        <section className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Gift className="w-4 h-4 text-purple-400" />
            <h2 className="text-sm font-semibold text-white/80">Bonus Code</h2>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={bonusCode}
              onChange={(e) => setBonusCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleRedeemCode()}
              placeholder="Enter bonus code..."
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-purple-500/50"
            />
            <button
              onClick={handleRedeemCode}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm text-white font-medium transition-colors"
            >
              Redeem
            </button>
          </div>
          {codeResult && (
            <div className={`flex items-center gap-2 mt-2 text-xs ${codeResult.success ? "text-green-400" : "text-red-400"}`}>
              {codeResult.success ? <Check className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
              {codeResult.message}
            </div>
          )}
          <div className="mt-2 flex items-center gap-2 text-xs text-white/30">
            <span>🪙 {user.coins} coins</span>
            <span>⚡ {user.xp} XP</span>
          </div>
        </section>

        <section className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Palette className="w-4 h-4 text-pink-400" />
            <h2 className="text-sm font-semibold text-white/80">Dashboard Theme</h2>
          </div>
          <div className="space-y-2">
            {THEME_VARIANTS.map((theme) => (
              <button
                key={theme.id}
                onClick={() => updateTheme(theme.id)}
                className={`w-full p-3 rounded-xl text-left transition-all flex items-center gap-3 ${
                  settings.theme === theme.id
                    ? "bg-cyan-500/10 border-2 border-cyan-500/40"
                    : "bg-white/[0.03] border-2 border-transparent hover:bg-white/[0.06]"
                }`}
              >
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${theme.colors} flex-shrink-0`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white/80">{theme.name}</span>
                    {settings.theme === theme.id && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                  </div>
                  <span className="text-xs text-white/30">{theme.description}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Eye className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-white/80">Colorblind Mode</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([
              { id: "none" as ColorblindMode, name: "None", description: "Default colors" },
              { id: "protanopia" as ColorblindMode, name: "Protanopia", description: "Red-green (red weak)" },
              { id: "deuteranopia" as ColorblindMode, name: "Deuteranopia", description: "Red-green (green weak)" },
              { id: "tritanopia" as ColorblindMode, name: "Tritanopia", description: "Blue-yellow" },
            ]).map((mode) => (
              <button
                key={mode.id}
                onClick={() => updateColorblindMode(mode.id)}
                className={`p-3 rounded-xl text-left transition-all ${
                  settings.colorblindMode === mode.id
                    ? "bg-emerald-500/10 border-2 border-emerald-500/40"
                    : "bg-white/[0.03] border-2 border-transparent hover:bg-white/[0.06]"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-white/80">{mode.name}</span>
                  {settings.colorblindMode === mode.id && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <span className="text-xs text-white/30">{mode.description}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <Type className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-white/80">Font Size</h2>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: "small" as FontSize, name: "Small", preview: "Aa" },
              { id: "medium" as FontSize, name: "Medium", preview: "Aa" },
              { id: "large" as FontSize, name: "Large", preview: "Aa" },
            ]).map((size) => (
              <button
                key={size.id}
                onClick={() => updateFontSize(size.id)}
                className={`p-3 rounded-xl text-center transition-all ${
                  settings.fontSize === size.id
                    ? "bg-amber-500/10 border-2 border-amber-500/40"
                    : "bg-white/[0.03] border-2 border-transparent hover:bg-white/[0.06]"
                }`}
              >
                <div className={`font-bold text-white/70 mb-1 ${size.id === "small" ? "text-sm" : size.id === "large" ? "text-2xl" : "text-lg"}`}>
                  {size.preview}
                </div>
                <div className="flex items-center justify-center gap-1">
                  <span className="text-xs text-white/60">{size.name}</span>
                  {settings.fontSize === size.id && <Check className="w-3 h-3 text-amber-400" />}
                </div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2 mb-3">
            <Layout className="w-4 h-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white/80">Dashboard Layout</h2>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {LAYOUT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => updateLayout(preset.id)}
                className={`p-3 rounded-xl text-left transition-all ${
                  settings.layout === preset.id
                    ? "bg-cyan-500/10 border-2 border-cyan-500/40"
                    : "bg-white/[0.03] border-2 border-transparent hover:bg-white/[0.06]"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-white/80">{preset.name}</span>
                  {settings.layout === preset.id && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                </div>
                <span className="text-xs text-white/30">{preset.description}</span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
