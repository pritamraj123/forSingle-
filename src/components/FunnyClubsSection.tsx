import { ArrowRight } from 'lucide-react';
import { type ClubCategoryId, FUNNY_CLUBS, type SinglesPost } from '../types/club.ts';

interface FunnyClubsSectionProps {
  posts: SinglesPost[];
  activeClub: ClubCategoryId | 'all';
  onSelectClub: (clubId: ClubCategoryId) => void;
}

export function FunnyClubsSection({
  posts,
  activeClub,
  onSelectClub,
}: FunnyClubsSectionProps) {
  const countByClub = (clubId: ClubCategoryId) =>
    posts.filter((p) => p.category === clubId).length;

  return (
    <section id="clubs-section" className="py-12 sm:py-16 border-t-2 border-[#2E244D]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold text-[#FF2E93] tracking-wide mb-1">
              Dard Ke Special Addas
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Apna Dard Club Chuno 🎭
            </h2>
          </div>
          <p className="text-sm text-[#C4B5FD] max-w-md">
            Har tarah ke single ke liye ek alag support adda hai. Click karo aur usi club ki
            kahaniyan padho!
          </p>
        </div>

        {/* Asymmetric 5-club comic grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FUNNY_CLUBS.map((club, index) => {
            const isSelected = activeClub === club.id;
            const postCount = countByClub(club.id);
            const spanClass = index === 0 ? 'lg:col-span-2' : '';

            return (
              <button
                key={club.id}
                type="button"
                onClick={() => onSelectClub(club.id)}
                className={`comic-card comic-card-interactive text-left rounded-2xl p-6 flex flex-col justify-between gap-5 cursor-pointer ${spanClass} ${
                  isSelected ? 'border-[#FFD166] ring-2 ring-[#FFD166]/40' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#A79BC8] font-mono-tabular">
                      Club {String(index + 1).padStart(2, '0')} · {postCount}{' '}
                      {postCount === 1 ? 'kissa' : 'kisse'}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white">
                      {club.title}
                    </h3>
                    <p className="text-sm text-[#D8CCF8] leading-relaxed">{club.subtitle}</p>
                  </div>

                  {club.stickerSrc ? (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-xl overflow-hidden border-2 border-[#06040D] bg-[#241B40]">
                      <img
                        src={club.stickerSrc}
                        alt={club.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 shrink-0 rounded-xl border-2 border-[#06040D] bg-[#241B40] flex items-center justify-center text-3xl">
                      {club.emoji}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#2E244D] flex items-center justify-between gap-3">
                  <span className="text-xs italic text-[#FFD166] truncate">
                    &ldquo;{club.vibeLine}&rdquo;
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-white whitespace-nowrap shrink-0">
                    Wall Dekho <ArrowRight className="w-3.5 h-3.5 text-[#FF2E93]" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
