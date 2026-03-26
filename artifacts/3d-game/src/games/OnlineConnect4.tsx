import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, Send, Smile, RotateCcw, Wifi, WifiOff } from "lucide-react";
import { mpClient, type MPMessage } from "@/stores/multiplayerStore";
import { SFX } from "@/lib/sounds";
import Confetti from "@/components/Confetti";

const ROWS = 6;
const COLS = 7;
type Cell = 0 | 1 | 2;
type Board = Cell[][];

function emptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0) as Cell[]);
}

function checkWinner(board: Board, player: 1 | 2): { won: boolean; cells: [number, number][] } {
  const cells: [number, number][] = [];
  const dirs = [[0,1],[1,0],[1,1],[1,-1]];
  for (const [dr, dc] of dirs) {
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const line: [number,number][] = [];
        for (let k = 0; k < 4; k++) {
          const nr = r + dr * k, nc = c + dc * k;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== player) break;
          line.push([nr, nc]);
        }
        if (line.length === 4) return { won: true, cells: line };
      }
    }
  }
  return { won: false, cells };
}

function dropPiece(board: Board, col: number, player: 1 | 2): { board: Board; row: number } | null {
  const next = board.map(r => [...r]) as Board;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (next[r][col] === 0) { next[r][col] = player; return { board: next, row: r }; }
  }
  return null;
}

const EMOJI_LIST = ["😄","🔥","👍","💀","😎","🎯","💪","😂","🤔","👏"];

interface Props { onBack: () => void; }

