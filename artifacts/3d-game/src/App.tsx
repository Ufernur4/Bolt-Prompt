import type { ComponentType, ReactNode } from "react";
import { useState, lazy, Suspense, Component } from "react";
import Lobby from "@/pages/Lobby";

const MazeRunner = lazy(() => import("@/games/MazeRunner"));
const SpaceShooter = lazy(() => import("@/games/SpaceShooter"));
const StackTower = lazy(() => import("@/games/StackTower"));
const BallDodge = lazy(() => import("@/games/BallDodge"));
const ColorMatch = lazy(() => import("@/games/ColorMatch"));
const PlatformJump = lazy(() => import("@/games/PlatformJump"));
const RacingDrift = lazy(() => import("@/games/RacingDrift"));
const TicTacToe = lazy(() => import("@/games/TicTacToe"));
const Connect4 = lazy(() => import("@/games/Connect4"));
const SnakeGame = lazy(() => import("@/games/SnakeGame"));
const Minesweeper = lazy(() => import("@/games/Minesweeper"));
const Checkers = lazy(() => import("@/games/Checkers"));
const Reversi = lazy(() => import("@/games/Reversi"));
const Darts = lazy(() => import("@/games/Darts"));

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
  maze: MazeRunner,
  space: SpaceShooter,
  stack: StackTower,
  dodge: BallDodge,
  memory: ColorMatch,
  platform: PlatformJump,
  racing: RacingDrift,
  tictactoe: TicTacToe,
  connect4: Connect4,
  snake: SnakeGame,
  minesweeper: Minesweeper,
  checkers: Checkers,
  reversi: Reversi,
  darts: Darts,
};

function App() {
  const [currentGame, setCurrentGame] = useState<string | null>(null);

  const handleBack = () => setCurrentGame(null);

  if (!currentGame) {
    return <Lobby onSelectGame={setCurrentGame} />;
  }

  const GameComponent = GAME_MAP[currentGame];
  if (!GameComponent) {
    return <Lobby onSelectGame={setCurrentGame} />;
  }

  return (
    <ErrorBoundary onBack={handleBack}>
      <Suspense fallback={<LoadingScreen />}>
        <GameComponent onBack={handleBack} />
      </Suspense>
    </ErrorBoundary>
  );
}

export default App;
