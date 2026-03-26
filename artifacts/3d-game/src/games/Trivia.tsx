import { useState, useCallback, useEffect, useRef } from "react";
import { SFX } from "@/lib/sounds";
import GameOverModal from "@/components/GameOverModal";

interface Question { q: string; options: string[]; answer: number; category: string; }

const QUESTIONS: Question[] = [
  { q: "What planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], answer: 1, category: "Science" },
  { q: "Who painted the Mona Lisa?", options: ["Picasso", "Van Gogh", "Da Vinci", "Michelangelo"], answer: 2, category: "Art" },
  { q: "What is the capital of Japan?", options: ["Seoul", "Beijing", "Tokyo", "Bangkok"], answer: 2, category: "Geography" },
  { q: "In what year did World War II end?", options: ["1943", "1944", "1945", "1946"], answer: 2, category: "History" },
  { q: "What is the largest ocean on Earth?", options: ["Atlantic", "Indian", "Arctic", "Pacific"], answer: 3, category: "Geography" },
  { q: "Which element has the symbol 'O'?", options: ["Gold", "Oxygen", "Iron", "Osmium"], answer: 1, category: "Science" },
  { q: "Who wrote 'Romeo and Juliet'?", options: ["Dickens", "Shakespeare", "Austen", "Twain"], answer: 1, category: "Literature" },
  { q: "What is the square root of 144?", options: ["10", "11", "12", "13"], answer: 2, category: "Math" },
  { q: "Which country is home to the kangaroo?", options: ["New Zealand", "South Africa", "Australia", "India"], answer: 2, category: "Geography" },
  { q: "What is the hardest natural substance?", options: ["Gold", "Iron", "Diamond", "Platinum"], answer: 2, category: "Science" },
  { q: "Who discovered gravity?", options: ["Einstein", "Newton", "Galileo", "Hawking"], answer: 1, category: "Science" },
  { q: "What is the longest river in the world?", options: ["Amazon", "Nile", "Yangtze", "Mississippi"], answer: 1, category: "Geography" },
  { q: "How many continents are there?", options: ["5", "6", "7", "8"], answer: 2, category: "Geography" },
  { q: "What gas do plants absorb?", options: ["Oxygen", "Nitrogen", "Carbon Dioxide", "Hydrogen"], answer: 2, category: "Science" },
  { q: "Who was the first person on the Moon?", options: ["Buzz Aldrin", "Neil Armstrong", "John Glenn", "Yuri Gagarin"], answer: 1, category: "History" },
  { q: "What is the chemical formula for water?", options: ["CO2", "H2O", "NaCl", "O2"], answer: 1, category: "Science" },
  { q: "In which sport is a shuttlecock used?", options: ["Tennis", "Badminton", "Squash", "Cricket"], answer: 1, category: "Sports" },
  { q: "What is the smallest country in the world?", options: ["Monaco", "Vatican City", "San Marino", "Liechtenstein"], answer: 1, category: "Geography" },
  { q: "How many legs does a spider have?", options: ["6", "8", "10", "12"], answer: 1, category: "Science" },
  { q: "What year was the iPhone first released?", options: ["2005", "2006", "2007", "2008"], answer: 2, category: "Technology" },
];

function shuffleQuestions(): Question[] {
  return [...QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 10);
}

export default function Trivia({ onBack }: { onBack: () => void }) {
  const [questions, setQuestions] = useState<Question[]>(() => shuffleQuestions());
  const [current, setCurrent] = useState(0);
  const [score, setScore] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [gameOver, setGameOver] = useState(false);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const q = questions[current];

  useEffect(() => {
    if (gameOver || selected !== null) return;
    setTimeLeft(15);
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current); SFX.wrong(); setSelected(-1); setTimeout(() => nextQuestion(), 1500); return 0; }
        if (t <= 5) SFX.tickWarning();
        else SFX.tick();
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [current, gameOver, selected]);

  const nextQuestion = useCallback(() => {
    if (current >= 9) { setGameOver(true); return; }
    setCurrent(c => c + 1);
    setSelected(null);
  }, [current]);

  const handleAnswer = useCallback((idx: number) => {
    if (selected !== null || gameOver) return;
    clearInterval(timerRef.current);
    SFX.tap();
    setSelected(idx);
    if (idx === q.answer) {
      const bonus = Math.max(1, timeLeft);
      setScore(s => s + 10 + bonus);
      const newStreak = streak + 1;
      setStreak(newStreak);
      if (newStreak > bestStreak) setBestStreak(newStreak);
      if (newStreak >= 3) SFX.streak();
      else SFX.correct();
    } else {
      SFX.wrong();
      setStreak(0);
    }
    setTimeout(() => nextQuestion(), 1500);
  }, [selected, gameOver, q, timeLeft, nextQuestion, streak, bestStreak]);

  const restart = () => { setQuestions(shuffleQuestions()); setCurrent(0); setScore(0); setSelected(null); setStreak(0); setBestStreak(0); setGameOver(false); };

  const optionColors = ["bg-blue-600", "bg-red-600", "bg-green-600", "bg-amber-600"];

  return (
    <div className="w-full min-h-screen bg-[#050210] flex flex-col">
      <div className="px-3 py-3 flex items-center justify-between">
        <button onClick={onBack} className="px-3 py-1.5 bg-white/10 rounded-lg text-white text-xs font-medium active:scale-95 transition-transform">Back</button>
        <div className="flex gap-2">
          <span className="px-2 py-1 bg-white/10 rounded-lg text-[#00D9FF] text-xs font-bold">{score} pts</span>
          {streak >= 2 && (
            <span className={`px-2 py-1 bg-amber-500/20 rounded-lg text-amber-400 text-xs font-bold ${streak >= 3 ? "animate-streak-glow" : ""}`}>
              🔥 {streak}x streak
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center max-w-lg mx-auto w-full px-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="text-xs text-white/40 font-medium">{current + 1}/10</span>
          <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-[#00D9FF] to-[#8b5cf6] transition-all" style={{ width: `${(current + 1) * 10}%` }} />
          </div>
          <span className="text-xs text-white/40">{q.category}</span>
        </div>

        <div className={`w-12 h-12 rounded-full border-2 ${timeLeft <= 5 ? "border-red-500 animate-pulse" : "border-[#00D9FF]"} flex items-center justify-center mx-auto mb-4`}>
          <span className={`text-lg font-bold ${timeLeft <= 5 ? "text-red-400" : "text-[#00D9FF]"}`}>{timeLeft}</span>
        </div>

        <h2 className="text-lg sm:text-xl font-bold text-white text-center mb-6 leading-snug">{q.q}</h2>

        <div className="grid grid-cols-1 gap-2.5">
          {q.options.map((opt, i) => {
            const isCorrect = i === q.answer;
            const isChosen = selected === i;
            const showResult = selected !== null;
            let bg = `${optionColors[i]}/20 border-white/10`;
            if (showResult && isCorrect) bg = "bg-green-500/30 border-green-400/50";
            else if (showResult && isChosen && !isCorrect) bg = "bg-red-500/30 border-red-400/50";
            return (
              <button key={i} onClick={() => handleAnswer(i)} disabled={selected !== null}
                className={`w-full p-3 rounded-xl border text-left text-sm font-medium text-white transition-all active:scale-[0.98] ${showResult ? bg : `${optionColors[i]}/20 border-white/10 hover:border-white/30`}`}
              >
                <span className="opacity-50 mr-2">{String.fromCharCode(65 + i)}.</span>
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      <GameOverModal
        show={gameOver}
        title="Quiz Complete!"
        isWin={score >= 100}
        score={score}
        scoreLabel="points"
        onRestart={restart}
        onBack={onBack}
        extraContent={
          <p className="text-white/40 text-sm mb-1">Best streak: 🔥 {bestStreak}x</p>
        }
      />
    </div>
  );
}
