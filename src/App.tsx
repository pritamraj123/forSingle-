import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { ConfessionsSection } from './components/ConfessionsSection.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { FunnyClubsSection } from './components/FunnyClubsSection.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { PolicyModal, ReportModal } from './components/Modals.tsx';
import { type ActiveSection, Navbar } from './components/Navbar.tsx';
import { RegistrationModal } from './components/RegistrationModal.tsx';
import { SinglesWall } from './components/SinglesWall.tsx';
import {
  auth,
  signInWithGooglePopup,
  signOutMember,
  testFirestoreConnection,
} from './lib/firebase.ts';
import {
  fetchConfessions,
  fetchGlobalStats,
  fetchMyProfiles,
  fetchPosts,
} from './services/clubService.ts';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  type AnonymousConfession,
  type ClubCategoryId,
  type GlobalStats,
  type ReportTargetType,
  type SinglesPost,
  type UserPrivateProfile,
  type UserPublicProfile,
} from './types/club.ts';

function AppContent() {
  const [activeView, setActiveView] = useState<ActiveSection>('home');
  const [selectedClub, setSelectedClub] = useState<ClubCategoryId | 'all'>('all');

  // Auth & Profile State
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [publicProfile, setPublicProfile] = useState<UserPublicProfile | null>(null);
  const [privateProfile, setPrivateProfile] = useState<UserPrivateProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  // Public Community Data
  const [stats, setStats] = useState<GlobalStats>({
    totalSingles: 0,
    boysInPain: 0,
    girlsInPain: 0,
    waitingForLove: 0,
    totalPosts: 0,
    totalConfessions: 0,
  });
  const [posts, setPosts] = useState<SinglesPost[]>([]);
  const [confessions, setConfessions] = useState<AnonymousConfession[]>([]);
  const [loadingFeed, setLoadingFeed] = useState(true);

  // Modals & Toasts
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [policyModal, setPolicyModal] = useState<'privacy' | 'guidelines' | null>(null);
  const [reportTarget, setReportTarget] = useState<{
    targetType: ReportTargetType;
    targetId: string;
    parentPostId?: string;
    targetPreview: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const loadPublicData = useCallback(async () => {
    try {
      const [nextStats, nextPosts, nextConfessions] = await Promise.all([
        fetchGlobalStats(),
        fetchPosts(),
        fetchConfessions(),
      ]);
      setStats(nextStats);
      setPosts(nextPosts);
      setConfessions(nextConfessions);
    } catch (error) {
      console.error('Public feed load error:', error);
    } finally {
      setLoadingFeed(false);
    }
  }, []);

  const loadUserProfile = useCallback(async (user: User | null) => {
    if (!user) {
      setPublicProfile(null);
      setPrivateProfile(null);
      setIsAdmin(false);
      return;
    }
    try {
      const res = await fetchMyProfiles(user.uid);
      setPublicProfile(res.publicProfile);
      setPrivateProfile(res.privateProfile);
      const emailMatch =
        Boolean(user.emailVerified) &&
        user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
      setIsAdmin(res.isAdmin || emailMatch);
    } catch {
      setPublicProfile(null);
      setPrivateProfile(null);
      setIsAdmin(
        Boolean(user.emailVerified) &&
          user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase(),
      );
    }
  }, []);

  useEffect(() => {
    testFirestoreConnection();
    loadPublicData();

    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      await loadUserProfile(user);
      setAuthReady(true);
    });

    return () => unsub();
  }, [loadPublicData, loadUserProfile]);

  const handleNavigate = (section: ActiveSection) => {
    if (section === 'admin') {
      if (!isAdmin) return;
      setActiveView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setActiveView(section);
    if (section === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setTimeout(() => {
      const targetId =
        section === 'wall'
          ? 'singles-wall'
          : section === 'clubs'
            ? 'clubs-section'
            : 'confessions-section';
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  const handleSelectClubFromCards = (clubId: ClubCategoryId) => {
    setSelectedClub(clubId);
    setActiveView('wall');
    setTimeout(() => {
      document.getElementById('singles-wall')?.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  const handlePrimaryHeroCta = () => {
    if (publicProfile) {
      setActiveView('wall');
      setTimeout(() => {
        document.getElementById('singles-wall')?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    } else {
      setAuthModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0D0A1A] text-[#F7F4FF]">
      <Navbar
        activeView={activeView}
        isSignedIn={Boolean(authUser)}
        isRegistered={Boolean(publicProfile)}
        isAdmin={isAdmin}
        profile={publicProfile}
        onNavigate={handleNavigate}
        onOpenAuthModal={() => setAuthModalOpen(true)}
        onSignOut={async () => {
          await signOutMember();
          showToast('Logout ho gaya! Wapas jaldi aana 👋');
          if (activeView === 'admin') setActiveView('home');
        }}
      />

      <main className="flex-1">
        {activeView === 'admin' && isAdmin ? (
          <AdminDashboard
            adminProfile={publicProfile}
            onRefreshPublic={loadPublicData}
            onToast={showToast}
          />
        ) : (
          <>
            <HeroSection
              stats={stats}
              isRegistered={Boolean(publicProfile)}
              onPrimaryCta={handlePrimaryHeroCta}
              onJumpToWall={() => handleNavigate('wall')}
              onToast={showToast}
            />

            <FunnyClubsSection
              posts={posts}
              activeClub={selectedClub}
              onSelectClub={handleSelectClubFromCards}
            />

            <SinglesWall
              posts={posts}
              loading={loadingFeed}
              selectedClub={selectedClub}
              onSelectClub={setSelectedClub}
              currentUserUid={authReady ? (authUser?.uid ?? null) : null}
              profile={publicProfile}
              isAdmin={isAdmin}
              onRefresh={loadPublicData}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              onOpenReport={(target) => setReportTarget(target)}
              onToast={showToast}
            />

            <ConfessionsSection
              confessions={confessions}
              loading={loadingFeed}
              currentUserUid={authReady ? (authUser?.uid ?? null) : null}
              profile={publicProfile}
              onRefresh={loadPublicData}
              onOpenAuthModal={() => setAuthModalOpen(true)}
              onOpenReport={(target) => setReportTarget(target)}
              onToast={showToast}
            />
          </>
        )}
      </main>

      {/* Quiet Hinglish Footer */}
      <footer className="border-t-2 border-[#2E244D] bg-[#090612] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A79BC8]">
          <div className="text-center sm:text-left">
            <span className="font-bold text-white">Hey Bhagwan, Utha Le 😂</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>&ldquo;Single hain, dukhi hain, par zinda hain!&rdquo; 🤣</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setPolicyModal('privacy')}
              className="hover:text-[#FFD166] underline-offset-4 hover:underline cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setPolicyModal('guidelines')}
              className="hover:text-[#FFD166] underline-offset-4 hover:underline cursor-pointer"
            >
              Community Guidelines
            </button>
            <span>18+ Comedy Community Only</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <RegistrationModal
        open={authModalOpen}
        authUser={authUser}
        publicProfile={publicProfile}
        privateProfile={privateProfile}
        onClose={() => setAuthModalOpen(false)}
        onGoogleLogin={async () => {
          await signInWithGooglePopup();
        }}
        onSignOut={async () => {
          await signOutMember();
          showToast('Logout ho gaya!');
        }}
        onRegistrationComplete={async () => {
          await loadUserProfile(auth.currentUser);
          await loadPublicData();
        }}
        onOpenPrivacy={() => setPolicyModal('privacy')}
        onOpenGuidelines={() => setPolicyModal('guidelines')}
        onToast={showToast}
      />

      <ReportModal
        target={reportTarget}
        reporterUid={authUser?.uid ?? null}
        onClose={() => setReportTarget(null)}
        onToast={showToast}
      />

      <PolicyModal mode={policyModal} onClose={() => setPolicyModal(null)} />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 comic-card rounded-xl px-4 py-3 bg-[#18122B] border-[#FFD166] text-sm font-bold text-white max-w-sm"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
