import { useState, useEffect, useCallback } from "react";
import {
  Users, Wifi, WifiOff, Copy, Check, Play, ArrowLeft, Loader,
  Grid3X3, Circle, Crown, Disc,
} from "lucide-react";
import { mpClient, type GameId, type MPStatus } from "@/stores/multiplayerStore";
import { getUser } from "@/stores/userStore";
import { SFX } from "@/lib/sounds";

interface MultiplayerLobbyProps {
  onStartGame: (gameId: GameId) => void;
  onBack: () => void;
}

interface OnlineGame {
  id: GameId;
  name: string;
  icon: React.ReactNode;
  color: string;
  players: string;
}

const ONLINE_GAMES: OnlineGame[] = [
  { id: "tictactoe", name: "Tic Tac Toe", icon: <Grid3X3 className="w-5 h-5" />, color: "from-rose-500 to-red-600", players: "2 Spieler" },
  { id: "connect4", name: "Connect 4", icon: <Circle className="w-5 h-5" />, color: "from-yellow-500 to-amber-600", players: "2 Spieler" },
  { id: "chess", name: "Chess", icon: <Crown className="w-5 h-5" />, color: "from-amber-500 to-orange-600", players: "2 Spieler" },
  { id: "checkers", name: "Checkers", icon: <Disc className="w-5 h-5" />, color: "from-red-500 to-rose-600", players: "2 Spieler" },
  { id: "reversi", name: "Reversi", icon: <Disc className="w-5 h-5" />, color: "from-green-500 to-emerald-600", players: "2 Spieler" },
];

type LobbyTab = "create" | "join";

