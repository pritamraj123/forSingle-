import { Flag, MessageCircle, Send, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  addComment,
  createPost,
  deleteComment,
  deleteOwnPost,
  fetchComments,
  fetchUserReactionsForPost,
  togglePostReaction,
} from '../services/clubService.ts';
import {
  type ClubCategoryId,
  FIELD_LIMITS,
  formatRelativeHinglish,
  FUNNY_CLUBS,
  getClubInfo,
  type PostComment,
  type ReactionType,
  type ReportTargetType,
  type SinglesPost,
  type UserPublicProfile,
} from '../types/club.ts';
import { MemeAvatarBadge } from './MemeAvatarBadge.tsx';

interface SinglesWallProps {
  posts: SinglesPost[];
  loading: boolean;
  selectedClub: ClubCategoryId | 'all';
  onSelectClub: (club: ClubCategoryId | 'all') => void;
  currentUserUid: string | null;
  profile: UserPublicProfile | null;
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
  onOpenAuthModal: () => void;
  onOpenReport: (target: {
    targetType: ReportTargetType;
    targetId: string;
    parentPostId?: string;
    targetPreview: string;
  }) => void;
  onToast: (msg: string) => void;
}

export function SinglesWall({
  posts,
  loading,
  selectedClub,
  onSelectClub,
  currentUserUid,
  profile,
  isAdmin,
  onRefresh,
  onOpenAuthModal,
  onOpenReport,
  onToast,
}: SinglesWallProps) {
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest');
  const [composerCategory, setComposerCategory] = useState<ClubCategoryId>('boys_dard');
  const [composerText, setComposerText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Track expanded comments and loaded comments per post
  const [openCommentsFor, setOpenCommentsFor] = useState<Record<string, boolean>>({});
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostComment[]>>({});
  const [loadingCommentsFor, setLoadingCommentsFor] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [postingCommentFor, setPostingCommentFor] = useState<Record<string, boolean>>({});

  // Track user's reactions per post
  const [userReactions, setUserReactions] = useState<Record<string, ReactionType[]>>({});
  const [reactingKey, setReactingKey] = useState<string | null>(null);

  useEffect(() => {
    if (selectedClub !== 'all') {
      setComposerCategory(selectedClub);
    }
  }, [selectedClub]);

  const filteredPosts = useMemo(() => {
    const base =
      selectedClub === 'all' ? posts : posts.filter((p) => p.category === selectedClub);
    if (sortBy === 'popular') {
      return [...base].sort((a, b) => b.popularityScore - a.popularityScore);
    }
    return base;
  }, [posts, selectedClub, sortBy]);

  // Load user's reactions for visible posts when signed in
  useEffect(() => {
    if (!currentUserUid || filteredPosts.length === 0) return;
    let active = true;
    const topPosts = filteredPosts.slice(0, 20);
    Promise.all(
      topPosts.map(async (post) => {
        if (userReactions[post.id]) return null;
        try {
          const r = await fetchUserReactionsForPost(post.id, currentUserUid);
          return { postId: post.id, types: r };
        } catch {
          return null;
        }
      }),
    ).then((results) => {
      if (!active) return;
      const next: Record<string, ReactionType[]> = {};
      results.forEach((res) => {
        if (res) next[res.postId] = res.types;
      });
      if (Object.keys(next).length > 0) {
        setUserReactions((prev) => ({ ...prev, ...next }));
      }
    });
    return () => {
      active = false;
    };
  }, [currentUserUid, filteredPosts]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!profile) {
      onOpenAuthModal();
      return;
    }
    if (profile.isBanned) {
      setFormError('Aapka account ban hai. Aap naya post nahi daal sakte.');
      return;
    }
    const clean = composerText.trim();
    if (clean.length < FIELD_LIMITS.POST_MIN) {
      setFormError('Kam se kam 5 characters ka dard toh likho yaar!');
      return;
    }
    setSubmitting(true);
    try {
      await createPost(profile, composerCategory, clean);
      setComposerText('');
      onToast('Wah! Aapka dard Singles Wall pe chhap gaya 😂');
      await onRefresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Post submit nahi ho paaya.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReaction = async (post: SinglesPost, type: ReactionType) => {
    if (!currentUserUid || !profile) {
      onToast('Reaction dene ke liye pehle Register / Login karo 😂');
      onOpenAuthModal();
      return;
    }
    if (profile.isBanned) {
      onToast('Banned accounts react nahi kar sakte.');
      return;
    }
    const key = `${post.id}_${type}`;
    if (reactingKey === key) return;
    setReactingKey(key);
    try {
      const res = await togglePostReaction(post.id, currentUserUid, type);
      setUserReactions((prev) => {
        const current = prev[post.id] ?? [];
        const next = res.added
          ? Array.from(new Set([...current, type]))
          : current.filter((t) => t !== type);
        return { ...prev, [post.id]: next };
      });
      await onRefresh();
    } catch {
      onToast('Reaction update nahi ho paaya, dobara try karo.');
    } finally {
      setReactingKey(null);
    }
  };

  const handleToggleComments = async (postId: string) => {
    const nextOpen = !openCommentsFor[postId];
    setOpenCommentsFor((prev) => ({ ...prev, [postId]: nextOpen }));
    if (nextOpen && !commentsByPost[postId]) {
      setLoadingCommentsFor((prev) => ({ ...prev, [postId]: true }));
      try {
        const loaded = await fetchComments(postId);
        setCommentsByPost((prev) => ({ ...prev, [postId]: loaded }));
      } catch {
        onToast('Comments load nahi ho paaye.');
      } finally {
        setLoadingCommentsFor((prev) => ({ ...prev, [postId]: false }));
      }
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!profile) {
      onOpenAuthModal();
      return;
    }
    if (profile.isBanned) {
      onToast('Banned accounts comment nahi kar sakte.');
      return;
    }
    const text = (commentInputs[postId] ?? '').trim();
    if (!text) return;

    setPostingCommentFor((prev) => ({ ...prev, [postId]: true }));
    try {
      await addComment(postId, profile, text);
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      const loaded = await fetchComments(postId);
      setCommentsByPost((prev) => ({ ...prev, [postId]: loaded }));
      await onRefresh();
    } catch {
      onToast('Comment post nahi ho paaya.');
    } finally {
      setPostingCommentFor((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    try {
      await deleteComment(postId, commentId);
      const loaded = await fetchComments(postId);
      setCommentsByPost((prev) => ({ ...prev, [postId]: loaded }));
      onToast('Comment delete ho gaya.');
      await onRefresh();
    } catch {
      onToast('Comment delete nahi ho paaya.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await deleteOwnPost(postId);
      onToast('Post delete kar diya gaya.');
      await onRefresh();
    } catch {
      onToast('Post delete karne mein dikkat aayi.');
    }
  };

  return (
    <section id="singles-wall" className="py-12 sm:py-16 border-t-2 border-[#2E244D]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Header & Sort Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-bold text-[#FFD166] tracking-wide mb-1">
              Public Dukh-Dard Feed
            </p>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              Singles Wall 😭
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#18122B] border-2 border-[#2E244D] self-start">
            <button
              type="button"
              onClick={() => setSortBy('latest')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                sortBy === 'latest'
                  ? 'bg-[#FF2E93] text-white'
                  : 'text-[#C4B5FD] hover:text-white'
              }`}
            >
              Latest 🕒
            </button>
            <button
              type="button"
              onClick={() => setSortBy('popular')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                sortBy === 'popular'
                  ? 'bg-[#FF2E93] text-white'
                  : 'text-[#C4B5FD] hover:text-white'
              }`}
            >
              Most Popular 🔥
            </button>
          </div>
        </div>

        {/* Interactive Club Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8">
          <button
            type="button"
            onClick={() => onSelectClub('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold border-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              selectedClub === 'all'
                ? 'bg-[#FFD166] text-[#0D0A1A] border-[#06040D]'
                : 'bg-[#18122B] text-[#C4B5FD] border-[#2E244D] hover:border-[#FF2E93]'
            }`}
          >
            Sabhi Clubs ({posts.length})
          </button>
          {FUNNY_CLUBS.map((club) => (
            <button
              key={club.id}
              type="button"
              onClick={() => onSelectClub(club.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                selectedClub === club.id
                  ? 'bg-[#FFD166] text-[#0D0A1A] border-[#06040D]'
                  : 'bg-[#18122B] text-[#C4B5FD] border-[#2E244D] hover:border-[#FF2E93]'
              }`}
            >
              {club.title}
            </button>
          ))}
        </div>

        {/* Post Composer */}
        <div className="comic-card rounded-2xl p-5 sm:p-6 mb-8">
          {profile ? (
            profile.isBanned ? (
              <div className="text-sm text-[#FB7185] font-semibold">
                🚫 Aapka account admin ne ban kar diya hai. Aap wall pe post nahi daal sakte.
              </div>
            ) : (
              <form onSubmit={handleCreatePost} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <MemeAvatarBadge avatarId={profile.avatarId} size="sm" />
                    <div className="text-sm">
                      <span className="font-bold text-white">{profile.nickname}</span>
                      <span className="text-[#A79BC8]"> · {profile.city}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor="post-club" className="text-xs font-semibold text-[#C4B5FD]">
                      Club:
                    </label>
                    <select
                      id="post-club"
                      value={composerCategory}
                      onChange={(e) => setComposerCategory(e.target.value as ClubCategoryId)}
                      className="bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] rounded-xl px-3 py-1.5 text-xs font-semibold text-white outline-none"
                    >
                      {FUNNY_CLUBS.map((club) => (
                        <option key={club.id} value={club.id}>
                          {club.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <textarea
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  maxLength={FIELD_LIMITS.POST_MAX}
                  rows={3}
                  placeholder="Aaj kisne seen-zone kiya? Ya mummy ne shaadi ka taunt maara? Dil khol ke likho 😂"
                  className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] p-4 text-sm text-white placeholder-[#7C6EA3] outline-none resize-none"
                />

                {formError && <p className="text-xs font-semibold text-[#FB7185]">{formError}</p>}

                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-[#A79BC8] font-mono-tabular">
                    {composerText.length}/{FIELD_LIMITS.POST_MAX}
                  </span>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="comic-btn px-5 py-2.5 rounded-xl bg-[#FF2E93] text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Bhej rahe hain...' : 'Wall Pe Daalo 😂'}
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  Apna single-life kissa share karna hai? 😂
                </h3>
                <p className="text-xs sm:text-sm text-[#C4B5FD] mt-1">
                  Sirf registered 18+ members post, react aur comment kar sakte hain. Email kabhi
                  public nahi dikhega!
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="comic-btn px-5 py-2.5 rounded-xl bg-[#FFD166] text-[#0D0A1A] text-sm font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Register / Login Karo 🚀
              </button>
            </div>
          )}
        </div>

        {/* Feed States */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2, 3, 4].map((skeleton) => (
              <div key={skeleton} className="comic-card rounded-2xl p-6 animate-pulse space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#2E244D]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-3.5 w-32 bg-[#2E244D] rounded" />
                    <div className="h-3 w-48 bg-[#241B40] rounded" />
                  </div>
                </div>
                <div className="h-16 bg-[#241B40] rounded-xl" />
              </div>
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="comic-card rounded-2xl p-10 text-center space-y-4">
            <div className="text-5xl">🏜️</div>
            <h3 className="text-xl font-bold text-white">Is Club Mein Abhi Sannata Hai!</h3>
            <p className="text-sm text-[#C4B5FD] max-w-md mx-auto">
              Lagta hai abhi kisi ne is category mein apna dard nahi baanta. Pehla kissa likh ke
              bahaar laao!
            </p>
            <button
              type="button"
              onClick={() => (profile ? document.getElementById('post-club')?.focus() : onOpenAuthModal())}
              className="comic-btn px-5 py-2.5 rounded-xl bg-[#FF2E93] text-white text-sm font-bold cursor-pointer"
            >
              {profile ? 'Pehla Story Likho ✍️' : 'Register Karke Likho 😂'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            {filteredPosts.map((post) => {
              const clubInfo = getClubInfo(post.category);
              const myReacts = userReactions[post.id] ?? [];
              const commentsOpen = Boolean(openCommentsFor[post.id]);
              const commentsList = commentsByPost[post.id] ?? [];
              const canDelete = isAdmin || (currentUserUid && post.authorId === currentUserUid);

              return (
                <article key={post.id} className="comic-card rounded-2xl p-5 sm:p-6 space-y-4">
                  {/* Author Header with clean unboxed metadata */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <MemeAvatarBadge avatarId={post.authorAvatarId} size="md" />
                      <div className="min-w-0">
                        <div className="font-bold text-white text-sm sm:text-base truncate">
                          {post.authorNickname}
                        </div>
                        <div className="text-xs text-[#A79BC8] flex flex-wrap items-center gap-1.5">
                          <span>{post.authorCity}</span>
                          <span aria-hidden="true">·</span>
                          <span>{post.authorStatus}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatRelativeHinglish(post.createdAt)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {currentUserUid && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenReport({
                              targetType: 'post',
                              targetId: post.id,
                              targetPreview: post.content.slice(0, 140),
                            })
                          }
                          title="Report Post"
                          className="p-2 rounded-lg text-[#A79BC8] hover:text-[#FFD166] hover:bg-[#241B40] transition-colors cursor-pointer"
                        >
                          <Flag className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          title="Delete Post"
                          className="p-2 rounded-lg text-[#A79BC8] hover:text-[#FB7185] hover:bg-[#241B40] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Club Kicker (clean text, zero pills) */}
                  <div className="text-xs font-bold" style={{ color: clubInfo.accentColor }}>
                    {clubInfo.title}
                  </div>

                  {/* Story Body */}
                  <p className="text-sm sm:text-base text-[#F7F4FF] leading-relaxed whitespace-pre-wrap break-words">
                    {post.content}
                  </p>

                  {/* Reaction & Comment Action Row */}
                  <div className="pt-3 border-t border-[#2E244D] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {(
                        [
                          { type: 'like' as const, emoji: '❤️', count: post.likeCount },
                          { type: 'cry' as const, emoji: '😭', count: post.cryCount },
                          { type: 'laugh' as const, emoji: '😂', count: post.laughCount },
                        ] as const
                      ).map((r) => {
                        const isActive = myReacts.includes(r.type);
                        return (
                          <button
                            key={r.type}
                            type="button"
                            disabled={reactingKey === `${post.id}_${r.type}`}
                            onClick={() => handleReaction(post, r.type)}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold font-mono-tabular inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              isActive
                                ? 'bg-[#FF2E93]/20 border-[#FF2E93] text-white'
                                : 'bg-[#0D0A1A] border-[#2E244D] text-[#D8CCF8] hover:border-[#9D4EDD]'
                            }`}
                          >
                            <span>{r.emoji}</span>
                            <span>{r.count}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleComments(post.id)}
                      className="px-3 py-1.5 rounded-xl bg-[#0D0A1A] border border-[#2E244D] hover:border-[#FFD166] text-xs font-bold text-[#C4B5FD] hover:text-white inline-flex items-center gap-1.5 font-mono-tabular cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{post.commentCount} Comments</span>
                    </button>
                  </div>

                  {/* Expandable Comments Section */}
                  {commentsOpen && (
                    <div className="pt-3 border-t border-[#2E244D] space-y-3">
                      {loadingCommentsFor[post.id] ? (
                        <p className="text-xs text-[#A79BC8]">Comments load ho rahe hain...</p>
                      ) : commentsList.length === 0 ? (
                        <p className="text-xs text-[#A79BC8]">
                          Abhi koi comment nahi hai. Pehla comment daalke hosla badhao!
                        </p>
                      ) : (
                        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                          {commentsList.map((cmt) => {
                            const canDeleteComment =
                              isAdmin || (currentUserUid && cmt.authorId === currentUserUid);
                            return (
                              <div
                                key={cmt.id}
                                className="rounded-xl bg-[#0D0A1A] border border-[#2E244D] p-3 flex items-start justify-between gap-2"
                              >
                                <div className="flex items-start gap-2.5 min-w-0">
                                  <MemeAvatarBadge avatarId={cmt.authorAvatarId} size="sm" />
                                  <div className="min-w-0">
                                    <div className="text-xs text-[#A79BC8] flex flex-wrap items-center gap-1">
                                      <span className="font-bold text-white">
                                        {cmt.authorNickname}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>{cmt.authorCity}</span>
                                      <span aria-hidden="true">·</span>
                                      <span>{formatRelativeHinglish(cmt.createdAt)}</span>
                                    </div>
                                    <p className="text-xs sm:text-sm text-[#E9E2FF] mt-1 break-words">
                                      {cmt.content}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  {currentUserUid && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onOpenReport({
                                          targetType: 'comment',
                                          targetId: cmt.id,
                                          parentPostId: post.id,
                                          targetPreview: cmt.content.slice(0, 140),
                                        })
                                      }
                                      title="Report Comment"
                                      className="p-1 text-[#A79BC8] hover:text-[#FFD166] cursor-pointer"
                                    >
                                      <Flag className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {canDeleteComment && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteComment(post.id, cmt.id)}
                                      title="Delete Comment"
                                      className="p-1 text-[#A79BC8] hover:text-[#FB7185] cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {profile && !profile.isBanned ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={commentInputs[post.id] ?? ''}
                            onChange={(e) =>
                              setCommentInputs((prev) => ({
                                ...prev,
                                [post.id]: e.target.value,
                              }))
                            }
                            maxLength={FIELD_LIMITS.COMMENT_MAX}
                            placeholder="Funny reply ya dilasa likho..."
                            className="flex-1 rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3 py-2 text-xs text-white placeholder-[#7C6EA3] outline-none"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddComment(post.id);
                              }
                            }}
                          />
                          <button
                            type="button"
                            disabled={postingCommentFor[post.id]}
                            onClick={() => handleAddComment(post.id)}
                            className="comic-btn px-3.5 py-2 rounded-xl bg-[#9D4EDD] text-white text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-60"
                          >
                            Bhejo
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={onOpenAuthModal}
                          className="text-xs font-bold text-[#FFD166] hover:underline cursor-pointer"
                        >
                          Comment karne ke liye Register / Login karo →
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
