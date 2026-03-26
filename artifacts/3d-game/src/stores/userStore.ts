const STORAGE_KEY = "xplay_user";
const REMEMBER_KEY = "xplay_remember";
const ACCOUNTS_KEY = "xplay_accounts";
const SESSION_KEY = "xplay_session_active";

export interface UserData {
  id: string;
  username: string;
  isGuest: boolean;
  isPremium: boolean;
  coins: number;
  xp: number;
  level: number;
  createdAt: string;
  redeemedCodes: string[];
  bio?: string;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 10);
}

function createGuestUser(): UserData {
  return {
    id: generateId(),
    username: `Guest_${Math.floor(Math.random() * 9999)}`,
    isGuest: true,
    isPremium: false,
    coins: 100,
    xp: 0,
    level: 1,
    createdAt: new Date().toISOString(),
    redeemedCodes: [],
  };
}

function syncToAccounts(user: UserData): void {
  if (user.isGuest) return;
  const accountsRaw = localStorage.getItem(ACCOUNTS_KEY);
  if (!accountsRaw) return;
  try {
    const accounts: Record<string, { password: string; user: UserData }> = JSON.parse(accountsRaw);
    const key = user.username.toLowerCase();
    if (accounts[key]) {
      accounts[key].user = user;
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    }
  } catch {
    // ignore
  }
}

export function initSession(): UserData {
  const remembered = localStorage.getItem(REMEMBER_KEY) === "true";
  const sessionActive = sessionStorage.getItem(SESSION_KEY) === "true";

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      const user: UserData = JSON.parse(stored);
      if (!user.isGuest && !remembered && !sessionActive) {
        const guest = createGuestUser();
        saveUser(guest);
        return guest;
      }
      if (!user.isGuest) {
        sessionStorage.setItem(SESSION_KEY, "true");
      }
      return user;
    } catch {
      // fall through
    }
  }
  const guest = createGuestUser();
  saveUser(guest);
  return guest;
}

export function getUser(): UserData {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      // fall through
    }
  }
  const guest = createGuestUser();
  saveUser(guest);
  return guest;
}

export function saveUser(user: UserData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  syncToAccounts(user);
}

export function isRemembered(): boolean {
  return localStorage.getItem(REMEMBER_KEY) === "true";
}

export function setRememberMe(value: boolean): void {
  localStorage.setItem(REMEMBER_KEY, value ? "true" : "false");
}

export function login(username: string, password: string, remember: boolean): UserData | null {
  const accountsRaw = localStorage.getItem(ACCOUNTS_KEY);
  const accounts: Record<string, { password: string; user: UserData }> = accountsRaw ? JSON.parse(accountsRaw) : {};

  const account = accounts[username.toLowerCase()];
  if (account && account.password === password) {
    setRememberMe(remember);
    sessionStorage.setItem(SESSION_KEY, "true");
    saveUser(account.user);
    return account.user;
  }
  return null;
}

export function signup(username: string, password: string, remember: boolean): UserData | null {
  const accountsRaw = localStorage.getItem(ACCOUNTS_KEY);
  const accounts: Record<string, { password: string; user: UserData }> = accountsRaw ? JSON.parse(accountsRaw) : {};

  if (accounts[username.toLowerCase()]) {
    return null;
  }

  const user: UserData = {
    id: generateId(),
    username,
    isGuest: false,
    isPremium: false,
    coins: 200,
    xp: 0,
    level: 1,
    createdAt: new Date().toISOString(),
    redeemedCodes: [],
  };

  accounts[username.toLowerCase()] = { password, user };
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  setRememberMe(remember);
  sessionStorage.setItem(SESSION_KEY, "true");
  saveUser(user);
  return user;
}

export function logout(): UserData {
  localStorage.removeItem(REMEMBER_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  const guest = createGuestUser();
  saveUser(guest);
  return guest;
}

export function addCoins(amount: number): UserData {
  const user = getUser();
  user.coins += amount;
  saveUser(user);
  return user;
}

export function addXP(amount: number): UserData {
  const user = getUser();
  user.xp += amount;
  user.level = Math.floor(user.xp / 500) + 1;
  saveUser(user);
  return user;
}

export function setPremium(value: boolean): UserData {
  const user = getUser();
  user.isPremium = value;
  saveUser(user);
  return user;
}

const BONUS_CODES: Record<string, { coins: number; xp: number }> = {
  WELCOME2024: { coins: 500, xp: 200 },
  XPLAY100: { coins: 100, xp: 50 },
  GAMER: { coins: 300, xp: 150 },
  BONUS50: { coins: 50, xp: 25 },
  LEGENDARY: { coins: 1000, xp: 500 },
  FREECOINS: { coins: 250, xp: 100 },
  STARTER: { coins: 150, xp: 75 },
  PRO2024: { coins: 400, xp: 200 },
  LUCKY7: { coins: 777, xp: 77 },
  SUPERSTAR: { coins: 600, xp: 300 },
};

export function redeemCode(code: string): { success: boolean; coins?: number; xp?: number; message: string } {
  const user = getUser();
  const upperCode = code.toUpperCase().trim();

  if (user.redeemedCodes.includes(upperCode)) {
    return { success: false, message: "Code already redeemed!" };
  }

  const reward = BONUS_CODES[upperCode];
  if (!reward) {
    return { success: false, message: "Invalid bonus code." };
  }

  user.coins += reward.coins;
  user.xp += reward.xp;
  user.level = Math.floor(user.xp / 500) + 1;
  user.redeemedCodes.push(upperCode);
  saveUser(user);

  return { success: true, coins: reward.coins, xp: reward.xp, message: `+${reward.coins} coins, +${reward.xp} XP!` };
}
