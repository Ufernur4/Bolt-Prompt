const SHOP_KEY = "xplay_shop";

export interface ShopItem {
  id: string;
  name: string;
  category: "avatar" | "theme" | "emote" | "badge";
  price: number;
  rarity: "common" | "rare" | "epic" | "legendary";
  emoji: string;
}

export const SHOP_ITEMS: ShopItem[] = [
  { id: "av-ninja", name: "Ninja", category: "avatar", price: 200, rarity: "common", emoji: "🥷" },
  { id: "av-astronaut", name: "Astronaut", category: "avatar", price: 300, rarity: "rare", emoji: "🧑‍🚀" },
  { id: "av-wizard", name: "Wizard", category: "avatar", price: 500, rarity: "epic", emoji: "🧙" },
  { id: "av-robot", name: "Robot", category: "avatar", price: 250, rarity: "common", emoji: "🤖" },
  { id: "av-dragon", name: "Dragon", category: "avatar", price: 800, rarity: "legendary", emoji: "🐉" },
  { id: "av-alien", name: "Alien", category: "avatar", price: 350, rarity: "rare", emoji: "👽" },
  { id: "av-pirate", name: "Pirate", category: "avatar", price: 300, rarity: "rare", emoji: "🏴‍☠️" },
  { id: "av-knight", name: "Knight", category: "avatar", price: 400, rarity: "rare", emoji: "🛡️" },
  { id: "av-crown", name: "Crown King", category: "avatar", price: 1000, rarity: "legendary", emoji: "👑" },
  { id: "av-fire", name: "Fire Spirit", category: "avatar", price: 600, rarity: "epic", emoji: "🔥" },
  { id: "av-ice", name: "Ice Mage", category: "avatar", price: 600, rarity: "epic", emoji: "❄️" },
  { id: "av-ghost", name: "Ghost", category: "avatar", price: 200, rarity: "common", emoji: "👻" },
  { id: "av-cat", name: "Cat", category: "avatar", price: 150, rarity: "common", emoji: "🐱" },
  { id: "av-fox", name: "Fox", category: "avatar", price: 250, rarity: "common", emoji: "🦊" },
  { id: "av-unicorn", name: "Unicorn", category: "avatar", price: 700, rarity: "epic", emoji: "🦄" },
  { id: "badge-pro", name: "Pro Player", category: "badge", price: 500, rarity: "epic", emoji: "⚡" },
  { id: "badge-og", name: "OG Gamer", category: "badge", price: 300, rarity: "rare", emoji: "🎮" },
  { id: "badge-champion", name: "Champion", category: "badge", price: 1000, rarity: "legendary", emoji: "🏆" },
  { id: "badge-streak", name: "Streak Master", category: "badge", price: 400, rarity: "rare", emoji: "🔥" },
  { id: "badge-social", name: "Social Star", category: "badge", price: 250, rarity: "common", emoji: "⭐" },
  { id: "emote-gg", name: "GG", category: "emote", price: 100, rarity: "common", emoji: "🤝" },
  { id: "emote-clap", name: "Clap", category: "emote", price: 100, rarity: "common", emoji: "👏" },
  { id: "emote-laugh", name: "Laugh", category: "emote", price: 150, rarity: "common", emoji: "😂" },
  { id: "emote-think", name: "Think", category: "emote", price: 150, rarity: "common", emoji: "🤔" },
  { id: "emote-fire", name: "Fire", category: "emote", price: 200, rarity: "rare", emoji: "🔥" },
];

export interface OwnedItems {
  purchased: string[];
  equippedAvatar: string | null;
  equippedBadge: string | null;
}

export function getOwnedItems(): OwnedItems {
  const stored = localStorage.getItem(SHOP_KEY);
  if (stored) {
    try { return JSON.parse(stored); } catch { /* fall through */ }
  }
  return { purchased: [], equippedAvatar: null, equippedBadge: null };
}

export function saveOwnedItems(items: OwnedItems): void {
  localStorage.setItem(SHOP_KEY, JSON.stringify(items));
}

export function purchaseItem(itemId: string): boolean {
  const items = getOwnedItems();
  if (items.purchased.includes(itemId)) return false;
  items.purchased.push(itemId);
  saveOwnedItems(items);
  return true;
}

export function equipItem(itemId: string, category: "avatar" | "badge"): void {
  const items = getOwnedItems();
  if (category === "avatar") items.equippedAvatar = itemId;
  else items.equippedBadge = itemId;
  saveOwnedItems(items);
}

export function isOwned(itemId: string): boolean {
  return getOwnedItems().purchased.includes(itemId);
}

export const RARITY_COLORS: Record<string, string> = {
  common: "text-slate-400 border-slate-400/30 bg-slate-400/5",
  rare: "text-blue-400 border-blue-400/30 bg-blue-400/5",
  epic: "text-purple-400 border-purple-400/30 bg-purple-400/5",
  legendary: "text-yellow-400 border-yellow-400/30 bg-yellow-400/5",
};
