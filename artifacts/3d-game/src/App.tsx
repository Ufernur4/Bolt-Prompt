import type { ComponentType, ReactNode } from "react";
import { useState, useRef, useEffect, lazy, Suspense, Component, useCallback } from "react";
import Lobby from "@/pages/Lobby";
import Rankings from "@/pages/Rankings";
import Profile from "@/pages/Profile";
import Settings from "@/pages/Settings";
import Login from "@/pages/Login";
import Shop from "@/pages/Shop";
import BattlePass from "@/pages/BattlePass";
import StoryLibrary from "@/pages/StoryLibrary";
import StoryPlayer from "@/pages/StoryPlayer";
import Analytics from "@/pages/Analytics";
import AppSidebar, { type Page } from "@/components/AppSidebar";
import DailyRewards from "@/components/DailyRewards";
import PremiumModal from "@/components/PremiumModal";
import PartyRoom from "@/components/PartyRoom";
import MultiplayerLobby from "@/pages/MultiplayerLobby";
import OnlineTicTacToe from "@/games/OnlineTicTacToe";
import OnlineConnect4 from "@/games/OnlineConnect4";
import type { GameId as OnlineGameId } from "@/stores/multiplayerStore";
import { initSession, getUser, type UserData } from "@/stores/userStore";
import { saveGameResult } from "@/stores/gameStore";
import { addXP, addCoins } from "@/stores/userStore";
import { updateChallengeProgress, resetStreakProgress } from "@/stores/dailyStore";
import { addBattlePassXP } from "@/stores/battlePassStore";
import { getSettings, applyAccessibilitySettings, getColorblindFilterClass } from "@/stores/settingsStore";
import type { StoryData } from "@/pages/StoryLibrary";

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
    <div className="w-full h-screen flex items-center justify-center bg-[#050210]">
      <div className="text-center">
        <div className="w-12 h-12 border-2 border-[#00D9FF] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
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
        <div className="w-full h-screen flex items-center justify-center bg-[#050210]">
          <div className="text-center p-8 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10">
            <h2 className="text-2xl font-bold text-white mb-2">Something went wrong</h2>
            <p className="text-white/50 mb-6 text-sm">The game failed to load. Please try again.</p>
            <button
              onClick={() => {
                this.setState({ hasError: false });
                this.props.onBack();
              }}
              className="px-6 py-2.5 bg-[#00D9FF] hover:brightness-110 rounded-lg text-white font-medium transition-colors"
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
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [showPremium, setShowPremium] = useState(false);
  const [showPartyRoom, setShowPartyRoom] = useState(false);
  const [showMultiplayer, setShowMultiplayer] = useState(false);
  const [onlineGame, setOnlineGame] = useState<OnlineGameId | null>(null);
  const [user, setUser] = useState<UserData>(initSession);
  const [layoutKey, setLayoutKey] = useState(0);
  const [activeStory, setActiveStory] = useState<StoryData | null>(null);
  const winStreakRef = useRef(0);
  const [cbClass, setCbClass] = useState("");

  const refreshCbClass = useCallback(() => {
    const settings = getSettings();
    setCbClass(getColorblindFilterClass(settings.colorblindMode));
  }, []);

  useEffect(() => {
    const settings = getSettings();
    applyAccessibilitySettings(settings);
    setCbClass(getColorblindFilterClass(settings.colorblindMode));
  }, []);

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
      updateChallengeProgress("games", 1, gameId);
      if (won) {
        updateChallengeProgress("wins", 1, gameId);
        winStreakRef.current++;
        updateChallengeProgress("streak", winStreakRef.current);
      } else {
        winStreakRef.current = 0;
        resetStreakProgress();
      }
      updateChallengeProgress("score", score, gameId);
      addBattlePassXP(won ? 100 : 30);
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

  const svgFilters = (
    <svg className="absolute w-0 h-0" aria-hidden="true">
      <defs>
        <filter id="protanopia-filter">
          <feColorMatrix type="matrix" values="0.567,0.433,0,0,0 0.558,0.442,0,0,0 0,0.242,0.758,0,0 0,0,0,1,0" />
        </filter>
        <filter id="deuteranopia-filter">
          <feColorMatrix type="matrix" values="0.625,0.375,0,0,0 0.7,0.3,0,0,0 0,0.3,0.7,0,0 0,0,0,1,0" />
        </filter>
        <filter id="tritanopia-filter">
          <feColorMatrix type="matrix" values="0.95,0.05,0,0,0 0,0.433,0.567,0,0 0,0.475,0.525,0,0 0,0,0,1,0" />
        </filter>
      </defs>
    </svg>
  );

  if (currentGame) {
    const GameComponent = GAME_MAP[currentGame];
    if (!GameComponent) {
      setCurrentGame(null);
      return null;
    }
    return (
      <>
        {svgFilters}
        <ErrorBoundary onBack={handleBack}>
          <Suspense fallback={<LoadingScreen />}>
            <GameComponent onBack={handleBack} />
          </Suspense>
        </ErrorBoundary>
      </>
    );
  }

  if (onlineGame) {
    const handleOnlineBack = () => { setOnlineGame(null); setShowMultiplayer(false); setCurrentPage("home"); };
    if (onlineGame === "tictactoe") return <OnlineTicTacToe onBack={handleOnlineBack} />;
    if (onlineGame === "connect4") return <OnlineConnect4 onBack={handleOnlineBack} />;
    return <OnlineTicTacToe onBack={handleOnlineBack} />;
  }

  if (showMultiplayer) {
    return (
      <MultiplayerLobby
        onStartGame={(gameId) => setOnlineGame(gameId)}
        onBack={() => { setShowMultiplayer(false); setCurrentPage("home"); }}
      />
    );
  }

  if (activeStory) {
    return (
      <>
        {svgFilters}
        <StoryPlayer story={activeStory} onBack={() => setActiveStory(null)} />
      </>
    );
  }

  return (
    <div className={`relative ${cbClass}`}>
      {svgFilters}
      <AppSidebar
        currentPage={currentPage}
        onNavigate={(page) => {
          if (page === "party") {
            setShowPartyRoom(true);
          } else if (page === "multiplayer") {
            setShowMultiplayer(true);
          } else {
            setCurrentPage(page);
          }
        }}
        user={user}
        onShowLogin={() => setShowLogin(true)}
        onUserChange={refreshUser}
        onPremiumClick={() => setShowPremium(true)}
      />

      {currentPage === "home" && (
        <Lobby
          onSelectGame={setCurrentGame}
          layoutKey={layoutKey}
          onShowDailyReward={() => setShowDailyReward(true)}
          onUserChange={refreshUser}
        />
      )}
      {currentPage === "rankings" && <Rankings />}
      {currentPage === "profile" && <Profile />}
      {currentPage === "shop" && <Shop onUserChange={refreshUser} />}
      {currentPage === "battlepass" && <BattlePass onUserChange={refreshUser} />}
      {currentPage === "stories" && <StoryLibrary onSelectStory={setActiveStory} />}
      {currentPage === "analytics" && <Analytics />}
      {currentPage === "settings" && (
        <Settings
          onLayoutChange={() => { setLayoutKey((k) => k + 1); refreshCbClass(); }}
          onUserChange={refreshUser}
        />
      )}

      {showLogin && <Login onLogin={handleLogin} onClose={() => setShowLogin(false)} />}

      {showDailyReward && (
        <DailyRewards
          onClose={() => setShowDailyReward(false)}
          onUserChange={refreshUser}
        />
      )}

      {showPremium && (
        <PremiumModal
          onClose={() => setShowPremium(false)}
          onUserChange={refreshUser}
        />
      )}

      {showPartyRoom && (
        <PartyRoom
          onClose={() => setShowPartyRoom(false)}
          onStartGame={(gameId) => { setShowPartyRoom(false); setCurrentGame(gameId); }}
        />
      )}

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
