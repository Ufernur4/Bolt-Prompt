import { useState, useCallback } from "react";
import { LogIn, UserPlus, Eye, EyeOff, Zap } from "lucide-react";
import { login, signup, type UserData } from "@/stores/userStore";

interface LoginProps {
  onLogin: (user: UserData) => void;
  onClose: () => void;
}

export default function Login({ onLogin, onClose }: LoginProps) {
  const [isSignup, setIsSignup] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");

  const handleSubmit = useCallback(() => {
    if (!username.trim() || !password.trim()) {
      setError("Please fill in all fields.");
      return;
    }
    if (username.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (password.length < 4) {
      setError("Password must be at least 4 characters.");
      return;
    }

    if (isSignup) {
      const user = signup(username.trim(), password, remember);
      if (!user) {
        setError("Username already taken.");
        return;
      }
      onLogin(user);
    } else {
      const user = login(username.trim(), password, remember);
      if (!user) {
        setError("Invalid username or password.");
        return;
      }
      onLogin(user);
    }
  }, [username, password, remember, isSignup, onLogin]);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-sm bg-[#12082a] border border-white/10 rounded-2xl p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white">X-Play</span>
        </div>

        <h2 className="text-lg font-bold text-white text-center mb-1">{isSignup ? "Create Account" : "Welcome Back"}</h2>
        <p className="text-xs text-white/40 text-center mb-5">{isSignup ? "Sign up to save your progress" : "Log in to continue"}</p>

        <div className="space-y-3">
          <div>
            <label className="text-xs text-white/50 mb-1 block">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(""); }}
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
              placeholder="Enter username"
            />
          </div>
          <div>
            <label className="text-xs text-white/50 mb-1 block">Password</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 pr-10 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-cyan-500/50"
                placeholder="Enter password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/50"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <div
              onClick={() => setRemember(!remember)}
              className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${remember ? "bg-cyan-600 border-cyan-500" : "bg-white/5 border-white/20"}`}
            >
              {remember && <div className="w-2 h-2 bg-white rounded-sm" />}
            </div>
            <span className="text-xs text-white/50">Stay logged in</span>
          </label>

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            onClick={handleSubmit}
            className="w-full py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-purple-600 text-white text-sm font-medium hover:from-cyan-500 hover:to-purple-500 transition-colors flex items-center justify-center gap-2"
          >
            {isSignup ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            {isSignup ? "Create Account" : "Log In"}
          </button>
        </div>

        <div className="mt-4 text-center">
          <button onClick={() => { setIsSignup(!isSignup); setError(""); }} className="text-xs text-cyan-400 hover:text-cyan-300">
            {isSignup ? "Already have an account? Log in" : "Need an account? Sign up"}
          </button>
        </div>
      </div>
    </div>
  );
}
