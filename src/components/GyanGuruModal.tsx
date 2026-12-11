import { useState } from 'react';
import { Bot, Send, Sparkles, X, RotateCw, Lightbulb, Flame } from 'lucide-react';
import { askGyanGuru } from '../utils/gemini.ts';
import { lofiAudio } from '../utils/audio.ts';

interface GyanGuruModalProps {
  initialQuery?: string;
  userName?: string;
  onClose: () => void;
}

interface ChatTurn {
  sender: 'user' | 'guru';
  text: string;
}

export default function GyanGuruModal({ initialQuery = '', userName = 'Aspirant', onClose }: GyanGuruModalProps) {
  const [input, setInput] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      sender: 'guru',
      text: `Namaste ${userName}! Main hu SagaBWX Study Mentor Bot (pre-set offline guide). JEE Mains 2027 ki revision strategy ya tips poocho! Selection pakka karenge! 🔥`,
    },
    ...(initialQuery
      ? [
          {
            sender: 'user' as const,
            text: initialQuery,
          },
        ]
      : []),
  ]);

  const handleSend = async (queryToSend?: string) => {
    const q = (queryToSend || input).trim();
    if (!q || loading) return;

    lofiAudio.playCoinSound();
    if (!queryToSend) {
      setMessages((prev) => [...prev, { sender: 'user', text: q }]);
      setInput('');
    }

    setLoading(true);
    try {
      const response = await askGyanGuru(q);
      setMessages((prev) => [...prev, { sender: 'guru', text: response }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'guru',
          text: 'Bachhon, pehle high-weightage chapters cover karo! Modern Physics, Vector-3D aur Coordination Compounds ko pehle master karlo!',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'Konsa chapter pehle karein?',
    '60-Day Physics revision roadmap',
    'How to avoid negative marking in JEE?',
    'Formula revision trick for Organic Chemistry',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-lg pwx-glass-card rounded-3xl p-6 border border-cyan-500/40 shadow-2xl flex flex-col h-[560px] relative">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#142642]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-slate-950 font-black shadow-md shadow-cyan-500/30">
              <Bot className="w-5 h-5 fill-slate-950" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                <span>SagaBWX Study Mentor Bot</span>
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-cyan-950 text-cyan-400 border border-cyan-500/40">
                  SCRIPTED
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">Pre-set Offline Strategy Guide ($0)</p>
            </div>
          </div>

          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Prompts */}
        <div className="py-2 flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] no-scrollbar">
          {quickPrompts.map((p) => (
            <button
              key={p}
              onClick={() => {
                setMessages((prev) => [...prev, { sender: 'user', text: p }]);
                handleSend(p);
              }}
              className="px-2.5 py-1 rounded-full bg-[#081426] hover:bg-[#112544] text-cyan-300 font-medium border border-[#172d4c] whitespace-nowrap transition-colors cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Message Stream */}
        <div className="flex-1 overflow-y-auto space-y-3 p-1 pr-2">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-2.5 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.sender === 'guru' && (
                <div className="w-7 h-7 rounded-lg bg-cyan-950 text-cyan-400 border border-cyan-500/30 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`p-3 rounded-2xl text-xs leading-relaxed max-w-[85%] whitespace-pre-line ${
                  m.sender === 'user'
                    ? 'bg-cyan-500 text-slate-950 font-bold rounded-tr-xs'
                    : 'bg-[#091527] text-slate-200 border border-[#162e4e] rounded-tl-xs'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold p-2">
              <RotateCw className="w-3.5 h-3.5 animate-spin" />
              <span>Gyan Guru is thinking...</span>
            </div>
          )}
        </div>

        {/* Input bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="pt-3 border-t border-[#142642] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Gyan Guru about chapters, formulas, strategy..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-[#071120] border border-[#182e4e] text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="w-9 h-9 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 flex items-center justify-center transition-all cursor-pointer shrink-0 shadow-md shadow-cyan-500/30"
          >
            <Send className="w-4 h-4 fill-slate-950" />
          </button>
        </form>
      </div>
    </div>
  );
}
