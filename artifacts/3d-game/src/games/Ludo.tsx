import { useState, useCallback, useRef, useEffect } from "react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

const COLORS = ["#ef4444", "#3b82f6", "#22c55e", "#fbbf24"];
const COLOR_NAMES = ["Rot", "Blau", "Grün", "Gelb"];
const COLOR_LIGHT = ["#fca5a5", "#93c5fd", "#86efac", "#fde68a"];
const BOARD_SIZE = 40;

interface Token { pos: number; home: boolean; finished: boolean; }
type PlayerTokens = Token[];

function createTokens(): PlayerTokens[] {
  return Array.from({ length: 4 }, () =>
    Array.from({ length: 4 }, () => ({ pos: -1, home: true, finished: false }))
  );
}

function getStartPos(player: number): number { return player * 10; }
function getAbsPos(player: number, relPos: number): number { return (getStartPos(player) + relPos) % BOARD_SIZE; }
function rollDice(): number { return Math.floor(Math.random() * 6) + 1; }

const MAIN_PATH: [number, number][] = [];
for (let i = 0; i < 10; i++) MAIN_PATH.push([6 + i * (4 - 6) / 10, 0 + i * (4) / 10].map(Math.round) as [number, number]);

const BOARD_CELLS: [number, number][] = (() => {
  const cells: [number, number][] = [];
  for (let i = 0; i < 4; i++) cells.push([4, i]);
  cells.push([4, 4]);
  for (let i = 0; i < 4; i++) cells.push([3 - i, 4]);
  cells.push([0, 4]);
  cells.push([0, 5]);
  cells.push([0, 6]);
  for (let i = 0; i < 4; i++) cells.push([1 + i, 6]);
  cells.push([4, 6]);
  for (let i = 0; i < 4; i++) cells.push([4, 7 + i]);
  cells.push([4, 10]);
  cells.push([5, 10]);
  cells.push([6, 10]);
  for (let i = 0; i < 4; i++) cells.push([6, 9 - i]);
  cells.push([6, 6]);
  for (let i = 0; i < 4; i++) cells.push([7 + i, 6]);
  cells.push([10, 6]);
  cells.push([10, 5]);
  cells.push([10, 4]);
  for (let i = 0; i < 4; i++) cells.push([9 - i, 4]);
  cells.push([6, 4]);
  for (let i = 0; i < 4; i++) cells.push([6, 3 - i]);
  cells.push([6, 0]);
  cells.push([5, 0]);
  return cells;
})();

const HOME_CELLS: [number, number][][] = [
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 9], [1, 9], [0, 10], [1, 10]],
  [[9, 9], [10, 9], [9, 10], [10, 10]],
  [[9, 0], [10, 0], [9, 1], [10, 1]],
];

const FINISH_CELLS: [number, number][][] = [
  [[5, 1], [5, 2], [5, 3], [5, 4]],
  [[1, 5], [2, 5], [3, 5], [4, 5]],
  [[5, 9], [5, 8], [5, 7], [5, 6]],
  [[9, 5], [8, 5], [7, 5], [6, 5]],
];

const START_ARROWS: [number, number][] = [[5, 0], [0, 5], [5, 10], [10, 5]];

const CELL_SIZE = 30;
const BOARD_PX = 11 * CELL_SIZE;

function getCellPx(col: number, row: number): [number, number] {
  return [col * CELL_SIZE + CELL_SIZE / 2, row * CELL_SIZE + CELL_SIZE / 2];
}

function DiceFace({ value, rolling }: { value: number | null; rolling: boolean }) {
  const dots: [number, number][] = [];
  const v = value || 1;
  if ([1, 3, 5].includes(v)) dots.push([50, 50]);
  if (v >= 2) { dots.push([25, 25]); dots.push([75, 75]); }
  if (v >= 4) { dots.push([75, 25]); dots.push([25, 75]); }
  if (v === 6) { dots.push([25, 50]); dots.push([75, 50]); }

  return (
    <div className={`w-16 h-16 rounded-xl bg-white border-2 border-gray-300 shadow-lg relative ${rolling ? "animate-spin" : ""}`}>
      {dots.map(([x, y], i) => (
        <div key={i} className="absolute w-3 h-3 rounded-full bg-gray-800" style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }} />
      ))}
    </div>
  );
}

