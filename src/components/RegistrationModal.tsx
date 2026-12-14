import type { User } from 'firebase/auth';
import { LogOut, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { registerMember, updateMyProfile } from '../services/clubService.ts';
import {
  FIELD_LIMITS,
  GENDER_OPTIONS,
  type GenderOption,
  MEME_AVATARS,
  RELATIONSHIP_STATUSES,
  type RelationshipStatusOption,
  type UserPrivateProfile,
  type UserPublicProfile,
} from '../types/club.ts';
import { MemeAvatarBadge } from './MemeAvatarBadge.tsx';

interface RegistrationModalProps {
  open: boolean;
  authUser: User | null;
  publicProfile: UserPublicProfile | null;
  privateProfile: UserPrivateProfile | null;
  onClose: () => void;
  onGoogleLogin: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onRegistrationComplete: () => Promise<void>;
  onOpenPrivacy: () => void;
  onOpenGuidelines: () => void;
  onToast: (msg: string) => void;
}

export function RegistrationModal({
  open,
  authUser,
  publicProfile,
  privateProfile,
  onClose,
  onGoogleLogin,
  onSignOut,
  onRegistrationComplete,
  onOpenPrivacy,
  onOpenGuidelines,
  onToast,
}: RegistrationModalProps) {
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState('');
  const [age, setAge] = useState<string>('21');
  const [gender, setGender] = useState<GenderOption>('Boy');
  const [city, setCity] = useState('');
  const [relationshipStatus, setRelationshipStatus] =
    useState<RelationshipStatusOption>('Single Forever');
  const [sadDialogue, setSadDialogue] = useState('');
  const [avatarId, setAvatarId] = useState<string>('crying_chai');
  const [acceptedGuidelines, setAcceptedGuidelines] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (!open) {
      setError('');
      setShowCelebration(false);
      return;
    }
    if (publicProfile && privateProfile) {
      setFullName(privateProfile.fullName);
      setNickname(publicProfile.nickname);
      setAge(String(privateProfile.age));
      setGender(publicProfile.gender);
      setCity(publicProfile.city);
      setRelationshipStatus(publicProfile.relationshipStatus);
      setSadDialogue(publicProfile.sadDialogue);
      setAvatarId(publicProfile.avatarId);
      setAcceptedGuidelines(true);
    } else if (authUser?.displayName && !fullName) {
      setFullName(authUser.displayName.slice(0, FIELD_LIMITS.FULL_NAME_MAX));
    }
  }, [open, authUser, publicProfile, privateProfile]);

  if (!open) return null;

  const isEditing = Boolean(publicProfile && privateProfile);

  const handleGoogleSignIn = async () => {
    setError('');
    setSigningIn(true);
    try {
      await onGoogleLogin();
    } catch {
      setError('Google login cancel ho gaya ya error aaya. Dobara try karo!');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!authUser || !authUser.email) {
      setError('Pehle Google se login karo.');
      return;
    }

    const parsedAge = Number(age);
    if (!Number.isFinite(parsedAge) || parsedAge < FIELD_LIMITS.AGE_MIN) {
      setError('Arre chote! Ye 18+ Dukhi Singles Club hai, pehle homework khatam karo 😂');
      return;
    }
    if (parsedAge > FIELD_LIMITS.AGE_MAX) {
      setError('Bhai asli age daalo (18 se 110 ke beech).');
      return;
    }
    if (nickname.trim().length < FIELD_LIMITS.NICKNAME_MIN) {
      setError('Kam se kam 2 characters ka funny nickname rakho.');
      return;
    }
    if (fullName.trim().length < FIELD_LIMITS.FULL_NAME_MIN) {
      setError('Apna poora naam likho (ye public nahi dikhega).');
      return;
    }
    if (city.trim().length < FIELD_LIMITS.CITY_MIN) {
      setError('Apne shehar (City) ka naam likho.');
      return;
    }
    if (sadDialogue.trim().length < FIELD_LIMITS.DIALOGUE_MIN) {
      setError('Apna favourite sad dialogue toh likho!');
      return;
    }
    if (!isEditing && !acceptedGuidelines) {
      setError('Community Guidelines aur 18+ shartein accept karna zaroori hai.');
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing) {
        await updateMyProfile(authUser.uid, {
          nickname,
          city,
          relationshipStatus,
          sadDialogue,
          avatarId,
        });
        await onRegistrationComplete();
        onToast('Profile update ho gaya! ✨');
        onClose();
      } else {
        await registerMember(authUser.uid, authUser.email, {
          fullName,
          nickname,
          age: parsedAge,
          gender,
          city,
          relationshipStatus,
          sadDialogue,
          avatarId,
          acceptedGuidelines: true,
        });
        await onRegistrationComplete();
        setShowCelebration(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration fail ho gaya, dobara try karo.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="comic-card w-full max-w-2xl rounded-2xl p-6 sm:p-8 relative my-8 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-2 rounded-xl border border-[#2E244D] text-[#C4B5FD] hover:text-white hover:border-[#FF2E93] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Celebration State */}
        {showCelebration ? (
          <div className="text-center py-6 space-y-6">
            <div className="flex justify-center">
              <MemeAvatarBadge avatarId={avatarId} size="lg" />
            </div>
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFD166]">
                <Sparkles className="w-4 h-4" />
                <span>OFFICIALLY DUKHI SINGLE</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
                Congratulations! Aap officially Dukhi Singles Club ke member ban gaye ho! 😂
              </h2>
              <p className="text-sm text-[#D8CCF8] max-w-md mx-auto">
                Swagat hai <strong className="text-[#FFD166]">{nickname}</strong>! Ab jaake
                Singles Wall pe apna dard baanto aur dusron ke seen-zone kisse padho.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="comic-btn px-6 py-3 rounded-xl bg-[#FF2E93] text-white font-extrabold text-sm cursor-pointer"
            >
              Chalo Singles Wall Pe! 🚀
            </button>
          </div>
        ) : !authUser ? (
          /* Step 1: Google Sign-In Gate */
          <div className="text-center py-6 space-y-6">
            <div className="text-5xl">😭💔</div>
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                Dukhi Singles Club Mein Entry Lo!
              </h2>
              <p className="text-sm text-[#C4B5FD] max-w-md mx-auto leading-relaxed">
                Spam rokne aur 18+ safety ke liye pehle Google se sign in karo. Aapka email kabhi
                public wall pe nahi dikhega—sirf aapka funny nickname dikhega!
              </p>
            </div>

            {error && <p className="text-xs font-semibold text-[#FB7185]">{error}</p>}

            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="comic-btn px-6 py-3.5 rounded-xl bg-white text-[#0D0A1A] font-extrabold text-sm inline-flex items-center gap-3 cursor-pointer disabled:opacity-60"
            >
              <span>🔐</span>
              <span>{signingIn ? 'Login ho raha hai...' : 'Google Se Login / Register Karo'}</span>
            </button>

            <p className="text-xs text-[#A79BC8]">
              18+ Adults Only · Comedy &amp; Entertainment Community
            </p>
          </div>
        ) : (
          /* Step 2: 18+ Registration or Profile Edit Form */
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pr-10">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                  {isEditing ? 'Mera Dukhi Profile Update Karo' : 'Dukhi Singles Registration Form 😂'}
                </h2>
                <p className="text-xs text-[#A79BC8] mt-1">
                  Signed in securely · Email private rahega
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await onSignOut();
                  onClose();
                }}
                className="px-3 py-1.5 rounded-lg border border-[#2E244D] hover:border-[#FB7185] text-xs font-semibold text-[#FB7185] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>

            {/* Funny Meme Sticker Avatar Picker (Optional) */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#FFD166]">
                Meme Sticker Avatar Chuno (Optional)
              </label>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {MEME_AVATARS.map((av) => {
                  const active = avatarId === av.id;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarId(av.id)}
                      title={`${av.label}: ${av.caption}`}
                      className={`p-1.5 rounded-xl border-2 flex flex-col items-center gap-1 cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#FF2E93]/20 border-[#FFD166]'
                          : 'bg-[#0D0A1A] border-[#2E244D] hover:border-[#9D4EDD]'
                      }`}
                    >
                      <MemeAvatarBadge avatarId={av.id} size="sm" />
                      <span className="text-[10px] text-[#D8CCF8] truncate w-full text-center">
                        {av.emoji}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-fullname" className="block text-xs font-semibold text-[#C4B5FD] mb-1.5">
                  Full Name (Private rahega) *
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  disabled={isEditing}
                  maxLength={FIELD_LIMITS.FULL_NAME_MAX}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rohan Sharma"
                  className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3.5 py-2.5 text-sm text-white outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label htmlFor="reg-nickname" className="block text-xs font-semibold text-[#C4B5FD] mb-1.5">
                  Funny Nickname (Public dikhega) *
                </label>
                <input
                  id="reg-nickname"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.NICKNAME_MAX}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="e.g. Sakht_Samosa"
                  className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-age" className="block text-xs font-semibold text-[#C4B5FD] mb-1.5">
                  Age (18+ Only) *
                </label>
                <input
                  id="reg-age"
                  type="number"
                  required
                  disabled={isEditing}
                  min={1}
                  max={110}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3.5 py-2.5 text-sm text-white font-mono-tabular outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label htmlFor="reg-gender" className="block text-xs font-semibold text-[#C4B5FD] mb-1.5">
                  Gender *
                </label>
                <select
                  id="reg-gender"
                  disabled={isEditing}
                  value={gender}
                  onChange={(e) => setGender(e.target.value as GenderOption)}
                  className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3.5 py-2.5 text-sm text-white outline-none disabled:opacity-60"
                >
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="reg-city" className="block text-xs font-semibold text-[#C4B5FD] mb-1.5">
                  City *
                </label>
                <input
                  id="reg-city"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.CITY_MAX}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Pune, Delhi, Indore"
                  className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label htmlFor="reg-status" className="block text-xs font-semibold text-[#C4B5FD] mb-1.5">
                  Relationship Status *
                </label>
                <select
                  id="reg-status"
                  value={relationshipStatus}
                  onChange={(e) => setRelationshipStatus(e.target.value as RelationshipStatusOption)}
                  className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  {RELATIONSHIP_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="reg-dialogue" className="block text-xs font-semibold text-[#C4B5FD] mb-1.5">
                Favourite Sad Dialogue *
              </label>
              <input
                id="reg-dialogue"
                type="text"
                required
                maxLength={FIELD_LIMITS.DIALOGUE_MAX}
                value={sadDialogue}
                onChange={(e) => setSadDialogue(e.target.value)}
                placeholder="e.g. Pyaar mohabbat dhokha hai, padhai kar lo mauka hai!"
                className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            {!isEditing && (
              <label className="flex items-start gap-2.5 text-xs text-[#D8CCF8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedGuidelines}
                  onChange={(e) => setAcceptedGuidelines(e.target.checked)}
                  className="mt-0.5 accent-[#FF2E93]"
                />
                <span>
                  Main confirm karta/karti hoon ki meri umar 18+ hai aur main{' '}
                  <button
                    type="button"
                    onClick={onOpenGuidelines}
                    className="text-[#FFD166] underline cursor-pointer"
                  >
                    Community Guidelines
                  </button>{' '}
                  aur{' '}
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="text-[#FFD166] underline cursor-pointer"
                  >
                    Privacy Policy
                  </button>{' '}
                  ko maanta/maanti hoon (ye ek comedy adda hai, self-harm ya abuse strictly banned
                  hai).
                </span>
              </label>
            )}

            {error && (
              <div className="rounded-xl bg-[#FB7185]/15 border border-[#FB7185] px-4 py-2.5 text-xs font-semibold text-[#FB7185]">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border-2 border-[#2E244D] text-xs font-bold text-[#C4B5FD] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="comic-btn px-6 py-2.5 rounded-xl bg-[#FF2E93] text-white text-sm font-extrabold cursor-pointer disabled:opacity-60"
              >
                {submitting
                  ? 'Save ho raha hai...'
                  : isEditing
                    ? 'Changes Save Karo'
                    : 'Club Join Karo 😂'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
