import { Copy, Check, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { DAILY_FUNNY_QUOTES, type GlobalStats } from '../types/club.ts';

interface HeroSectionProps {
  stats: GlobalStats;
  isRegistered: boolean;
  onPrimaryCta: () => void;
  onJumpToWall: () => void;
  onToast: (msg: string) => void;
}

export function HeroSection({
  stats,
  isRegistered,
  onPrimaryCta,
  onJumpToWall,
  onToast,
}: HeroSectionProps) {
  const [quoteIdx, setQuoteIdx] = useState(() =>
    Math.floor(Math.random() * DAILY_FUNNY_QUOTES.length),
  );
  const [copied, setCopied] = useState(false);

  const currentQuote = DAILY_FUNNY_QUOTES[quoteIdx];

  const handleNextQuote = () => {
    setQuoteIdx((prev) => (prev + 1) % DAILY_FUNNY_QUOTES.length);
  };

  const handleCopyQuote = async () => {
    const text = `"${currentQuote.quote}" — ${currentQuote.author} | Hey Bhagwan, Utha Le 😂`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onToast('Quote copy ho gaya! WhatsApp status pe chipka do 😂');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast('Copy karne mein dikkat aayi, manually select kar lo!');
    }
  };

  const statItems = [
    {
      label: 'Total Singles Registered',
      value: stats.totalSingles,
      accent: 'text-[#FFD166]',
    },
    {
      label: 'Boys in Pain 💔',
      value: stats.boysInPain,
      accent: 'text-[#FF2E93]',
    },
    {
      label: 'Girls in Pain 😭',
      value: stats.girlsInPain,
      accent: 'text-[#C084FC]',
    },
    {
      label: 'Waiting for True Love 🥀',
      value: stats.waitingForLove,
      accent: 'text-[#38BDF8]',
    },
  ];

  return (
    <section className="relative overflow-hidden pt-8 pb-12 sm:pt-12 sm:pb-16 halftone-bg">
      {/* Subtle Neon Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#9D4EDD]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-20 -right-24 w-96 h-96 rounded-full bg-[#FF2E93]/15 blur-3xl"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        {/* 2-Column Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <p className="text-sm sm:text-base font-bold text-[#FFD166] tracking-wide">
              &ldquo;Single hain, dukhi hain, par zinda hain!&rdquo; 🤣
            </p>

            <h1
              className="font-extrabold tracking-tight text-white leading-[1.05] text-balance"
              style={{ fontSize: 'clamp(2.5rem, 5vw, 4.25rem)' }}
            >
              HEY BHAGWAN, UTHA LE! 😭
            </h1>

            <p className="text-lg sm:text-xl text-[#D8CCF8] max-w-xl leading-relaxed">
              Welcome to the official adda of India&apos;s dukhi singles. Apna dard baanto, memes
              pelo, aur dusron ke seen-zone kisse padh ke dil halka karo.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onPrimaryCta}
                className="comic-btn px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#FF2E93] to-[#9D4EDD] text-white font-extrabold text-sm sm:text-base whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isRegistered ? 'APNA DARD POST KARO ✍️' : 'REGISTER KARO, DUKH BAANTO 😂'}
              </button>

              <button
                type="button"
                onClick={onJumpToWall}
                className="comic-btn px-5 py-3.5 rounded-xl bg-[#18122B] text-[#F7F4FF] hover:text-[#FFD166] font-bold text-sm sm:text-base whitespace-nowrap shrink-0 cursor-pointer"
              >
                Singles Wall Dekho 👇
              </button>
            </div>

            <p className="text-xs text-[#A79BC8]">
              18+ comedy &amp; meme community only · Zero spam · Full privacy guaranteed
            </p>
          </div>

          {/* Right Column: Desi Comic Rooftop Visual + Floating Stickers */}
          <div className="lg:col-span-5 relative flex items-stretch">
            <div className="comic-card rounded-2xl overflow-hidden w-full min-h-[280px] relative flex flex-col justify-end bg-[#18122B]">
              <img
                src="/src/assets/images/hero_desi_comic_rooftop_1797260649468.jpg"
                alt="Dramatic Desi single sitting on rooftop with chai under neon sky"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:absolute lg:inset-0"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="bg-gradient-to-t from-[#0D0A1A]/95 via-[#0D0A1A]/45 to-transparent p-5 relative z-10">
                <p className="text-xs font-bold text-[#FFD166]">Raat 2 Baje Ka Scene</p>
                <p className="text-sm font-semibold text-white">
                  &ldquo;Seen karke chhod diya... ab bas cutting chai hi sahara hai.&rdquo;
                </p>
              </div>
            </div>

            {/* Floating Comic Stickers */}
            <div
              aria-hidden="true"
              className="animate-sticker-float hidden sm:flex absolute -top-4 -right-3 w-14 h-14 rounded-2xl bg-[#18122B] border-2 border-[#FFD166] shadow-[3px_3px_0px_#06040D] items-center justify-center text-2xl z-20"
            >
              💔
            </div>
            <div
              aria-hidden="true"
              className="animate-sticker-float hidden sm:flex absolute -bottom-4 -left-3 w-14 h-14 rounded-2xl bg-[#18122B] border-2 border-[#FF2E93] shadow-[3px_3px_0px_#06040D] items-center justify-center text-2xl z-20"
              style={{ animationDelay: '1.5s' }}
            >
              😭
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Funny Live Stats Strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statItems.map((item) => (
            <div key={item.label} className="comic-card rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs sm:text-sm font-semibold text-[#C4B5FD]">{item.label}</span>
              <span className={`font-mono-tabular text-3xl sm:text-4xl font-bold mt-2 ${item.accent}`}>
                {item.value.toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>

        {/* Daily Funny Quotes Comic Strip */}
        <div className="mt-8 comic-card rounded-2xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-bold text-[#FFD166] tracking-wide">
              Aaj Ka Gyaan · Daily Funny Quote
            </div>
            <blockquote className="text-xl sm:text-2xl font-bold text-white leading-snug">
              &ldquo;{currentQuote.quote}&rdquo;
            </blockquote>
            <p className="text-xs sm:text-sm text-[#A79BC8]">— {currentQuote.author}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleNextQuote}
              className="comic-btn px-4 py-2.5 rounded-xl bg-[#241B40] hover:bg-[#2E244D] text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#FFD166]" />
              Naya Quote Laao 🎲
            </button>

            <button
              type="button"
              onClick={handleCopyQuote}
              className="comic-btn px-4 py-2.5 rounded-xl bg-[#FFD166] text-[#0D0A1A] text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy Karo 📋'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