export default function MultiplayerLobby({ onStartGame, onBack }: MultiplayerLobbyProps) {
  const user = getUser();
  const [status, setStatus] = useState<MPStatus>(mpClient.status);
  const [tab, setTab] = useState<LobbyTab>("create");
  const [selectedGame, setSelectedGame] = useState<GameId>("tictactoe");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [opponentName, setOpponentName] = useState("");

  mpClient.playerName = user.username;

  useEffect(() => {
    const unsub = mpClient.subscribe((msg) => {
      const type = msg.type as string;
      if (type === "__STATUS__") {
        const s = msg.status as MPStatus;
        setStatus(s);
        if (s === "playing" && mpClient.room) {
          SFX.achievement();
          setOpponentName(mpClient.room.opponentName);
          setTimeout(() => onStartGame(mpClient.room!.gameId), 800);
        }
        if (s === "error" || s === "disconnected") {
          setConnecting(false);
        }
      }
      if (type === "ERROR") {
        setError(msg.message as string);
        setConnecting(false);
      }
      if (type === "PLAYER_JOINED") {
        setOpponentName(msg.playerName as string);
        SFX.achievement();
        setTimeout(() => onStartGame(mpClient.room!.gameId), 800);
      }
    });

    return () => { unsub(); };
  }, [onStartGame]);

  const ensureConnected = useCallback(async () => {
    if (mpClient.status === "idle" || mpClient.status === "disconnected" || mpClient.status === "error") {
      setConnecting(true);
      setError(null);
      await mpClient.connect();
      setConnecting(false);
    }
  }, []);

  const handleCreate = useCallback(async () => {
    SFX.click();
    setError(null);
    try {
      await ensureConnected();
      mpClient.createRoom(selectedGame);
    } catch {
      setError("Verbindung fehlgeschlagen. Versuche es erneut.");
    }
  }, [selectedGame, ensureConnected]);

  const handleJoin = useCallback(async () => {
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) { setError("Bitte gib einen gültigen Raumcode ein."); return; }
    SFX.click();
    setError(null);
    try {
      await ensureConnected();
      mpClient.joinRoom(code);
    } catch {
      setError("Verbindung fehlgeschlagen. Versuche es erneut.");
    }
  }, [joinCode, ensureConnected]);

  const handleCopyCode = () => {
    if (mpClient.room) {
      navigator.clipboard?.writeText(mpClient.room.code);
      setCopied(true);
      SFX.tap();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCancel = () => {
    mpClient.disconnect();
    setStatus("idle");
    setError(null);
  };

  const isWaiting = status === "waiting";
  const isPlaying = status === "playing";

  if (isWaiting || isPlaying) {
    const room = mpClient.room;
    return (
      <div className="min-h-screen bg-[#050210] flex items-center justify-center p-4">
        <div className="w-full max-w-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Users className="w-8 h-8 text-white" />
          </div>
          {isPlaying ? (
            <>
              <h2 className="text-xl font-bold text-white mb-2">Gegner gefunden!</h2>
              <p className="text-cyan-400 font-bold text-lg mb-1">{opponentName || room?.opponentName}</p>
              <p className="text-white/40 text-sm">Spiel startet...</p>
              <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto mt-4" />
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-white mb-2">Warte auf Gegner...</h2>
              <p className="text-white/50 text-sm mb-4">Teile diesen Code mit einem Freund:</p>
              <div className="flex items-center justify-center gap-3 mb-6">
                <div className="text-3xl font-mono font-black text-cyan-400 tracking-widest bg-cyan-500/10 border border-cyan-500/30 rounded-2xl px-6 py-3">
                  {room?.code}
                </div>
                <button onClick={handleCopyCode} className="p-3 rounded-xl bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors">
                  {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-white/30 text-xs mb-6">
                Spiel: <span className="text-cyan-400">{ONLINE_GAMES.find(g => g.id === room?.gameId)?.name}</span>
                {" · "} Du spielst als <span className="text-white/60">Spieler 1</span>
              </p>
              <div className="flex justify-center gap-2 mb-4">
                {[0,1,2].map(i => (
                  <div key={i} className="w-2 h-2 rounded-full bg-cyan-400/50 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
              <button onClick={handleCancel} className="text-white/30 hover:text-white/50 text-sm transition-colors">
                Abbrechen
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050210]">
      <header className="sticky top-0 z-10 bg-[#050210]/90 backdrop-blur-md border-b border-white/5">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
              <Users className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-base font-bold text-white">Online Multiplayer</h1>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            {status === "connected" || status === "waiting" ? (
              <><Wifi className="w-3.5 h-3.5 text-green-400" /><span className="text-[10px] text-green-400">Verbunden</span></>
            ) : status === "connecting" ? (
              <><Loader className="w-3.5 h-3.5 text-yellow-400 animate-spin" /><span className="text-[10px] text-yellow-400">Verbinden...</span></>
            ) : (
              <><WifiOff className="w-3.5 h-3.5 text-white/30" /><span className="text-[10px] text-white/30">Offline</span></>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4">
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        <div className="flex gap-1.5 mb-4">
          {(["create", "join"] as LobbyTab[]).map(t => (
            <button
              key={t}
              onClick={() => { setTab(t); SFX.tap(); }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
                tab === t
                  ? "bg-cyan-500/15 text-cyan-400 border border-cyan-500/30"
                  : "bg-white/[0.03] text-white/50 border border-white/[0.06] hover:bg-white/[0.06]"
              }`}
            >
              {t === "create" ? "🎮 Raum erstellen" : "🔗 Raum beitreten"}
            </button>
          ))}
        </div>

        {tab === "create" ? (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-white/40 mb-2 uppercase tracking-wider font-medium">Spiel wählen</p>
              <div className="space-y-1.5">
                {ONLINE_GAMES.map((game) => (
                  <button
                    key={game.id}
                    onClick={() => { setSelectedGame(game.id); SFX.tap(); }}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      selectedGame === game.id
                        ? "bg-cyan-500/10 border-cyan-500/30"
                        : "bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${game.color} flex items-center justify-center text-white`}>
                      {game.icon}
                    </div>
                    <div className="text-left flex-1">
                      <div className="text-sm font-medium text-white/80">{game.name}</div>
                      <div className="text-[10px] text-white/30">{game.players}</div>
                    </div>
                    {selectedGame === game.id && <Check className="w-4 h-4 text-cyan-400" />}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleCreate}
              disabled={connecting}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold text-sm hover:brightness-110 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {connecting ? (
                <><Loader className="w-4 h-4 animate-spin" /> Verbinde...</>
              ) : (
                <><Play className="w-4 h-4" /> Raum erstellen</>
              )}
            </button>

            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-[11px] text-white/30 text-center">
                Erstelle einen Raum und teile den Code mit deinem Freund. Sobald er beitritt, startet das Spiel automatisch.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-xs text-white/40 mb-2 uppercase tracking-wider font-medium">Raumcode eingeben</p>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                placeholder="z.B. ABC123"
                maxLength={6}
                className="w-full text-center text-2xl font-mono font-black tracking-widest bg-white/5 border border-white/10 rounded-2xl px-4 py-4 text-white placeholder-white/20 focus:outline-none focus:border-cyan-500/50 uppercase"
              />
            </div>

            <button
              onClick={handleJoin}
              disabled={connecting || joinCode.trim().length < 4}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold text-sm hover:brightness-110 transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {connecting ? (
                <><Loader className="w-4 h-4 animate-spin" /> Verbinde...</>
              ) : (
                <><Users className="w-4 h-4" /> Raum beitreten</>
              )}
            </button>

            <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05]">
              <p className="text-[11px] text-white/30 text-center">
                Frage deinen Freund nach dem 6-stelligen Raumcode und gib ihn hier ein, um beizutreten.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
