import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, Send, Smile, Trophy, RotateCcw, Wifi, WifiOff } from "lucide-react";
import { mpClient, type MPMessage } from "@/stores/multiplayerStore";
import { SFX } from "@/lib/sounds";
import Confetti from "@/components/Confetti";

type Cell = "" | "X" | "O";
type Board = Cell[];

const WINNING_LINES = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6],
];

function checkWinner(board: Board): { winner: Cell; line: number[] | null } {
  for (const line of WINNING_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[b] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return { winner: "", line: null };
}

const EMOJI_LIST = ["😄","🔥","👍","💀","😎","🎯","💪","😂","🤔","👏"];

interface Props {
  onBack: () => void;
}

export default function OnlineTicTacToe({ onBack }: Props) {
  const room = mpClient.room;
  const myIndex = room?.playerIndex ?? 0;
  const mySymbol: Cell = myIndex === 0 ? "X" : "O";
  const opSymbol: Cell = myIndex === 0 ? "O" : "X";
  const opName = room?.opponentName || "Gegner";

  const [board, setBoard] = useState<Board>(Array(9).fill(""));
  const [currentTurn, setCurrentTurn] = useState<0 | 1>(0);
  const [winner, setWinner] = useState<Cell>("");
  const [winLine, setWinLine] = useState<number[] | null>(null);
  const [isDraw, setIsDraw] = useState(false);
  const [connected, setConnected] = useState(true);
  const [chatMessages, setChatMessages] = useState<{ user: string; text: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const [rematchAsked, setRematchAsked] = useState(false);
  const [rematchOffered, setRematchOffered] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const isMyTurn = currentTurn === myIndex;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    const unsub = mpClient.subscribe((msg: MPMessage) => {
      const type = msg.type as string;

      if (type === "GAME_MOVE") {
        const move = msg.move as { index: number };
        setBoard(prev => {
          const next = [...prev];
          next[move.index] = opSymbol;
          const { winner: w, line } = checkWinner(next);
          if (w) { SFX.lose(); setWinner(w); setWinLine(line); }
          else if (next.every(c => c !== "")) { setIsDraw(true); }
          return next;
        });
        setCurrentTurn(myIndex);
        SFX.place();
      }

      if (type === "CHAT_MESSAGE") {
        setChatMessages(prev => [...prev, { user: msg.from as string, text: msg.text as string }]);
        SFX.tap();
      }

      if (type === "PLAYER_LEFT") {
        setConnected(false);
        setChatMessages(prev => [...prev, { user: "System", text: `${opName} hat das Spiel verlassen.` }]);
      }

      if (type === "REMATCH_REQUEST") {
        setRematchOffered(true);
        setChatMessages(prev => [...prev, { user: "System", text: `${opName} möchte nochmal spielen!` }]);
      }

      if (type === "REMATCH_START") {
        resetGame();
      }

      if (type === "__STATUS__" && (msg.status === "disconnected" || msg.status === "error")) {
        setConnected(false);
      }
    });
    return unsub;
  }, [myIndex, opSymbol, opName]);

  const resetGame = () => {
    setBoard(Array(9).fill(""));
    setCurrentTurn(0);
    setWinner("");
    setWinLine(null);
    setIsDraw(false);
    setRematchAsked(false);
    setRematchOffered(false);
  };

  const handleCell = useCallback((idx: number) => {
    if (!isMyTurn || board[idx] !== "" || winner || isDraw || !connected) return;
    SFX.place();
    const next = [...board];
    next[idx] = mySymbol;
    setBoard(next);
    setCurrentTurn(myIndex === 0 ? 1 : 0);
    mpClient.sendMove({ index: idx });
    const { winner: w, line } = checkWinner(next);
    if (w) { SFX.win(); setWinner(w); setWinLine(line); }
    else if (next.every(c => c !== "")) setIsDraw(true);
  }, [isMyTurn, board, winner, isDraw, connected, mySymbol, myIndex]);

  const handleChat = (text: string) => {
    if (!text.trim()) return;
    mpClient.sendChat(text);
    setChatMessages(prev => [...prev, { user: "Du", text }]);
    setChatInput("");
    setShowEmojis(false);
    SFX.tap();
  };

  const handleRematch = () => {
    if (rematchOffered) {
      mpClient.acceptRematch();
      resetGame();
    } else {
      mpClient.requestRematch();
      setRematchAsked(true);
    }
  };

  const handleBack = () => {
    mpClient.disconnect();
    onBack();
  };

  const iWon = winner === mySymbol;
  const iLost = winner === opSymbol;
  const gameOver = !!winner || isDraw;

  return (
    <div className="min-h-screen bg-[#050210] flex flex-col max-w-lg mx-auto">
      <Confetti active={iWon} />

      <header className="sticky top-0 z-10 bg-[#050210]/90 backdrop-blur-md border-b border-white/5 px-4 py-3 flex items-center gap-3">
        <button onClick={handleBack} className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="text-sm font-bold text-white">Tic Tac Toe — Online</div>
          <div className="text-[10px] text-white/40">vs {opName} · Room {room?.code}</div>
        </div>
        <div className="flex items-center gap-1">
          {connected ? <Wifi className="w-3.5 h-3.5 text-green-400" /> : <WifiOff className="w-3.5 h-3.5 text-red-400" />}
          {!connected && <span className="text-[10px] text-red-400">Verbindung getrennt</span>}
        </div>
      </header>

      <div className="flex-1 p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between text-sm">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${myIndex === currentTurn && !gameOver ? "bg-cyan-500/15 border border-cyan-500/30" : "bg-white/5"}`}>
            <span className="text-lg">{mySymbol === "X" ? "❌" : "⭕"}</span>
            <span className={myIndex === currentTurn && !gameOver ? "text-cyan-400 font-bold" : "text-white/50"}>Du</span>
          </div>
          <span className="text-white/20 text-xs">{gameOver ? "Fertig" : isMyTurn ? "Dein Zug!" : `${opName} zieht...`}</span>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${myIndex !== currentTurn && !gameOver ? "bg-purple-500/15 border border-purple-500/30" : "bg-white/5"}`}>
            <span className={myIndex !== currentTurn && !gameOver ? "text-purple-400 font-bold" : "text-white/50"}>{opName}</span>
            <span className="text-lg">{opSymbol === "X" ? "❌" : "⭕"}</span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {board.map((cell, i) => {
            const isWinCell = winLine?.includes(i);
            return (
              <button
                key={i}
                onClick={() => handleCell(i)}
                disabled={!!cell || !isMyTurn || gameOver || !connected}
                className={`aspect-square rounded-2xl text-4xl font-black flex items-center justify-center transition-all border-2 ${
                  isWinCell
                    ? "bg-cyan-500/20 border-cyan-400 scale-105"
                    : cell
                      ? "bg-white/[0.04] border-white/10"
                      : isMyTurn && !gameOver
                        ? "bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.08] hover:border-cyan-500/30 cursor-pointer active:scale-95"
                        : "bg-white/[0.02] border-white/[0.04] cursor-default"
                }`}
              >
                {cell === "X" && <span className="text-rose-400">✕</span>}
                {cell === "O" && <span className="text-cyan-400">○</span>}
              </button>
            );
          })}
        </div>

        {gameOver && (
          <div className={`p-3 rounded-xl text-center border ${
            iWon ? "bg-green-500/10 border-green-500/30" :
            iLost ? "bg-red-500/10 border-red-500/30" :
            "bg-white/5 border-white/10"
          }`}>
            <div className="text-2xl mb-1">
              {iWon ? "🏆" : iLost ? "😔" : "🤝"}
            </div>
            <div className="text-white font-bold">
              {iWon ? "Du hast gewonnen!" : iLost ? `${opName} hat gewonnen!` : "Unentschieden!"}
            </div>
            {connected && (
              <button
                onClick={handleRematch}
                disabled={rematchAsked}
                className={`mt-3 px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                  rematchOffered
                    ? "bg-green-500 text-white hover:brightness-110 active:scale-95"
                    : rematchAsked
                      ? "bg-white/10 text-white/40 cursor-not-allowed"
                      : "bg-white/10 text-white hover:bg-white/15 active:scale-95"
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-1.5" />
                {rematchOffered ? "Nochmal spielen!" : rematchAsked ? "Warte auf Gegner..." : "Nochmal spielen?"}
              </button>
            )}
          </div>
        )}

        <div className="flex-1 bg-white/[0.02] rounded-xl border border-white/[0.05] flex flex-col min-h-[140px] max-h-[180px]">
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {chatMessages.length === 0 && (
              <p className="text-[11px] text-white/20 text-center pt-2">Schreib eine Nachricht oder schick ein Emoji</p>
            )}
            {chatMessages.map((m, i) => (
              <div key={i} className={`flex ${m.user === "Du" ? "justify-end" : "justify-start"}`}>
                {m.user === "System" ? (
                  <span className="text-[10px] text-white/20 italic w-full text-center">{m.text}</span>
                ) : (
                  <div className={`px-2 py-1 rounded-xl text-xs max-w-[80%] ${m.user === "Du" ? "bg-cyan-500/20 text-white/80" : "bg-white/5 text-white/60"}`}>
                    {m.text}
                  </div>
                )}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          {showEmojis && (
            <div className="px-2 py-1.5 border-t border-white/5 flex flex-wrap gap-1">
              {EMOJI_LIST.map(e => (
                <button key={e} onClick={() => handleChat(e)} className="text-lg hover:scale-125 transition-transform">{e}</button>
              ))}
            </div>
          )}
          <form onSubmit={(ev) => { ev.preventDefault(); handleChat(chatInput); }} className="flex items-center gap-1 p-2 border-t border-white/5">
            <button type="button" onClick={() => setShowEmojis(v => !v)} className={`p-1.5 rounded-lg ${showEmojis ? "text-cyan-400 bg-cyan-500/10" : "text-white/30 hover:text-white/50"} transition-colors`}>
              <Smile className="w-3.5 h-3.5" />
            </button>
            <input
              value={chatInput}
              onChange={e => setChatInput(e.target.value)}
              placeholder="Nachricht..."
              className="flex-1 bg-transparent text-xs text-white placeholder-white/20 focus:outline-none"
            />
            <button type="submit" disabled={!chatInput.trim()} className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 disabled:opacity-30 hover:bg-cyan-500/30 transition-colors">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
