import { useState, useCallback } from "react";
import {
  Home, Trophy, User, Settings, Crown, LogIn, LogOut, Menu, X, Star, Zap,
  ShoppingBag, Sword, BookOpen, BarChart3, Gift, Users, Wifi,
} from "lucide-react";
import { getUser, logout, type UserData } from "@/stores/userStore";
import { getOwnedItems, SHOP_ITEMS } from "@/stores/shopStore";

export type Page = "home" | "rankings" | "profile" | "settings" | "shop" | "battlepass" | "stories" | "analytics" | "party" | "multiplayer";

interface AppSidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  user: UserData;
  onShowLogin: () => void;
  onUserChange: () => void;
  onPremiumClick?: () => void;
}

const NAV_ITEMS: { id: Page; label: string; icon: React.ReactNode }[] = [
  { id: "home", label: "Home", icon: <Home className="w-5 h-5" /> },
  { id: "rankings", label: "Rankings", icon: <Trophy className="w-5 h-5" /> },
  { id: "profile", label: "Profile", icon: <User className="w-5 h-5" /> },
  { id: "analytics", label: "Analytics", icon: <BarChart3 className="w-5 h-5" /> },
  { id: "shop", label: "Shop", icon: <ShoppingBag className="w-5 h-5" /> },
  { id: "battlepass", label: "Battle Pass", icon: <Sword className="w-5 h-5" /> },
  { id: "stories", label: "Stories", icon: <BookOpen className="w-5 h-5" /> },
  { id: "multiplayer", label: "Online Multiplayer", icon: <Wifi className="w-5 h-5" /> },
  { id: "party", label: "Party Room", icon: <Users className="w-5 h-5" /> },
  { id: "settings", label: "Settings", icon: <Settings className="w-5 h-5" /> },
];

export default function AppSidebar({ currentPage, onNavigate, user, onShowLogin, onUserChange, onPremiumClick }: AppSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const owned = getOwnedItems();

  const handleNavigate = useCallback(
    (page: Page) => {
      onNavigate(page);
      setIsOpen(false);
    },
    [onNavigate]
  );

  const handleLogout = useCallback(() => {
    logout();
    onUserChange();
    setIsOpen(false);
  }, [onUserChange]);

  const avatarEmoji = owned.equippedAvatar
    ? SHOP_ITEMS.find((i) => i.id === owned.equippedAvatar)?.emoji || null
    : null;

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed top-2.5 left-3 z-30 w-9 h-9 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-white/60 hover:bg-white/10 hover:text-white transition-colors backdrop-blur-md"
        aria-label="Open menu"
      >
        <Menu className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
      )}

      <div
        className={`fixed top-0 left-0 z-50 h-full w-72 bg-[#0e0628]/95 backdrop-blur-xl border-r border-white/10 transform transition-transform duration-300 ease-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <span className="text-base font-bold text-white">X-Play</span>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3 border-b border-white/5">
            <div className="flex items-center gap-3 p-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center relative">
                {avatarEmoji ? (
                  <span className="text-xl">{avatarEmoji}</span>
                ) : (
                  <User className="w-5 h-5 text-white" />
                )}
                {user.isPremium && (
                  <div className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-yellow-500 flex items-center justify-center border border-[#0e0628]">
                    <Star className="w-2.5 h-2.5 text-white" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white truncate">{user.username}</div>
                <div className="text-xs text-white/30 flex items-center gap-1.5">
                  {user.isGuest ? (
                    <span className="text-white/40">Playing as guest</span>
                  ) : (
                    <>
                      <span className="text-cyan-400">Level {user.level}</span>
                      <span className="text-white/20">|</span>
                      <span className="text-yellow-400">🪙 {user.coins}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
            {user.isGuest && (
              <div className="px-2 py-1.5 mt-1 rounded-lg bg-cyan-500/5 border border-cyan-500/10 text-xs text-cyan-400/70 text-center">
                Sign up to save your progress across devices
              </div>
            )}
          </div>

          <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  currentPage === item.id
                    ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                    : "text-white/50 hover:bg-white/5 hover:text-white/80 border border-transparent"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}

            <div className="pt-2">
              {user.isPremium ? (
                <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium bg-yellow-500/5 border border-yellow-500/20 text-yellow-400 animate-premium-glow">
                  <Crown className="w-5 h-5" />
                  Premium
                  <span className="ml-auto px-1.5 py-0.5 rounded text-[10px] bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                    Active
                  </span>
                </div>
              ) : (
                <button
                  onClick={() => { if (onPremiumClick) { onPremiumClick(); setIsOpen(false); } }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors bg-gradient-to-r from-yellow-500/10 to-amber-500/10 text-yellow-400 hover:from-yellow-500/15 hover:to-amber-500/15 border border-yellow-500/20"
                >
                  <Crown className="w-5 h-5" />
                  Go Premium
                  <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] bg-yellow-500/20 text-yellow-300 font-bold border border-yellow-500/30 animate-nudge">
                    Upgrade
                  </span>
                </button>
              )}
            </div>
          </nav>

          <div className="p-3 border-t border-white/5">
            {user.isGuest ? (
              <button
                onClick={() => { onShowLogin(); setIsOpen(false); }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-purple-600 text-white text-sm font-medium hover:from-cyan-500 hover:to-purple-500 transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Sign In / Sign Up
              </button>
            ) : (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 text-white/50 text-sm font-medium hover:bg-white/10 hover:text-white/70 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Log Out
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
