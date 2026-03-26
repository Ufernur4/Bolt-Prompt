import { useState, useMemo, useCallback } from "react";
import { User, Trophy, Target, Flame, Gamepad2, Star, Lock, TrendingUp, Edit3, Save, X } from "lucide-react";
import { getUser, saveUser } from "@/stores/userStore";
import { getUserStats } from "@/stores/gameStore";
import { getOwnedItems, SHOP_ITEMS, equipItem } from "@/stores/shopStore";

export default function Profile() {
  const [user, setUser] = useState(() => getUser());
  const stats = useMemo(() => getUserStats(user.id), [user.id]);
  const [owned, setOwned] = useState(getOwnedItems);
  const [editing, setEditing] = useState(false);
  const [editBio, setEditBio] = useState(user.bio || "");
  const [editName, setEditName] = useState(user.username);

  const unlockedCount = stats.achievements.filter((a) => a.unlocked).length;

  const avatarEmoji = owned.equippedAvatar
    ? SHOP_ITEMS.find((i) => i.id === owned.equippedAvatar)?.emoji || null
    : null;

  const badgeEmoji = owned.equippedBadge
    ? SHOP_ITEMS.find((i) => i.id === owned.equippedBadge)?.emoji || null
    : null;

  const ownedAvatars = SHOP_ITEMS.filter((i) => i.category === "avatar" && owned.purchased.includes(i.id));

  const handleSave = useCallback(() => {
    const updated = { ...user, username: editName.trim() || user.username, bio: editBio.trim() };
    saveUser(updated);
    setUser(updated);
    setEditing(false);
  }, [user, editName, editBio]);

  const handleEquipAvatar = useCallback((itemId: string) => {
    equipItem(itemId, "avatar");
    setOwned(getOwnedItems());
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0520] p-4">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-6 relative">
          {!editing && (
            <button
              onClick={() => setEditing(true)}
              className="absolute top-0 right-0 p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
            >
              <Edit3 className="w-4 h-4 text-white/40" />
            </button>
          )}
          {editing && (
            <div className="absolute top-0 right-0 flex gap-1">
              <button onClick={handleSave} className="p-2 rounded-lg bg-green-500/10 hover:bg-green-500/20 transition-colors">
                <Save className="w-4 h-4 text-green-400" />
              </button>
              <button onClick={() => setEditing(false)} className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                <X className="w-4 h-4 text-white/40" />
              </button>
            </div>
          )}

          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center mx-auto mb-3 relative">
            {avatarEmoji ? (
              <span className="text-3xl">{avatarEmoji}</span>
            ) : (
              <User className="w-8 h-8 text-white" />
            )}
            {user.isPremium && (
              <div className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center border-2 border-[#0a0520]">
                <Star className="w-3.5 h-3.5 text-white" />
              </div>
            )}
          </div>

          {editing ? (
            <input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="text-xl font-bold text-white bg-white/5 border border-white/10 rounded-lg px-3 py-1 text-center w-48 focus:outline-none focus:border-cyan-500/50"
            />
          ) : (
            <h1 className="text-xl font-bold text-white">{user.username}</h1>
          )}

          <div className="flex items-center justify-center gap-2 mt-1">
            {user.isGuest && (
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-white/50 text-xs">Guest</span>
            )}
            {user.isPremium && (
              <span className="px-2 py-0.5 rounded-full bg-gradient-to-r from-yellow-500/20 to-amber-500/20 text-yellow-400 text-xs border border-yellow-500/30">
                Premium
              </span>
            )}
            <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 text-xs">
              Level {user.level}
            </span>
            {badgeEmoji && (
              <span className="text-sm">{badgeEmoji}</span>
            )}
          </div>

          {editing ? (
            <textarea
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              placeholder="Write a short bio..."
              className="mt-3 w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50 resize-none h-16"
            />
          ) : (
            user.bio && (
              <p className="mt-2 text-sm text-white/40 italic">"{user.bio}"</p>
            )
          )}

          <div className="flex items-center justify-center gap-4 mt-3 text-xs text-white/40">
            <span>🪙 {user.coins} coins</span>
            <span>⚡ {user.xp} XP</span>
          </div>
        </div>

        {editing && ownedAvatars.length > 0 && (
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white/80 mb-2">Select Avatar</h2>
            <div className="flex gap-2 flex-wrap">
              {ownedAvatars.map((av) => (
                <button
                  key={av.id}
                  onClick={() => handleEquipAvatar(av.id)}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border transition-all ${
                    owned.equippedAvatar === av.id
                      ? "bg-cyan-500/20 border-cyan-500/40"
                      : "bg-white/5 border-white/10 hover:bg-white/10"
                  }`}
                >
                  {av.emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 mb-4">
          <StatCard icon={<Gamepad2 className="w-4 h-4" />} label="Games Played" value={stats.totalGames} color="cyan" />
          <StatCard icon={<Trophy className="w-4 h-4" />} label="Wins" value={stats.wins} color="yellow" />
          <StatCard icon={<Target className="w-4 h-4" />} label="Win Rate" value={`${stats.winRate}%`} color="green" />
          <StatCard icon={<Flame className="w-4 h-4" />} label="Best Streak" value={stats.bestStreak} color="orange" />
        </div>

        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] mb-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-white/60">Favorite Game</span>
            <span className="text-sm font-medium text-white">{stats.favoriteGame}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-white/60">Total Score</span>
            <span className="text-sm font-medium text-white">{stats.totalScore.toLocaleString()}</span>
          </div>
        </div>

        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-white/80">Achievements</h2>
            <span className="text-xs text-white/40">{unlockedCount}/{stats.achievements.length}</span>
          </div>
          <div className="space-y-1.5">
            {stats.achievements.map((a) => (
              <div
                key={a.id}
                className={`flex items-center gap-3 p-2.5 rounded-xl ${
                  a.unlocked ? "bg-white/[0.04] border border-white/[0.08]" : "bg-white/[0.01] border border-white/[0.03] opacity-50"
                }`}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${a.unlocked ? "bg-yellow-500/20" : "bg-white/5"}`}>
                  {a.unlocked ? <Star className="w-4 h-4 text-yellow-400" /> : <Lock className="w-4 h-4 text-white/20" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-white/80">{a.name}</div>
                  <div className="text-xs text-white/30">{a.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {stats.recentGames.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-white/80 mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" /> Recent Games
            </h2>
            <div className="space-y-1">
              {stats.recentGames.map((g) => (
                <div key={g.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.04]">
                  <div>
                    <div className="text-sm text-white/70">{g.gameName}</div>
                    <div className="text-xs text-white/30">{new Date(g.date).toLocaleDateString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-white/80">{g.score} pts</div>
                    <div className={`text-xs ${g.won ? "text-green-400" : "text-red-400"}`}>{g.won ? "Won" : "Lost"}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string | number; color: string }) {
  const colors: Record<string, string> = {
    cyan: "from-cyan-500/10 to-cyan-500/5 border-cyan-500/20 text-cyan-400",
    yellow: "from-yellow-500/10 to-yellow-500/5 border-yellow-500/20 text-yellow-400",
    green: "from-green-500/10 to-green-500/5 border-green-500/20 text-green-400",
    orange: "from-orange-500/10 to-orange-500/5 border-orange-500/20 text-orange-400",
  };
  return (
    <div className={`p-3 rounded-xl bg-gradient-to-br border ${colors[color]}`}>
      <div className="flex items-center gap-1.5 mb-1">{icon}<span className="text-xs text-white/40">{label}</span></div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  );
}
