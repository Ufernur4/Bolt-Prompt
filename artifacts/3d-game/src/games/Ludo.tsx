import { useState, useCallback } from "react";

const COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#fbbf24"];
const COLOR_NAMES = ["Red", "Blue", "Green", "Yellow"];
const BOARD_SIZE = 52;

interface Token { pos: number; home: boolean; finished: boolean; }
type PlayerTokens = Token[];

function createTokens(): PlayerTokens[] {
  return Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ({ pos: -1, home: true, finished: false }))
  );
}

function getAbsolutePos(player: number, relPos: number): number {
  return (relPos + player * 13) % BOARD_SIZE;
}

function rollDice(): number { return Math.floor(Math.random() * 6) + 1; }

export default function Ludo({ onBack }: { onBack: () => void }) {
  const [tokens, setTokens] = useState<PlayerTokens[]>(createTokens);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [message, setMessage] = useState("Tap dice to roll");
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<number | null>(null);
  const [selectedToken, setSelectedToken] = useState<number | null>(null);

  const canMove = useCallback((player: number, tokenIdx: number, diceVal: number): boolean => {
    const token = tokens[player][tokenIdx];
    if (token.finished) return false;
    if (token.home && diceVal !== 6) return false;
    if (token.home && diceVal === 6) return true;
    const newPos = token.pos + diceVal;
    if (newPos > 56) return false;
    return true;
  }, [tokens]);

  const getMovableTokens = useCallback((player: number, diceVal: number): number[] => {
    return tokens[player].map((_, i) => i).filter(i => canMove(player, i, diceVal));
  }, [tokens, canMove]);

  const moveToken = useCallback((player: number, tokenIdx: number, diceVal: number) => {
    const newTokens = tokens.map(p => p.map(t => ({ ...t })));
    const token = newTokens[player][tokenIdx];

    if (token.home && diceVal === 6) {
      token.home = false;
      token.pos = 0;
    } else {
      token.pos += diceVal;
      if (token.pos >= 56) {
        token.finished = true;
        token.pos = 56;
      }
    }

    if (!token.finished && !token.home) {
      const absPos = getAbsolutePos(player, token.pos);
      for (let p = 0; p < 4; p++) {
        if (p === player) continue;
        for (const t of newTokens[p]) {
          if (!t.home && !t.finished) {
            const otherAbs = getAbsolutePos(p, t.pos);
            if (otherAbs === absPos && t.pos < 51) {
              t.home = true; t.pos = -1;
              setMessage(`${COLOR_NAMES[player]} captured ${COLOR_NAMES[p]}!`);
            }
          }
        }
      }
    }

    setTokens(newTokens);

    if (newTokens[player].every(t => t.finished)) {
      setGameOver(true); setWinner(player);
      return;
    }

    if (diceVal !== 6) {
      const nextPlayer = (player + 1) % 4;
      setCurrentPlayer(nextPlayer);
      setDice(null);
      setSelectedToken(null);
      if (nextPlayer !== 0) {
        setTimeout(() => aiTurn(nextPlayer, newTokens), 600);
      } else {
        setMessage("Your turn — tap dice");
      }
    } else {
      setDice(null);
      setSelectedToken(null);
      setMessage("Rolled 6! Roll again");
      if (player !== 0) setTimeout(() => aiTurn(player, newTokens), 600);
    }
  }, [tokens]);

  const aiTurn = useCallback((player: number, currentTokens: PlayerTokens[]) => {
    const diceVal = rollDice();
    setDice(diceVal);
    setMessage(`${COLOR_NAMES[player]} rolled ${diceVal}`);

    setTimeout(() => {
      const tempTokens = currentTokens || tokens;
      const movable = tempTokens[player].map((_, i) => i).filter(i => {
        const t = tempTokens[player][i];
        if (t.finished) return false;
        if (t.home) return diceVal === 6;
        return t.pos + diceVal <= 56;
      });

      if (movable.length > 0) {
        const choice = movable[Math.floor(Math.random() * movable.length)];
        moveToken(player, choice, diceVal);
      } else {
        setMessage(`${COLOR_NAMES[player]} can't move`);
        const next = (player + 1) % 4;
        setCurrentPlayer(next);
        setDice(null);
        if (next !== 0) setTimeout(() => aiTurn(next, currentTokens), 600);
        else setMessage("Your turn — tap dice");
      }
    }, 500);
  }, [tokens, moveToken]);

  const handleRoll = useCallback(() => {
    if (currentPlayer !== 0 || dice !== null || rolling) return;
    setRolling(true);
    const diceVal = rollDice();
    setTimeout(() => {
      setDice(diceVal);
      setRolling(false);
      const movable = getMovableTokens(0, diceVal);
      if (movable.length === 0) {
        setMessage(`No moves available (rolled ${diceVal})`);
        setTimeout(() => {
          setCurrentPlayer(1);
          setDice(null);
          aiTurn(1, tokens);
        }, 800);
      } else if (movable.length === 1) {
        moveToken(0, movable[0], diceVal);
      } else {
        setMessage(`Rolled ${diceVal} — select a token`);
      }
    }, 400);
  }, [currentPlayer, dice, rolling, getMovableTokens, moveToken, aiTurn, tokens]);

  const handleTokenClick = useCallback((tokenIdx: number) => {
    if (currentPlayer !== 0 || dice === null) return;
    if (!canMove(0, tokenIdx, dice)) return;
    moveToken(0, tokenIdx, dice);
  }, [currentPlayer, dice, canMove, moveToken]);

  const restart = () => { setTokens(createTokens()); setCurrentPlayer(0); setDice(null); setRolling(false); setMessage("Tap dice to roll"); setGameOver(false); setWinner(null); setSelectedToken(null); };

  return (
    <div className="w-full min-h-screen bg-[#0a0520] flex flex-col items-center">
      <div className="w-full px-3 py-3 flex items-center justify-between">
        <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium">Back</button>
        <span className="text-white/60 text-xs">{message}</span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center w-full max-w-sm px-4">
        <div className="grid grid-cols-4 gap-3 w-full mb-6">
          {tokens.map((playerTokens, p) => (
            <div key={p} className="rounded-xl p-2 border border-white/10" style={{ backgroundColor: COLORS[p] + "15" }}>
              <p className="text-[10px] font-bold mb-1.5 text-center" style={{ color: COLORS[p] }}>
                {COLOR_NAMES[p]} {p === 0 ? "(You)" : "(AI)"}
              </p>
              <div className="grid grid-cols-2 gap-1">
                {playerTokens.map((token, t) => (
                  <button
                    key={t}
                    onClick={() => p === 0 && handleTokenClick(t)}
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[9px] font-bold transition-all ${
                      token.finished ? "opacity-30" : token.home ? "opacity-60" : "opacity-100 shadow-md"
                    } ${p === 0 && dice && canMove(0, t, dice) ? "animate-pulse ring-2 ring-white/50" : ""}`}
                    style={{
                      backgroundColor: token.home ? "transparent" : COLORS[p],
                      borderColor: COLORS[p],
                      color: token.home ? COLORS[p] : "white",
                    }}
                  >
                    {token.finished ? "✓" : token.home ? t + 1 : token.pos}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-4 mb-4">
          <button
            onClick={handleRoll}
            disabled={currentPlayer !== 0 || dice !== null}
            className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-2xl font-bold text-white transition-all active:scale-90 disabled:opacity-30"
          >
            {rolling ? "..." : dice !== null ? dice : "🎲"}
          </button>
          <div className="text-sm">
            <p className="font-bold" style={{ color: COLORS[currentPlayer] }}>{COLOR_NAMES[currentPlayer]}'s turn</p>
            {dice && <p className="text-white/40 text-xs">Rolled: {dice}</p>}
          </div>
        </div>

        <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
          {tokens.map((pt, p) => {
            const progress = pt.filter(t => t.finished).length / 4;
            return (
              <div key={p} className="h-full inline-block" style={{ width: `${progress * 25}%`, backgroundColor: COLORS[p] }} />
            );
          })}
        </div>
      </div>

      {gameOver && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="text-center p-6 bg-[#1a0a3e]/90 backdrop-blur-xl rounded-2xl border border-white/10 mx-4">
            <h2 className="text-2xl font-bold text-white mb-2">{winner === 0 ? "You Win!" : `${COLOR_NAMES[winner!]} Wins!`}</h2>
            <div className="flex gap-3 justify-center mt-4">
              <button onClick={restart} className="px-5 py-2 bg-purple-600 rounded-lg text-white text-sm font-medium">Play Again</button>
              <button onClick={onBack} className="px-5 py-2 bg-white/10 rounded-lg text-white text-sm font-medium">Back</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