export default function OnlineConnect4({ onBack }: Props) {
  const room = mpClient.room;
  const myIndex = room?.playerIndex ?? 0;
  const myPlayer = (myIndex === 0 ? 1 : 2) as 1 | 2;
  const opPlayer = (myIndex === 0 ? 2 : 1) as 1 | 2;
  const opName = room?.opponentName || "Gegner";

  const [board, setBoard] = useState<Board>(emptyBoard());
  const [currentPlayer, setCurrentPlayer] = useState<1 | 2>(1);
  const [winInfo, setWinInfo] = useState<{ cells: [number,number][] } | null>(null);
  const [isDraw, setIsDraw] = useState(false);
  const [connected, setConnected] = useState(true);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [chatMessages, setChatMessages] = useState<{ user: string; text: string }[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [showEmojis, setShowEmojis] = useState(false);
  const [rematchAsked, setRematchAsked] = useState(false);
  const [rematchOffered, setRematchOffered] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const isMyTurn = currentPlayer === myPlayer;
  const gameOver = !!winInfo || isDraw;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  useEffect(() => {
    const unsub = mpClient.subscribe((msg: MPMessage) => {
      const type = msg.type as string;

      if (type === "GAME_MOVE") {
        const move = msg.move as { col: number };
        setBoard(prev => {
          const result = dropPiece(prev, move.col, opPlayer);
          if (!result) return prev;
          const { board: next } = result;
          const win = checkWinner(next, opPlayer);
          if (win.won) { SFX.lose(); setWinInfo(win); }
          else if (next.every(row => row.every(c => c !== 0))) setIsDraw(true);
          return next;
        });
        setCurrentPlayer(myPlayer);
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
      }

      if (type === "REMATCH_START") {
        resetGame();
      }

      if (type === "__STATUS__" && (msg.status === "disconnected" || msg.status === "error")) {
        setConnected(false);
      }
    });
    return unsub;
  }, [myPlayer, opPlayer, opName]);

  const resetGame = () => {
    setBoard(emptyBoard());
    setCurrentPlayer(1);
    setWinInfo(null);
    setIsDraw(false);
    setRematchAsked(false);
    setRematchOffered(false);
  };

  const handleCol = useCallback((col: number) => {
    if (!isMyTurn || gameOver || !connected) return;
    const result = dropPiece(board, col, myPlayer);
    if (!result) return;
    SFX.place();
    const { board: next } = result;
    setBoard(next);
    setCurrentPlayer(opPlayer);
    mpClient.sendMove({ col });
    const win = checkWinner(next, myPlayer);
    if (win.won) { SFX.win(); setWinInfo(win); }
    else if (next.every(row => row.every(c => c !== 0))) setIsDraw(true);
  }, [isMyTurn, gameOver, connected, board, myPlayer, opPlayer]);

  const handleChat = (text: string) => {
    if (!text.trim()) return;
    mpClient.sendChat(text);
    setChatMessages(prev => [...prev, { user: "Du", text }]);
    setChatInput("");
    setShowEmojis(false);
    SFX.tap();
  };

  const handleRematch = () => {
    if (rematchOffered) { mpClient.acceptRematch(); resetGame(); }
    else { mpClient.requestRematch(); setRematchAsked(true); }
  };

  const isWinCell = (r: number, c: number) =>
    winInfo?.cells.some(([wr, wc]) => wr === r && wc === c) ?? false;

  const iWon = winInfo && currentPlayer !== myPlayer;
  const iLost = winInfo && currentPlayer === myPlayer;

  return (
    <div className="min-h-screen bg-[#050210] flex flex-col max-w-lg mx-auto">
      <Confetti active={!!iWon} />

      <header className="sticky top-0 z-10 bg-[#050210]/90 backdrop-blur-md border-b border-white/5 px-4 py-3 flex items-center gap-3">
        <button onClick={() => { mpClient.disconnect(); onBack(); }} className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="text-sm font-bold text-white">Connect 4 — Online</div>
          <div className="text-[10px] text-white/40">vs {opName} · Room {room?.code}</div>
        </div>
        <div className="flex items-center gap-1">
          {connected ? <Wifi className="w-3.5 h-3.5 text-green-400" /> : <WifiOff className="w-3.5 h-3.5 text-red-400" />}
        </div>
      </header>

      <div className="flex-1 p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between text-sm">
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${isMyTurn && !gameOver ? "bg-red-500/15 border border-red-500/30" : "bg-white/5"}`}>
            <div className="w-3.5 h-3.5 rounded-full bg-red-500" />
            <span className={isMyTurn && !gameOver ? "text-red-400 font-bold" : "text-white/50"}>Du</span>
          </div>
          <span className="text-white/20 text-xs">{gameOver ? "Fertig" : isMyTurn ? "Dein Zug!" : `${opName} zieht...`}</span>
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${!isMyTurn && !gameOver ? "bg-yellow-500/15 border border-yellow-500/30" : "bg-white/5"}`}>
            <span className={!isMyTurn && !gameOver ? "text-yellow-400 font-bold" : "text-white/50"}>{opName}</span>
            <div className="w-3.5 h-3.5 rounded-full bg-yellow-400" />
          </div>
        </div>

        <div
          className="bg-blue-900/40 border border-blue-500/20 rounded-2xl p-2 select-none"
          onMouseLeave={() => setHoverCol(null)}
        >
          <div className="grid mb-1" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gap: "4px" }}>
            {Array.from({ length: COLS }, (_, c) => (
              <button
                key={c}
                onClick={() => handleCol(c)}
                onMouseEnter={() => isMyTurn && !gameOver && setHoverCol(c)}
                disabled={!isMyTurn || gameOver || !connected}
                className="h-5 flex items-center justify-center"
              >
                {hoverCol === c && isMyTurn && !gameOver && (
                  <div className="w-3.5 h-3.5 rounded-full bg-red-400 opacity-70" />
                )}
              </button>
            ))}
          </div>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gap: "4px" }}>
            {board.map((row, r) =>
              row.map((cell, c) => {
                const win = isWinCell(r, c);
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`aspect-square rounded-full border-2 transition-all duration-200 ${
                      cell === 0
                        ? "bg-blue-950/80 border-blue-800/30"
                        : cell === 1
                          ? win ? "bg-red-400 border-red-300 shadow-[0_0_12px_rgba(248,113,113,0.8)] scale-110" : "bg-red-500 border-red-400"
                          : win ? "bg-yellow-400 border-yellow-300 shadow-[0_0_12px_rgba(250,204,21,0.8)] scale-110" : "bg-yellow-500 border-yellow-400"
                    }`}
                  />
                );
              })
            )}
          </div>
        </div>

        {gameOver && (
          <div className={`p-3 rounded-xl text-center border ${iWon ? "bg-green-500/10 border-green-500/30" : iLost ? "bg-red-500/10 border-red-500/30" : "bg-white/5 border-white/10"}`}>
            <div className="text-2xl mb-1">{iWon ? "🏆" : iLost ? "😔" : "🤝"}</div>
            <div className="text-white font-bold">{iWon ? "Du hast gewonnen!" : iLost ? `${opName} hat gewonnen!` : "Unentschieden!"}</div>
            {connected && (
              <button
                onClick={handleRematch}
                disabled={rematchAsked && !rematchOffered}
                className={`mt-3 px-4 py-2 rounded-xl text-sm font-bold transition-all ${rematchOffered ? "bg-green-500 text-white" : rematchAsked ? "bg-white/10 text-white/40 cursor-not-allowed" : "bg-white/10 text-white hover:bg-white/15 active:scale-95"}`}
              >
                <RotateCcw className="w-3.5 h-3.5 inline mr-1.5" />
                {rematchOffered ? "Nochmal spielen!" : rematchAsked ? "Warte..." : "Nochmal spielen?"}
              </button>
            )}
          </div>
        )}

        <div className="bg-white/[0.02] rounded-xl border border-white/[0.05] flex flex-col min-h-[130px] max-h-[160px]">
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {chatMessages.length === 0 && (
              <p className="text-[11px] text-white/20 text-center pt-2">Chat mit deinem Gegner</p>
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
            <button type="button" onClick={() => setShowEmojis(v => !v)} className={`p-1.5 rounded-lg ${showEmojis ? "text-cyan-400" : "text-white/30 hover:text-white/50"} transition-colors`}>
              <Smile className="w-3.5 h-3.5" />
            </button>
            <input value={chatInput} onChange={e => setChatInput(e.target.value)} placeholder="Nachricht..." className="flex-1 bg-transparent text-xs text-white placeholder-white/20 focus:outline-none" />
            <button type="submit" disabled={!chatInput.trim()} className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 disabled:opacity-30 hover:bg-cyan-500/30 transition-colors">
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
