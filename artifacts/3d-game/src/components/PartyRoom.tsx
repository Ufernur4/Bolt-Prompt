import { useState, useRef, useEffect, useCallback } from "react";
import { Users, Send, Smile, X, MessageCircle, Copy, Check } from "lucide-react";
import { getUser } from "@/stores/userStore";
import { SFX } from "@/lib/sounds";

interface PartyRoomProps {
  onClose: () => void;
  onStartGame: (gameId: string) => void;
}

interface ChatMessage {
  id: string;
  user: string;
  text: string;
  timestamp: number;
  isEmoji?: boolean;
}

const EMOJI_LIST = ["😄", "😂", "🔥", "💪", "🎯", "🏆", "👏", "😎", "🤔", "😡", "💀", "🎮", "⚡", "❤️", "👍", "👎", "🎉", "😱", "🤣", "💯"];

const PARTY_GAMES = [
  { id: "tictactoe", name: "Tic Tac Toe", emoji: "❌" },
  { id: "chess", name: "Chess", emoji: "♟️" },
  { id: "checkers", name: "Checkers", emoji: "🔴" },
  { id: "connect4", name: "Connect 4", emoji: "🟡" },
  { id: "ludo", name: "Ludo", emoji: "🎲" },
  { id: "bowling", name: "Bowling", emoji: "🎳" },
  { id: "darts", name: "Darts", emoji: "🎯" },
  { id: "dice", name: "Würfelspiel", emoji: "🎲" },
];

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function PartyRoom({ onClose, onStartGame }: PartyRoomProps) {
  const user = getUser();
  const [roomCode] = useState(generateRoomCode);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "sys1", user: "System", text: `${user.username} created the room`, timestamp: Date.now(), isEmoji: false },
  ]);
  const [inputText, setInputText] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<"chat" | "games">("chat");
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback((text: string, isEmoji = false) => {
    if (!text.trim()) return;
    SFX.tap();
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}-${Math.random()}`,
        user: user.username,
        text: text.trim(),
        timestamp: Date.now(),
        isEmoji,
      },
    ]);
    setInputText("");
    setShowEmojis(false);
  }, [user.username]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputText);
  };

  const copyRoomCode = () => {
    navigator.clipboard?.writeText(roomCode);
    setCopied(true);
    SFX.achievement();
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-md h-[85vh] max-h-[600px] bg-[#0e0628] border border-white/10 rounded-2xl overflow-hidden flex flex-col animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3 bg-gradient-to-r from-purple-500/10 to-cyan-500/10 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-600 flex items-center justify-center">
              <Users className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Party Room</h2>
              <button
                onClick={copyRoomCode}
                className="flex items-center gap-1 text-[10px] text-cyan-400/70 hover:text-cyan-400 transition-colors"
              >
                Code: {roomCode}
                {copied ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20 text-[10px] text-green-400">
              1 online
            </span>
            <button onClick={onClose} className="text-white/40 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex border-b border-white/5">
          <button
            onClick={() => setTab("chat")}
            className={`flex-1 py-2 text-xs font-medium transition-colors ${tab === "chat" ? "text-cyan-400 border-b-2 border-cyan-400" : "text-white/40"}`}
          >
            <MessageCircle className="w-3.5 h-3.5 inline mr-1" />Chat
          </button>
          <button
            onClick={() => setTab("games")}
            className={`flex-1 py-2 text-xs font-medium transition-colors ${tab === "games" ? "text-cyan-400 border-b-2 border-cyan-400" : "text-white/40"}`}
          >
            🎮 Play Together
          </button>
        </div>

        {tab === "chat" ? (
          <>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {messages.map((msg) => (
                <div key={msg.id} className={`${msg.user === "System" ? "text-center" : ""}`}>
                  {msg.user === "System" ? (
                    <span className="text-[10px] text-white/20 italic">{msg.text}</span>
                  ) : (
                    <div className={`flex flex-col ${msg.user === user.username ? "items-end" : "items-start"}`}>
                      <span className="text-[9px] text-white/30 mb-0.5">{msg.user}</span>
                      <div className={`px-3 py-1.5 rounded-2xl max-w-[80%] ${
                        msg.user === user.username
                          ? "bg-cyan-500/20 border border-cyan-500/20 text-white/80"
                          : "bg-white/5 border border-white/5 text-white/70"
                      } ${msg.isEmoji ? "text-2xl bg-transparent border-0 px-1" : "text-sm"}`}>
                        {msg.text}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {showEmojis && (
              <div className="px-3 py-2 border-t border-white/5 bg-white/[0.02]">
                <div className="flex flex-wrap gap-1">
                  {EMOJI_LIST.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => sendMessage(emoji, true)}
                      className="w-8 h-8 rounded-lg hover:bg-white/10 transition-colors text-lg flex items-center justify-center"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-2 border-t border-white/5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEmojis(!showEmojis)}
                className={`p-2 rounded-lg transition-colors ${showEmojis ? "bg-cyan-500/20 text-cyan-400" : "bg-white/5 text-white/40 hover:text-white/60"}`}
              >
                <Smile className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-white placeholder-white/20 focus:outline-none focus:border-cyan-500/30"
              />
              <button
                type="submit"
                disabled={!inputText.trim()}
                className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30 transition-colors disabled:opacity-30"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 overflow-y-auto p-3">
            <p className="text-xs text-white/30 mb-3 text-center">Choose a game to play together (pass & play)</p>
            <div className="grid grid-cols-2 gap-2">
              {PARTY_GAMES.map((game) => (
                <button
                  key={game.id}
                  onClick={() => { SFX.click(); onStartGame(game.id); onClose(); }}
                  className="game-card-3d flex items-center gap-2 p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] hover:border-cyan-500/20 transition-colors"
                >
                  <span className="text-xl">{game.emoji}</span>
                  <span className="text-xs text-white/70 font-medium">{game.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 p-3 rounded-xl bg-purple-500/5 border border-purple-500/10">
              <p className="text-[10px] text-white/30 text-center">
                Share the room code <span className="text-cyan-400 font-mono">{roomCode}</span> with friends to play together on the same device!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
