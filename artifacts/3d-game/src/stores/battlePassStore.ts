const BP_KEY = "xplay_battlepass";

export interface BattlePassData {
  level: number;
  xp: number;
  isPremium: boolean;
  claimedFree: number[];
  claimedPremium: number[];
  season: number;
}

export interface BPReward {
  level: number;
  free: { type: "coins" | "xp" | "avatar" | "badge" | "emote"; amount?: number; itemId?: string; label: string; emoji: string };
  premium: { type: "coins" | "xp" | "avatar" | "badge" | "emote"; amount?: number; itemId?: string; label: string; emoji: string };
}

export const SEASON_REWARDS: BPReward[] = [
  { level: 1, free: { type: "coins", amount: 50, label: "50 Coins", emoji: "🪙" }, premium: { type: "coins", amount: 150, label: "150 Coins", emoji: "🪙" } },
  { level: 2, free: { type: "xp", amount: 100, label: "100 XP", emoji: "⚡" }, premium: { type: "avatar", itemId: "bp-warrior", label: "Warrior Avatar", emoji: "⚔️" } },
  { level: 3, free: { type: "coins", amount: 75, label: "75 Coins", emoji: "🪙" }, premium: { type: "emote", itemId: "bp-cool", label: "Cool Emote", emoji: "😎" } },
  { level: 4, free: { type: "xp", amount: 150, label: "150 XP", emoji: "⚡" }, premium: { type: "coins", amount: 300, label: "300 Coins", emoji: "🪙" } },
  { level: 5, free: { type: "coins", amount: 100, label: "100 Coins", emoji: "🪙" }, premium: { type: "badge", itemId: "bp-s1", label: "Season Badge", emoji: "🏅" } },
  { level: 6, free: { type: "xp", amount: 200, label: "200 XP", emoji: "⚡" }, premium: { type: "coins", amount: 500, label: "500 Coins", emoji: "🪙" } },
  { level: 7, free: { type: "coins", amount: 150, label: "150 Coins", emoji: "🪙" }, premium: { type: "avatar", itemId: "bp-mage", label: "Mage Avatar", emoji: "🧙" } },
  { level: 8, free: { type: "xp", amount: 250, label: "250 XP", emoji: "⚡" }, premium: { type: "emote", itemId: "bp-victory", label: "Victory Emote", emoji: "🎉" } },
  { level: 9, free: { type: "coins", amount: 200, label: "200 Coins", emoji: "🪙" }, premium: { type: "coins", amount: 750, label: "750 Coins", emoji: "🪙" } },
  { level: 10, free: { type: "coins", amount: 500, label: "500 Coins", emoji: "🪙" }, premium: { type: "avatar", itemId: "bp-legend", label: "Legend Avatar", emoji: "🐉" } },
];

const XP_PER_LEVEL = 500;

export function getBattlePass(): BattlePassData {
  const stored = localStorage.getItem(BP_KEY);
  if (stored) {
    try { return JSON.parse(stored); } catch { /* fall through */ }
  }
  return { level: 1, xp: 0, isPremium: false, claimedFree: [], claimedPremium: [], season: 1 };
}

export function saveBattlePass(data: BattlePassData): void {
  localStorage.setItem(BP_KEY, JSON.stringify(data));
}

export function addBattlePassXP(amount: number): BattlePassData {
  const data = getBattlePass();
  data.xp += amount;
  while (data.xp >= XP_PER_LEVEL && data.level < 10) {
    data.xp -= XP_PER_LEVEL;
    data.level++;
  }
  if (data.level >= 10) data.xp = Math.min(data.xp, XP_PER_LEVEL);
  saveBattlePass(data);
  return data;
}

export function claimBPReward(level: number, tier: "free" | "premium"): boolean {
  const data = getBattlePass();
  if (level > data.level) return false;
  const list = tier === "free" ? data.claimedFree : data.claimedPremium;
  if (list.includes(level)) return false;
  if (tier === "premium" && !data.isPremium) return false;
  list.push(level);
  saveBattlePass(data);
  return true;
}

export function upgradeToPremium(): BattlePassData {
  const data = getBattlePass();
  data.isPremium = true;
  saveBattlePass(data);
  return data;
}

export function getXPProgress(): { current: number; max: number; percent: number } {
  const data = getBattlePass();
  return { current: data.xp, max: XP_PER_LEVEL, percent: Math.round((data.xp / XP_PER_LEVEL) * 100) };
}
