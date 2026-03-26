import { useState, useEffect, useRef, useCallback } from "react";
import { ArrowLeft, Play, Pause, SkipBack, SkipForward, Volume2 } from "lucide-react";
import type { StoryData } from "./StoryLibrary";

interface StoryPlayerProps {
  story: StoryData;
  onBack: () => void;
}

export default function StoryPlayer({ story, onBack }: StoryPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [currentWord, setCurrentWord] = useState(0);
  const [selectedVoice, setSelectedVoice] = useState(0);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const mountedRef = useRef(true);
  const words = story.content.split(/\s+/);

  useEffect(() => {
    mountedRef.current = true;
    const loadVoices = () => {
      const v = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith("en"));
      if (v.length > 0) setVoices(v);
    };
    loadVoices();
    speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      mountedRef.current = false;
      speechSynthesis.cancel();
      speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  const startSpeech = useCallback(
    (fromWord: number) => {
      speechSynthesis.cancel();
      const text = words.slice(fromWord).join(" ");
      if (!text) return;

      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = speed;
      if (voices.length > 0) utter.voice = voices[selectedVoice];

      let wordIndex = fromWord;
      utter.onboundary = (e) => {
        if (e.name === "word" && mountedRef.current) {
          wordIndex++;
          setCurrentWord(wordIndex);
          setProgress((wordIndex / words.length) * 100);
        }
      };

      utter.onend = () => {
        if (mountedRef.current) {
          setIsPlaying(false);
          setProgress(100);
        }
      };

      utterRef.current = utter;
      speechSynthesis.speak(utter);
      setIsPlaying(true);
    },
    [words, speed, voices, selectedVoice]
  );

  const handlePlayPause = () => {
    if (isPlaying) {
      speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      startSpeech(currentWord);
    }
  };

  const handleSkipBack = () => {
    const newWord = Math.max(0, currentWord - 20);
    setCurrentWord(newWord);
    setProgress((newWord / words.length) * 100);
    if (isPlaying) {
      startSpeech(newWord);
    }
  };

  const handleSkipForward = () => {
    const newWord = Math.min(words.length - 1, currentWord + 20);
    setCurrentWord(newWord);
    setProgress((newWord / words.length) * 100);
    if (isPlaying) {
      startSpeech(newWord);
    }
  };

  const handleSpeedChange = (s: number) => {
    setSpeed(s);
    if (isPlaying) {
      speechSynthesis.cancel();
      setTimeout(() => startSpeech(currentWord), 50);
    }
  };

  const paragraphs = story.content.split("\n\n");

  return (
    <div className="min-h-screen bg-[#0a0520] flex flex-col">
      <header className="p-3 border-b border-white/5 flex items-center gap-3">
        <button
          onClick={() => { speechSynthesis.cancel(); onBack(); }}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 text-white/60" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-white truncate">{story.title}</div>
          <div className="text-xs text-white/40">{story.category}</div>
        </div>
        <span className="text-2xl">{story.emoji}</span>
      </header>

      <div className="flex-1 overflow-y-auto p-4 pb-44">
        <div className="max-w-lg mx-auto space-y-4">
          {paragraphs.map((p, i) => {
            const pWords = p.split(/\s+/);
            let wordStart = 0;
            for (let j = 0; j < i; j++) {
              wordStart += paragraphs[j].split(/\s+/).length;
            }

            return (
              <p key={i} className="text-sm leading-relaxed text-white/70">
                {pWords.map((word, wi) => {
                  const globalIndex = wordStart + wi;
                  const isHighlighted = globalIndex === currentWord && isPlaying;
                  return (
                    <span
                      key={wi}
                      className={`${isHighlighted ? "text-cyan-400 font-medium" : ""} transition-colors duration-100`}
                    >
                      {word}{" "}
                    </span>
                  );
                })}
              </p>
            );
          })}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-[#0a0520]/95 backdrop-blur-xl border-t border-white/10 p-4">
        <div className="max-w-lg mx-auto">
          <div className="h-1 rounded-full bg-white/10 mb-3 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="flex items-center justify-center gap-4 mb-3">
            <button onClick={handleSkipBack} className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors">
              <SkipBack className="w-4 h-4 text-white/60" />
            </button>
            <button
              onClick={handlePlayPause}
              className="w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center hover:brightness-110 transition-all active:scale-95"
            >
              {isPlaying ? <Pause className="w-6 h-6 text-white" /> : <Play className="w-6 h-6 text-white ml-1" />}
            </button>
            <button onClick={handleSkipForward} className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors">
              <SkipForward className="w-4 h-4 text-white/60" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 mb-2">
            {[0.75, 1, 1.25, 1.5].map((s) => (
              <button
                key={s}
                onClick={() => handleSpeedChange(s)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  speed === s
                    ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                    : "bg-white/5 text-white/40 hover:bg-white/10"
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {voices.length > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Volume2 className="w-3 h-3 text-white/30" />
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(Number(e.target.value))}
                className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-[10px] text-white/60 focus:outline-none"
              >
                {voices.map((v, i) => (
                  <option key={i} value={i} className="bg-[#1a1040]">
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
