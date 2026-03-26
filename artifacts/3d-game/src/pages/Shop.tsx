import { useState, useMemo } from "react";
import { ShoppingBag, Check, Star } from "lucide-react";
import { SHOP_ITEMS, getOwnedItems, purchaseItem, equipItem, isOwned, RARITY_COLORS, type ShopItem } from "@/stores/shopStore";
import { getUser, addCoins } from "@/stores/userStore";
import { SFX } from "@/lib/sounds";

interface ShopProps {
  onUserChange: () => void;
}

type ShopTab = "avatar" | "badge" | "emote";

export default function Shop({ onUserChange }: ShopProps) {
  const [tab, setTab] = useState<ShopTab>("avatar");
  const [owned, setOwned] = useState(getOwnedItems);
  const [user, setUser] = useState(getUser);
  const [purchaseMsg, setPurchaseMsg] = useState<string | null>(null);

  const filteredItems = useMemo(() => SHOP_ITEMS.filter((i) => i.category === tab), [tab]);

  const handlePurchase = (item: ShopItem) => {
    if (isOwned(item.id)) return;
    if (user.coins < item.price) {
      setPurchaseMsg("Not enough coins!");
      SFX.lose();
      setTimeout(() => setPurchaseMsg(null), 2000);
      return;
    }
    addCoins(-item.price);
    purchaseItem(item.id);
    SFX.win();
    setOwned(getOwnedItems());
    setUser(getUser());
    onUserChange();
    setPurchaseMsg(`Purchased ${item.name}!`);
    setTimeout(() => setPurchaseMsg(null), 2000);
  };

  const handleEquip = (item: ShopItem) => {
    if (item.category === "avatar" || item.category === "badge") {
      equipItem(item.id, item.category);
      setOwned(getOwnedItems());
      SFX.tap();
    }
  };

  const tabs: { id: ShopTab; label: string }[] = [
    { id: "avatar", label: "Avatars" },
    { id: "badge", label: "Badges" },
    { id: "emote", label: "Emotes" },
  ];

  return (
    <div className="min-h-screen bg-[#0a0520] p-4">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-white">Cosmetics Shop</h1>
            <p className="text-white/40 text-xs">Personalize your profile</p>
          </div>
          <div className="px-3 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20">
            <span className="text-sm text-yellow-400 font-medium">🪙 {user.coins}</span>
          </div>
        </div>

        {purchaseMsg && (
          <div className="mb-3 p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-sm text-cyan-400 text-center">
            {purchaseMsg}
          </div>
        )}

        <div className="flex gap-1.5 mb-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => { setTab(t.id); SFX.tap(); }}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                tab === t.id
                  ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
                  : "bg-white/[0.03] text-white/50 border border-transparent hover:bg-white/[0.06]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {filteredItems.map((item) => {
            const itemOwned = owned.purchased.includes(item.id);
            const isEquipped =
              (item.category === "avatar" && owned.equippedAvatar === item.id) ||
              (item.category === "badge" && owned.equippedBadge === item.id);

            return (
              <div
                key={item.id}
                className={`game-card-3d p-3 rounded-xl border transition-all ${
                  isEquipped
                    ? "bg-cyan-500/10 border-cyan-500/30"
                    : itemOwned
                      ? "bg-green-500/5 border-green-500/20"
                      : "bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06]"
                }`}
              >
                <div className="text-center mb-2">
                  <span className="text-3xl">{item.emoji}</span>
                </div>
                <div className="text-sm font-medium text-white/80 text-center mb-1">{item.name}</div>
                <div className="flex justify-center mb-2">
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-medium uppercase border ${RARITY_COLORS[item.rarity]}`}>
                    {item.rarity}
                  </span>
                </div>

                {!itemOwned && (
                  <button
                    onClick={() => handlePurchase(item)}
                    className={`w-full py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      user.coins >= item.price
                        ? "bg-gradient-to-r from-cyan-600 to-purple-600 text-white hover:brightness-110"
                        : "bg-white/5 text-white/30 cursor-not-allowed"
                    }`}
                  >
                    🪙 {item.price}
                  </button>
                )}

                {itemOwned && !isEquipped && (item.category === "avatar" || item.category === "badge") && (
                  <button
                    onClick={() => handleEquip(item)}
                    className="w-full py-1.5 rounded-lg text-xs font-medium bg-white/10 text-white/70 hover:bg-white/15 transition-colors"
                  >
                    Equip
                  </button>
                )}

                {isEquipped && (
                  <div className="flex items-center justify-center gap-1 py-1.5 text-xs text-cyan-400 font-medium">
                    <Check className="w-3 h-3" /> Equipped
                  </div>
                )}

                {itemOwned && !isEquipped && item.category === "emote" && (
                  <div className="flex items-center justify-center gap-1 py-1.5 text-xs text-green-400 font-medium">
                    <Check className="w-3 h-3" /> Owned
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
