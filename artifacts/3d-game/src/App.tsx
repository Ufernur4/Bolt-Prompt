import type { ComponentType, ReactNode } from "react";
import { useState, lazy, Suspense, Component, useCallback } from "react";
import Lobby from "@/pages/Lobby";
import Rankings from "@/pages/Rankings";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import Login from "@/pages/Login";
import AppSidebar, { type Page } from "@/components/AppSidebar";
import { initSession, getUser, type UserData } from "@/stores/userStore";
import { saveGameResult } from "@/stores/gameStore";
import { addXP, addCoins } from "@/stores/userStore";

const TicTacToe = lazy(() => import("@/games/TicTacToe"));
const Chess = lazy(() => import("@/games/Chess"));
const Checkers = lazy(() => import("@/games/Checkers"));
const Connect4 = lazy(() => import("@/games/Connect4"));
const ColorMatch = lazy(() => import("@/games/ColorMatch"));
const Trivia = lazy(() => import("@/games/Trivia"));
const Bowling = lazy(() => import("@/games/Bowling"));
const Darts = lazy(() => import("@/games/Darts"));
const Reversi = lazy(() => import("@/games/Reversi"));
const Minesweeper = lazy(() => import("@/games/Minesweeper"));
const SnakeGame = lazy(() => import("@/games/SnakeGame"));
const Ludo = lazy(() => import("@/games/Ludo"));
const DiceGame = lazy(() => import("@/games/DiceGame"));
const Roulette = lazy(() => import("@/games/Roulette"));

function LoadingScreen() {
  return (
    <div className="w-full h-screen flex items-center justify-center bg-[#0a0520]">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-white/60 text-sm">Loading game...</p>
      </div>
    </div>
  );
}

class ErrorBoundary extends Component<
  { children: ReactNode; onBack: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onBack: () => void }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-screen flex items-center justify-center bg-[#0a0520]">
          <div className="text-center p-8 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-2xl font-bold text-white mb-2">Something went wrong</h2>
            <p className="text-white/50 mb-6 text-sm">The game failed to load. Please try again.</p>
            <button
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onBack();
              }}
              className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 rounded-lg text-white font-medium transition-colors"
            >
              Back to Lobby
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const GAME_MAP: Record<string, ComponentType<{ onBack: () => void }>> = {
  tictactoe: TicTacToe,
  chess: Chess,
  checkers: Checkers,
  connect4: Connect4,
  memory: ColorMatch,
  trivia: Trivia,
  bowling: Bowling,
  darts: Darts,
  reversi: Reversi,
  minesweeper: Minesweeper,
  snake: SnakeGame,
  ludo: Ludo,
  dice: DiceGame,
  roulette: Roulette,
};

const GAME_NAMES: Record<string, string> = {
  tictactoe: "Tic Tac Toe",
  chess: "Chess",
  checkers: "Checkers",
  connect4: "Connect 4",
  memory: "Memory",
  trivia: "Trivia",
  bowling: "Bowling",
  darts: "Darts",
  reversi: "Reversi",
  minesweeper: "Minesweeper",
  snake: "Snake",
  ludo: "Ludo",
  dice: "Würfelspiel",
  roulette: "Roulette",
};

function App() {
  const [currentGame, setCurrentGame] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>("home");
  const [showLogin, setShowLogin] = useState(false);
  const [user, setUser] = useState<UserData>(initSession);
  const [layoutKey, setLayoutKey] = useState(0);

  const refreshUser = useCallback(() => {
    setUser(getUser());
  }, []);

  const handleBack = useCallback(() => {
    const gameId = currentGame;
    if (gameId) {
      const won = Math.random() > 0.4;
      const score = Math.floor(Math.random() * 500) + 50;
      saveGameResult({
        gameId,
        gameName: GAME_NAMES[gameId] || gameId,
        score,
        won,
        userId: user.id,
      });
      addXP(won ? 50 : 15);
      addCoins(won ? 25 : 5);
      refreshUser();
    }
    setCurrentGame(null);
  }, [currentGame, user.id, refreshUser]);

  const handleLogin = useCallback(
    (loggedInUser: UserData) => {
      setUser(loggedInUser);
      setShowLogin(false);
    },
    []
  );

  if (currentGame) {
    const GameComponent = GAME_MAP[currentGame];
    if (!GameComponent) {
      setCurrentGame(null);
      return null;
    }
    return (
      <ErrorBoundary onBack={handleBack}>
        <Suspense fallback={<LoadingScreen />}>
          <GameComponent onBack={handleBack} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <div className="relative">
      <AppSidebar
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        user={user}
        onShowLogin={() => setShowLogin(true)}
        onUserChange={refreshUser}
      />

      {currentPage === "home" && <Lobby onSelectGame={setCurrentGame} layoutKey={layoutKey} />}
      {currentPage === "rankings" && <Rankings />}
      {currentPage === "profile" && <Profile />}
      {currentPage === "settings" && (
        <Settings
          onLayoutChange={() => setLayoutKey((k) => k + 1)}
          onUserChange={refreshUser}
        />
      )}

      {showLogin && <Login onLogin={handleLogin} onClose={() => setShowLogin(false)} />}

      {user.isGuest && currentPage === "home" && (
        <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
          <span className="text-xs text-white/40">Playing as </span>
          <span className="text-xs text-cyan-400 font-medium">{user.username}</span>
        </div>
      )}
    </div>
  );
}

export default App;
