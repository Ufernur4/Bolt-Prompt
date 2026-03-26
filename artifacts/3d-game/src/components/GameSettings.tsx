import { useState } from "react";
import { SFX } from "@/lib/sounds";
import { Settings } from "lucide-react";

export interface GameOption {
  key: string;
  label: string;
  type: "select" | "toggle";
  options?: { value: string; label: string }[];
  defaultValue: string | boolean;
}

interface GameSettingsProps {
  options: GameOption[];
  values: Record<string, string | boolean>;
  onChange: (key: string, value: string | boolean) => void;
  compact?: boolean;
}

export function useGameSettings(options: GameOption[]) {
  const defaults: Record<string, string | boolean> = {};
  for (const opt of options) defaults[opt.key] = opt.defaultValue;
  const [values, setValues] = useState(defaults);
  const onChange = (key: string, value: string | boolean) => {
    SFX.tap();
    setValues(prev => ({ ...prev, [key]: value }));
  };
  return { values, onChange, options };
}

export default function GameSettings({ options, values, onChange, compact }: GameSettingsProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => { SFX.click(); setOpen(true); }}
        className="px-3 py-1.5 bg-white/10 backdrop-blur-md rounded-lg text-white text-xs font-medium active:scale-95 transition-transform flex items-center gap-1.5"
      >
        <Settings className="w-3.5 h-3.5" />
        {!compact && "Rules"}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="bg-[#1a0a3e]/95 backdrop-blur-xl rounded-2xl border border-white/10 p-5 mx-4 max-w-xs w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-bold text-white mb-4">Game Rules</h3>
            <div className="space-y-3">
              {options.map(opt => (
                <div key={opt.key}>
                  <label className="text-xs text-white/50 font-medium mb-1 block">{opt.label}</label>
                  {opt.type === "select" && opt.options && (
                    <div className="flex gap-1.5 flex-wrap">
                      {opt.options.map(o => (
                        <button
                          key={o.value}
                          onClick={() => onChange(opt.key, o.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            values[opt.key] === o.value
                              ? "bg-[#00D9FF] text-white"
                              : "bg-white/10 text-white/50 hover:bg-white/15"
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {opt.type === "toggle" && (
                    <button
                      onClick={() => onChange(opt.key, !values[opt.key])}
                      className={`w-10 h-5 rounded-full transition-colors ${values[opt.key] ? "bg-[#00D9FF]" : "bg-white/20"}`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white transition-transform ${values[opt.key] ? "translate-x-5" : "translate-x-0.5"}`} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button onClick={() => setOpen(false)} className="mt-4 w-full py-2 bg-white/10 rounded-lg text-white text-sm font-medium">
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