export default function Ludo({ onBack }: { onBack: () => void }) {
  const [tokens, setTokens] = useState<PlayerTokens[]>(createTokens);
  const [currentPlayer, setCurrentPlayer] = useState(0);
  const [dice, setDice] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const [message, setMessage] = useState("Würfle zum Starten!");
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState<number | null>(null);
  const [selectableTokens, setSelectableTokens] = useState<number[]>([]);
  const mountedRef = useRef(true);
  const aiTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    };
  }, []);

  const canMove = useCallback((player: number, tokenIdx: number, diceVal: number, toks: PlayerTokens[]): boolean => {
    const token = toks[player][tokenIdx];
    if (token.finished) return false;
    if (token.home) return diceVal === 6;
    const newRelPos = token.pos + diceVal;
    if (newRelPos > BOARD_SIZE + 4) return false;
    return true;
  }, []);

  const getMovable = useCallback((player: number, diceVal: number, toks: PlayerTokens[]): number[] => {
    return toks[player].map((_, i) => i).filter(i => canMove(player, i, diceVal, toks));
  }, [canMove]);

  const executeMove = useCallback((player: number, tokenIdx: number, diceVal: number, toks: PlayerTokens[]): PlayerTokens[] => {
    const newTokens = toks.map(p => p.map(t => ({ ...t })));
    const token = newTokens[player][tokenIdx];

    if (token.home && diceVal === 6) {
      token.home = false;
      token.pos = 0;
      SFX.place();
    } else {
      token.pos += diceVal;
      if (token.pos >= BOARD_SIZE + 4) {
        token.finished = true;
        SFX.achievement();
      } else if (token.pos >= BOARD_SIZE) {
        SFX.move();
      } else {
        SFX.move();
      }
    }

    if (!token.finished && !token.home && token.pos < BOARD_SIZE) {
      const absPos = getAbsPos(player, token.pos);
      for (let p = 0; p < 4; p++) {
        if (p === player) continue;
        for (const t of newTokens[p]) {
          if (!t.home && !t.finished && t.pos < BOARD_SIZE) {
            const otherAbs = getAbsPos(p, t.pos);
            if (otherAbs === absPos) {
              t.home = true;
              t.pos = -1;
              SFX.capture();
              if (mountedRef.current) setMessage(`${COLOR_NAMES[player]} schlägt ${COLOR_NAMES[p]}!`);
            }
          }
        }
      }
    }

    return newTokens;
  }, []);

  const checkWin = (toks: PlayerTokens[], player: number): boolean => {
    return toks[player].every(t => t.finished);
  };

  const advanceTurn = useCallback((player: number, diceVal: number, toks: PlayerTokens[]) => {
    if (!mountedRef.current) return;
    if (checkWin(toks, player)) {
      setGameOver(true);
      setWinner(player);
      return;
    }
    if (diceVal === 6) {
      setDice(null);
      if (player === 0) {
        setMessage("6 gewürfelt! Nochmal!");
      } else {
        aiTimeoutRef.current = setTimeout(() => aiTurn(player, toks), 700);
      }
      return;
    }
    const next = (player + 1) % 4;
    setCurrentPlayer(next);
    setDice(null);
    setSelectableTokens([]);
    if (next === 0) {
      setMessage("Dein Zug — würfle!");
    } else {
      aiTimeoutRef.current = setTimeout(() => aiTurn(next, toks), 700);
    }
  }, []);

  const doMove = useCallback((player: number, tokenIdx: number, diceVal: number, currentToks: PlayerTokens[]) => {
    const newToks = executeMove(player, tokenIdx, diceVal, currentToks);
    setTokens(newToks);
    setSelectableTokens([]);
    aiTimeoutRef.current = setTimeout(() => advanceTurn(player, diceVal, newToks), 400);
  }, [executeMove, advanceTurn]);

  const aiTurn = useCallback((player: number, toks: PlayerTokens[]) => {
    if (!mountedRef.current) return;
    SFX.roll();
    const diceVal = rollDice();
    setDice(diceVal);
    setMessage(`${COLOR_NAMES[player]} würfelt ${diceVal}`);

    aiTimeoutRef.current = setTimeout(() => {
      if (!mountedRef.current) return;
      const movable = getMovable(player, diceVal, toks);
      if (movable.length > 0) {
        const pick = movable[Math.floor(Math.random() * movable.length)];
        doMove(player, pick, diceVal, toks);
      } else {
        setMessage(`${COLOR_NAMES[player]} kann nicht ziehen`);
        const next = (player + 1) % 4;
        setCurrentPlayer(next);
        setDice(null);
        if (next === 0) {
          setMessage("Dein Zug — würfle!");
        } else {
          aiTimeoutRef.current = setTimeout(() => aiTurn(next, toks), 700);
        }
      }
    }, 600);
  }, [getMovable, doMove]);

  const handleRoll = useCallback(() => {
    if (currentPlayer !== 0 || dice !== null || rolling || gameOver) return;
    setRolling(true);
    SFX.roll();
    const diceVal = rollDice();
    setTimeout(() => {
      if (!mountedRef.current) return;
      setDice(diceVal);
      setRolling(false);
      const movable = getMovable(0, diceVal, tokens);
      if (movable.length === 0) {
        setMessage(`${diceVal} gewürfelt — kein Zug möglich`);
        aiTimeoutRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          setCurrentPlayer(1);
          setDice(null);
          aiTurn(1, tokens);
        }, 800);
      } else if (movable.length === 1) {
        doMove(0, movable[0], diceVal, tokens);
      } else {
        setSelectableTokens(movable);
        setMessage(`${diceVal} gewürfelt — wähle eine Figur`);
      }
    }, 500);
  }, [currentPlayer, dice, rolling, gameOver, getMovable, tokens, aiTurn, doMove]);

  const handleTokenClick = useCallback((tokenIdx: number) => {
    if (currentPlayer !== 0 || dice === null || !selectableTokens.includes(tokenIdx)) return;
    doMove(0, tokenIdx, dice, tokens);
  }, [currentPlayer, dice, selectableTokens, doMove, tokens]);

  const restart = () => {
    if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
    setTokens(createTokens());
    setCurrentPlayer(0);
    setDice(null);
    setRolling(false);
    setMessage("Würfle zum Starten!");
    setGameOver(false);
    setWinner(null);
    setSelectableTokens([]);
  };

  const getTokenScreenPos = (player: number, token: Token): [number, number] | null => {
    if (token.finished) {
      const fi = tokens[player].filter(t => t.finished).indexOf(token);
      const [c, r] = FINISH_CELLS[player][Math.min(fi, 3)];
      return getCellPx(c, r);
    }
    if (token.home) {
      const hi = tokens[player].filter(t => t.home).indexOf(token);
      const [c, r] = HOME_CELLS[player][Math.min(hi, 3)];
      return getCellPx(c, r);
    }
    if (token.pos >= BOARD_SIZE) {
      const finIdx = token.pos - BOARD_SIZE;
      const [c, r] = FINISH_CELLS[player][Math.min(finIdx, 3)];
      return getCellPx(c, r);
    }
    const absIdx = getAbsPos(player, token.pos) % BOARD_CELLS.length;
    const [c, r] = BOARD_CELLS[absIdx];
    return getCellPx(c, r);
  };

  return (
    <div className="w-full min-h-screen bg-[#050210] flex flex-col items-center">
      <div className="w-full px-3 py-3 flex items-center justify-between">
        <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium active:scale-95">Zurück</button>
        <span className="text-sm font-bold text-white">Mensch ärgere dich nicht</span>
        <span className="px-2 py-1 rounded-lg text-xs font-bold" style={{ color: COLORS[currentPlayer], backgroundColor: COLORS[currentPlayer] + "20" }}>
          {COLOR_NAMES[currentPlayer]}
        </span>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-2">
        <div className="relative" style={{ width: BOARD_PX, height: BOARD_PX }}>
          <svg width={BOARD_PX} height={BOARD_PX} viewBox={`0 0 ${BOARD_PX} ${BOARD_PX}`}>
            <rect x="0" y="0" width={BOARD_PX} height={BOARD_PX} rx="12" fill="#f5e6c8" />

            {HOME_CELLS.map((cells, p) => {
              const minC = Math.min(...cells.map(c => c[0]));
              const minR = Math.min(...cells.map(c => c[1]));
              const maxC = Math.max(...cells.map(c => c[0]));
              const maxR = Math.max(...cells.map(c => c[1]));
              return (
                <rect key={`home-bg-${p}`}
                  x={minC * CELL_SIZE - 4} y={minR * CELL_SIZE - 4}
                  width={(maxC - minC + 1) * CELL_SIZE + 8} height={(maxR - minR + 1) * CELL_SIZE + 8}
                  rx="8" fill={COLORS[p]} opacity="0.15"
                />
              );
            })}

            {HOME_CELLS.map((cells, p) =>
              cells.map(([c, r], i) => {
                const [cx, cy] = getCellPx(c, r);
                return <circle key={`home-${p}-${i}`} cx={cx} cy={cy} r={10} fill="none" stroke={COLORS[p]} strokeWidth="2" opacity="0.5" />;
              })
            )}

            {BOARD_CELLS.map(([c, r], i) => {
              const [cx, cy] = getCellPx(c, r);
              const isStart = [0, 10, 20, 30].includes(i);
              const startPlayer = [0, 10, 20, 30].indexOf(i);
              return (
                <g key={`cell-${i}`}>
                  <circle cx={cx} cy={cy} r={11} fill={isStart ? COLORS[startPlayer] : "#e8d5b0"} stroke="#c4a87a" strokeWidth="1.5" opacity={isStart ? 0.4 : 1} />
                  {isStart && <circle cx={cx} cy={cy} r={11} fill="none" stroke={COLORS[startPlayer]} strokeWidth="2.5" />}
                </g>
              );
            })}

            {FINISH_CELLS.map((cells, p) =>
              cells.map(([c, r], i) => {
                const [cx, cy] = getCellPx(c, r);
                return <circle key={`fin-${p}-${i}`} cx={cx} cy={cy} r={10} fill={COLORS[p]} opacity="0.3" stroke={COLORS[p]} strokeWidth="2" />;
              })
            )}

            <circle cx={5 * CELL_SIZE + CELL_SIZE / 2} cy={5 * CELL_SIZE + CELL_SIZE / 2} r={20} fill="#1a0a3e" stroke="#c4a87a" strokeWidth="2" />
            <text x={5 * CELL_SIZE + CELL_SIZE / 2} y={5 * CELL_SIZE + CELL_SIZE / 2 + 1} textAnchor="middle" dominantBaseline="middle" fill="#fbbf24" fontSize="10" fontWeight="bold">ZIEL</text>
          </svg>

          {tokens.map((playerTokens, p) =>
            playerTokens.map((token, t) => {
              const pos = getTokenScreenPos(p, token);
              if (!pos) return null;
              const [x, y] = pos;
              const isSelectable = p === 0 && selectableTokens.includes(t);
              return (
                <button
                  key={`token-${p}-${t}`}
                  onClick={() => { SFX.tap(); handleTokenClick(t); }}
                  className={`absolute rounded-full border-2 transition-all duration-300 shadow-md ${
                    isSelectable ? "animate-pulse ring-2 ring-white/60 z-20 scale-110" : "z-10"
                  } ${token.finished ? "opacity-40 scale-75" : ""}`}
                  style={{
                    width: 20, height: 20,
                    left: x - 10, top: y - 10,
                    backgroundColor: token.home ? "transparent" : COLORS[p],
                    borderColor: COLORS[p],
                    boxShadow: isSelectable ? `0 0 12px ${COLORS[p]}` : `0 2px 4px rgba(0,0,0,0.3)`,
                  }}
                  disabled={!isSelectable}
                >
                  {token.home && (
                    <div className="w-full h-full rounded-full" style={{ backgroundColor: COLOR_LIGHT[p], opacity: 0.7 }} />
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-4 mt-4">
          <button
            onClick={handleRoll}
            disabled={currentPlayer !== 0 || dice !== null || gameOver}
            className="active:scale-90 transition-transform disabled:opacity-30"
          >
            <DiceFace value={dice} rolling={rolling} />
          </button>
          <div className="text-center">
            <p className="text-sm font-bold" style={{ color: COLORS[currentPlayer] }}>
              {currentPlayer === 0 ? "Dein Zug" : `${COLOR_NAMES[currentPlayer]}`}
            </p>
            <p className="text-white/50 text-xs mt-0.5">{message}</p>
          </div>
        </div>

        <div className="flex gap-3 mt-3">
          {tokens.map((pt, p) => {
            const finished = pt.filter(t => t.finished).length;
            return (
              <div key={p} className="flex items-center gap-1 px-2 py-1 rounded-lg" style={{ backgroundColor: COLORS[p] + "15" }}>
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[p] }} />
                <span className="text-[10px] font-bold" style={{ color: COLORS[p] }}>{finished}/4</span>
              </div>
            );
          })}
        </div>
      </div>

      <GameOverModal
        show={gameOver}
        title={winner === 0 ? "Du gewinnst!" : `${COLOR_NAMES[winner!]} gewinnt!`}
        isWin={winner === 0}
        onRestart={restart}
        onBack={onBack}
      />
    </div>
  );
}
