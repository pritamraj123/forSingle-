import { Ban, CheckCircle2, RefreshCw, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  adminDeleteConfession,
  adminDeletePost,
  adminSeedStarterContent,
  adminToggleBanMember,
  adminUpdateReportStatus,
  type AdminMemberView,
  fetchAdminDashboardData,
} from '../services/clubService.ts';
import {
  type AnonymousConfession,
  type ConfessionAuthorRecord,
  formatRelativeHinglish,
  type GlobalStats,
  type ModerationReport,
  type SinglesPost,
  type UserPublicProfile,
} from '../types/club.ts';

interface AdminDashboardProps {
  adminProfile: UserPublicProfile | null;
  onRefreshPublic: () => Promise<void>;
  onToast: (msg: string) => void;
}

export function AdminDashboard({
  adminProfile,
  onRefreshPublic,
  onToast,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<'reports' | 'members' | 'content'>('reports');
  const [loading, setLoading] = useState(true);
  const [members, setMembers] = useState<AdminMemberView[]>([]);
  const [posts, setPosts] = useState<SinglesPost[]>([]);
  const [confessions, setConfessions] = useState<AnonymousConfession[]>([]);
  const [confessionAuthors, setConfessionAuthors] = useState<Record<string, ConfessionAuthorRecord>>({});
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [stats, setStats] = useState<GlobalStats>({
    totalSingles: 0,
    boysInPain: 0,
    girlsInPain: 0,
    waitingForLove: 0,
    totalPosts: 0,
    totalConfessions: 0,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [seeding, setSeeding] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const data = await fetchAdminDashboardData();
      setMembers(data.members);
      setPosts(data.posts);
      setConfessions(data.confessions);
      setConfessionAuthors(data.confessionAuthors);
      setReports(data.reports);
      setStats(data.stats);
    } catch {
      onToast('Admin data load karne mein error aaya.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleToggleBan = async (uid: string, currentlyBanned: boolean) => {
    try {
      await adminToggleBanMember(uid, !currentlyBanned);
      onToast(!currentlyBanned ? 'Account ban kar diya gaya 🚫' : 'Account unban ho gaya ✅');
      await loadAdminData();
      await onRefreshPublic();
    } catch {
      onToast('Ban status update nahi ho paaya.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await adminDeletePost(postId);
      onToast('Post permanently delete ho gaya 🗑️');
      await loadAdminData();
      await onRefreshPublic();
    } catch {
      onToast('Post delete nahi ho paaya.');
    }
  };

  const handleDeleteConfession = async (confessionId: string) => {
    try {
      await adminDeleteConfession(confessionId);
      onToast('Confession delete ho gaya 🗑️');
      await loadAdminData();
      await onRefreshPublic();
    } catch {
      onToast('Confession delete nahi ho paaya.');
    }
  };

  const handleReportStatus = async (reportId: string, status: 'resolved' | 'dismissed') => {
    try {
      await adminUpdateReportStatus(reportId, status);
      onToast(status === 'resolved' ? 'Report resolve mark ho gayi ✅' : 'Report dismiss ho gayi.');
      await loadAdminData();
    } catch {
      onToast('Report update nahi ho paaya.');
    }
  };

  const handleSeedDemo = async () => {
    if (!adminProfile) {
      onToast('Pehle apna Admin member profile complete karo.');
      return;
    }
    setSeeding(true);
    try {
      await adminSeedStarterContent(adminProfile);
      onToast('5 funny club posts + 2 confessions add ho gaye 😂');
      await loadAdminData();
      await onRefreshPublic();
    } catch {
      onToast('Starter memes add karne mein error aaya.');
    } finally {
      setSeeding(false);
    }
  };

  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const bannedCount = members.filter((m) => m.publicProfile.isBanned).length;

  const filteredMembers = members.filter((m) => {
    const q = searchTerm.toLowerCase();
    if (!q) return true;
    return (
      m.publicProfile.nickname.toLowerCase().includes(q) ||
      m.publicProfile.city.toLowerCase().includes(q) ||
      (m.privateProfile?.email ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <section className="py-10 sm:py-14 min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FF2E93] mb-1">
              <ShieldAlert className="w-4 h-4" />
              <span>Admin Moderation Console</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Adda Control Room 🛡️
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedDemo}
              className="comic-btn px-4 py-2 rounded-xl bg-[#FFD166] text-[#0D0A1A] text-xs font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {seeding ? 'Adding...' : 'Seed Sample Desi Memes 😂'}
            </button>
            <button
              type="button"
              onClick={loadAdminData}
              className="comic-btn px-4 py-2 rounded-xl bg-[#241B40] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Website Statistics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Members', val: stats.totalSingles },
            { label: 'Wall Posts', val: posts.length },
            { label: 'Confessions', val: confessions.length },
            { label: 'Open Reports', val: openReportsCount },
            { label: 'Boys in Pain', val: stats.boysInPain },
            { label: 'Girls in Pain', val: stats.girlsInPain },
            { label: 'Waiting for Love', val: stats.waitingForLove },
            { label: 'Banned Accounts', val: bannedCount },
          ].map((item) => (
            <div key={item.label} className="comic-card rounded-2xl p-4">
              <div className="text-xs text-[#A79BC8] font-medium">{item.label}</div>
              <div className="font-mono-tabular text-2xl font-bold text-white mt-1">
                {item.val}
              </div>
            </div>
          ))}
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2E244D] pb-4">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#18122B] border-2 border-[#2E244D]">
            {(
              [
                { id: 'reports' as const, label: `Reports (${openReportsCount})` },
                { id: 'members' as const, label: `Members (${members.length})` },
                { id: 'content' as const, label: `Posts & Confessions (${posts.length + confessions.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  tab === t.id ? 'bg-[#FF2E93] text-white' : 'text-[#C4B5FD] hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'members' && (
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search nickname, city, email..."
              className="w-full sm:w-64 rounded-xl bg-[#18122B] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3.5 py-2 text-xs text-white outline-none"
            />
          )}
        </div>

        {loading ? (
          <div className="comic-card rounded-2xl p-8 text-center text-sm text-[#C4B5FD]">
            Admin data load ho raha hai...
          </div>
        ) : tab === 'reports' ? (
          <div className="space-y-4">
            {reports.length === 0 ? (
              <div className="comic-card rounded-2xl p-8 text-center text-sm text-[#C4B5FD]">
                Koi report nahi aayi abhi! Sab shaanti hai 🕊️
              </div>
            ) : (
              reports.map((rep) => (
                <div
                  key={rep.id}
                  className="comic-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs font-mono-tabular text-[#A79BC8] flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#FFD166] uppercase">{rep.targetType}</span>
                      <span aria-hidden="true">·</span>
                      <span>Status: {rep.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeHinglish(rep.createdAt)}</span>
                    </div>
                    <p className="text-sm font-bold text-white">Reason: {rep.reason}</p>
                    <p className="text-xs text-[#C4B5FD] truncate">
                      Preview: &ldquo;{rep.targetPreview}&rdquo;
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rep.targetType === 'post' && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(rep.targetId)}
                        className="px-3 py-1.5 rounded-lg bg-[#FB7185]/20 border border-[#FB7185] text-xs font-bold text-[#FB7185] hover:bg-[#FB7185] hover:text-white cursor-pointer"
                      >
                        Delete Post
                      </button>
                    )}
                    {rep.targetType === 'confession' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteConfession(rep.targetId)}
                        className="px-3 py-1.5 rounded-lg bg-[#FB7185]/20 border border-[#FB7185] text-xs font-bold text-[#FB7185] hover:bg-[#FB7185] hover:text-white cursor-pointer"
                      >
                        Delete Confession
                      </button>
                    )}
                    {rep.status === 'open' && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleReportStatus(rep.id, 'resolved')}
                          className="px-3 py-1.5 rounded-lg bg-[#16A34A]/20 border border-[#16A34A] text-xs font-bold text-[#86EFAC] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReportStatus(rep.id, 'dismissed')}
                          className="px-3 py-1.5 rounded-lg bg-[#241B40] border border-[#2E244D] text-xs font-bold text-[#C4B5FD] cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : tab === 'members' ? (
          <div className="comic-card rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-[#0D0A1A] text-[#A79BC8] border-b border-[#2E244D]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Nickname</th>
                    <th className="px-4 py-3 font-semibold">Full Name / Email (Admin Only)</th>
                    <th className="px-4 py-3 font-semibold">City &amp; Status</th>
                    <th className="px-4 py-3 font-semibold">Account State</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E244D]">
                  {filteredMembers.map(({ publicProfile: pub, privateProfile: priv }) => (
                    <tr key={pub.uid} className="hover:bg-[#241B40]/50">
                      <td className="px-4 py-3 font-bold text-white">{pub.nickname}</td>
                      <td className="px-4 py-3 text-[#C4B5FD]">
                        <div>{priv?.fullName || '—'}</div>
                        <div className="text-xs text-[#A79BC8]">{priv?.email || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-[#D8CCF8]">
                        {pub.city} · {pub.relationshipStatus}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`text-xs font-bold ${
                            pub.isBanned ? 'text-[#FB7185]' : 'text-[#86EFAC]'
                          }`}
                        >
                          {pub.isBanned ? 'Banned' : 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {priv?.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleToggleBan(pub.uid, pub.isBanned)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                              pub.isBanned
                                ? 'bg-[#16A34A]/20 border border-[#16A34A] text-[#86EFAC]'
                                : 'bg-[#FB7185]/20 border border-[#FB7185] text-[#FB7185]'
                            }`}
                          >
                            <Ban className="w-3.5 h-3.5" />
                            {pub.isBanned ? 'Unban' : 'Ban User'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Posts list */}
            <div className="space-y-3">
              <h3 className="text-base font-bold text-white">Singles Wall Posts ({posts.length})</h3>
              {posts.map((p) => (
                <div
                  key={p.id}
                  className="comic-card rounded-xl p-4 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs text-[#A79BC8]">
                      <span className="font-bold text-white">{p.authorNickname}</span> ·{' '}
                      {p.category} · {formatRelativeHinglish(p.createdAt)}
                    </div>
                    <p className="text-xs sm:text-sm text-[#E9E2FF] break-words">{p.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePost(p.id)}
                    title="Delete Post"
                    className="p-2 rounded-lg text-[#FB7185] hover:bg-[#241B40] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Anonymous Confessions list (with admin-only author UID accountability) */}
            <div className="space-y-3">
              <h3 className="text-base font-bold text-white">
                Anonymous Confessions ({confessions.length})
              </h3>
              {confessions.map((c) => {
                const authorRecord = confessionAuthors[c.id];
                return (
                  <div
                    key={c.id}
                    className="comic-card rounded-xl p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs text-[#A79BC8]">
                        <span className="font-bold text-[#FFD166]">{c.moodTag}</span> · Author UID:{' '}
                        <span className="font-mono-tabular">
                          {authorRecord?.authorId?.slice(0, 10) || 'N/A'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#E9E2FF] break-words">{c.content}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {authorRecord?.authorId && (
                        <button
                          type="button"
                          onClick={() => handleToggleBan(authorRecord.authorId, false)}
                          title="Ban Author"
                          className="p-2 rounded-lg text-[#FFD166] hover:bg-[#241B40] cursor-pointer"
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteConfession(c.id)}
                        title="Delete Confession"
                        className="p-2 rounded-lg text-[#FB7185] hover:bg-[#241B40] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
