import { EyeOff, Flag, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  createConfession,
  fetchUserReactionsForConfession,
  toggleConfessionReaction,
} from '../services/clubService.ts';
import {
  type AnonymousConfession,
  CONFESSION_MOODS,
  type ConfessionMoodTag,
  FIELD_LIMITS,
  formatRelativeHinglish,
  type ReactionType,
  type ReportTargetType,
  type UserPublicProfile,
} from '../types/club.ts';

interface ConfessionsSectionProps {
  confessions: AnonymousConfession[];
  loading: boolean;
  currentUserUid: string | null;
  profile: UserPublicProfile | null;
  onRefresh: () => Promise<void>;
  onOpenAuthModal: () => void;
  onOpenReport: (target: {
    targetType: ReportTargetType;
    targetId: string;
    targetPreview: string;
  }) => void;
  onToast: (msg: string) => void;
}

export function ConfessionsSection({
  confessions,
  loading,
  currentUserUid,
  profile,
  onRefresh,
  onOpenAuthModal,
  onOpenReport,
  onToast,
}: ConfessionsSectionProps) {
  const [moodTag, setMoodTag] = useState<ConfessionMoodTag>('Late Night Overthinking');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [userReactions, setUserReactions] = useState<Record<string, ReactionType[]>>({});
  const [reactingKey, setReactingKey] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUserUid || confessions.length === 0) return;
    let active = true;
    const topConf = confessions.slice(0, 20);
    Promise.all(
      topConf.map(async (conf) => {
        if (userReactions[conf.id]) return null;
        try {
          const r = await fetchUserReactionsForConfession(conf.id, currentUserUid);
          return { id: conf.id, types: r };
        } catch {
          return null;
        }
      }),
    ).then((results) => {
      if (!active) return;
      const next: Record<string, ReactionType[]> = {};
      results.forEach((res) => {
        if (res) next[res.id] = res.types;
      });
      if (Object.keys(next).length > 0) {
        setUserReactions((prev) => ({ ...prev, ...next }));
      }
    });
    return () => {
      active = false;
    };
  }, [currentUserUid, confessions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!currentUserUid || !profile) {
      onOpenAuthModal();
      return;
    }
    if (profile.isBanned) {
      setFormError('Aapka account ban hai. Confession submit nahi kar sakte.');
      return;
    }
    const clean = content.trim();
    if (clean.length < FIELD_LIMITS.CONFESSION_MIN) {
      setFormError('Kam se kam 5 characters ka confession likho!');
      return;
    }
    setSubmitting(true);
    try {
      await createConfession(currentUserUid, moodTag, clean);
      setContent('');
      onToast('Shhh! Aapka anonymous confession secret dabbe mein save ho gaya 🤫');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Confession submit nahi ho paaya.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReact = async (conf: AnonymousConfession, type: ReactionType) => {
    if (!currentUserUid || !profile) {
      onToast('React karne ke liye pehle Register / Login karo 😂');
      onOpenAuthModal();
      return;
    }
    if (profile.isBanned) {
      onToast('Banned accounts react nahi kar sakte.');
      return;
    }
    const key = `${conf.id}_${type}`;
    if (reactingKey === key) return;
    setReactingKey(key);
    try {
      const res = await toggleConfessionReaction(conf.id, currentUserUid, type);
      setUserReactions((prev) => {
        const current = prev[conf.id] ?? [];
        const next = res.added
          ? Array.from(new Set([...current, type]))
          : current.filter((t) => t !== type);
        return { ...prev, [conf.id]: next };
      });
      await onRefresh();
    } catch {
      onToast('Reaction update nahi ho paaya.');
    } finally {
      setReactingKey(null);
    }
  };

  return (
    <section id="confessions-section" className="py-12 sm:py-16 border-t-2 border-[#2E244D]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold text-[#9D4EDD] tracking-wide mb-1">
              Naam Gumnaam Hai 🤫
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              Anonymous Confession Box 🎭
            </h2>
          </div>
          <p className="text-sm text-[#C4B5FD] max-w-md inline-flex items-center gap-2">
            <EyeOff className="w-4 h-4 text-[#FFD166] shrink-0" />
            <span>
              Yahan aapka nickname, photo ya city bilkul show nahi hoga. Bindaas raaz ugal do!
            </span>
          </p>
        </div>

        {/* Confession Composer */}
        <div className="comic-card rounded-2xl p-5 sm:p-6 mb-8">
          {profile ? (
            profile.isBanned ? (
              <p className="text-sm font-semibold text-[#FB7185]">
                🚫 Aapka account ban hai. Confession submit nahi kar sakte.
              </p>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[#FFD166]">
                    Gupt Raaz Daalo (100% Anonymous)
                  </span>
                  <div className="flex items-center gap-2">
                    <label htmlFor="conf-mood" className="text-xs font-semibold text-[#C4B5FD]">
                      Mood:
                    </label>
                    <select
                      id="conf-mood"
                      value={moodTag}
                      onChange={(e) => setMoodTag(e.target.value as ConfessionMoodTag)}
                      className="bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#9D4EDD] rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none"
                    >
                      {CONFESSION_MOODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  maxLength={FIELD_LIMITS.CONFESSION_MAX}
                  rows={3}
                  placeholder="Kisi ko batana mat... maine crush ki 2019 wali photo galti se like kar di 😭"
                  className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#9D4EDD] p-4 text-sm text-white placeholder-[#7C6EA3] outline-none resize-none"
                />

                {formError && <p className="text-xs font-semibold text-[#FB7185]">{formError}</p>}

                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-[#A79BC8] font-mono-tabular">
                    {content.length}/{FIELD_LIMITS.CONFESSION_MAX}
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="comic-btn px-5 py-2.5 rounded-xl bg-[#9D4EDD] text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Chhupa rahe hain...' : 'Anonymous Bhejo 🤫'}
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  Koi embarrassing single confession chhupa rakha hai? 🤫
                </h3>
                <p className="text-xs sm:text-sm text-[#C4B5FD] mt-1">
                  Account verify karke confession daalo—public wall pe aapka naam bilkul gayab
                  rahega!
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="comic-btn px-5 py-2.5 rounded-xl bg-[#9D4EDD] text-white text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Register Karke Confess Karo
              </button>
            </div>
          )}
        </div>

        {/* Confessions Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((s) => (
              <div key={s} className="comic-card rounded-2xl p-6 animate-pulse space-y-3">
                <div className="h-3.5 w-36 bg-[#2E244D] rounded" />
                <div className="h-20 bg-[#241B40] rounded-xl" />
              </div>
            ))}
          </div>
        ) : confessions.length === 0 ? (
          <div className="comic-card rounded-2xl p-8 text-center">
            <div className="text-4xl mb-2">🤐</div>
            <p className="text-sm text-[#C4B5FD]">
              Abhi tak koi confession nahi aaya hai. Sab log itne seedhe hain kya?
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {confessions.map((conf) => {
              const myReacts = userReactions[conf.id] ?? [];
              return (
                <article
                  key={conf.id}
                  className="comic-card rounded-2xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs text-[#A79BC8] flex items-center gap-1.5 truncate">
                        <span className="font-bold text-[#FFD166]">Anonymous Aashiq</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{conf.moodTag}</span>
                      </div>
                      {currentUserUid && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenReport({
                              targetType: 'confession',
                              targetId: conf.id,
                              targetPreview: conf.content.slice(0, 140),
                            })
                          }
                          title="Report Confession"
                          className="p-1.5 rounded-lg text-[#A79BC8] hover:text-[#FFD166] cursor-pointer shrink-0"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <p className="text-sm sm:text-base text-[#F7F4FF] leading-relaxed whitespace-pre-wrap break-words">
                      {conf.content}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#2E244D] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { type: 'like' as const, emoji: '❤️', count: conf.likeCount },
                          { type: 'cry' as const, emoji: '😭', count: conf.cryCount },
                          { type: 'laugh' as const, emoji: '😂', count: conf.laughCount },
                        ] as const
                      ).map((r) => {
                        const isActive = myReacts.includes(r.type);
                        return (
                          <button
                            key={r.type}
                            type="button"
                            disabled={reactingKey === `${conf.id}_${r.type}`}
                            onClick={() => handleReact(conf, r.type)}
                            className={`px-2.5 py-1 rounded-lg border text-xs font-bold font-mono-tabular inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-[#9D4EDD]/25 border-[#9D4EDD] text-white'
                                : 'bg-[#0D0A1A] border-[#2E244D] text-[#D8CCF8] hover:border-[#FF2E93]'
                            }`}
                          >
                            <span>{r.emoji}</span>
                            <span>{r.count}</span>
                          </button>
                        );
                      })}
                    </div>

                    <span className="text-[11px] text-[#A79BC8]">
                      {formatRelativeHinglish(conf.createdAt)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
