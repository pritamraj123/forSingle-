import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  type AnonymousConfession,
  type ClubCategoryId,
  type ConfessionAuthorRecord,
  type ConfessionMoodTag,
  FIELD_LIMITS,
  type GenderOption,
  type GlobalStats,
  type ModerationReport,
  type PostComment,
  type ReactionType,
  type RelationshipStatusOption,
  type ReportStatus,
  type ReportTargetType,
  type SinglesPost,
  type UserPrivateProfile,
  type UserPublicProfile,
} from '../types/club.ts';

function generateSafeId(prefix: string): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

export async function fetchGlobalStats(): Promise<GlobalStats> {
  const path = 'stats/global';
  try {
    const snap = await getDoc(doc(db, 'stats', 'global'));
    if (!snap.exists()) {
      return {
        totalSingles: 0,
        boysInPain: 0,
        girlsInPain: 0,
        waitingForLove: 0,
        totalPosts: 0,
        totalConfessions: 0,
      };
    }
    const data = snap.data();
    return {
      totalSingles: Number(data.totalSingles ?? 0),
      boysInPain: Number(data.boysInPain ?? 0),
      girlsInPain: Number(data.girlsInPain ?? 0),
      waitingForLove: Number(data.waitingForLove ?? 0),
      totalPosts: Number(data.totalPosts ?? 0),
      totalConfessions: Number(data.totalConfessions ?? 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchMyProfiles(uid: string): Promise<{
  publicProfile: UserPublicProfile | null;
  privateProfile: UserPrivateProfile | null;
  isAdmin: boolean;
}> {
  const publicPath = `users_public/${uid}`;
  const privatePath = `users_private/${uid}`;
  let publicProfile: UserPublicProfile | null = null;
  let privateProfile: UserPrivateProfile | null = null;
  let isAdminDoc = false;

  try {
    const pubSnap = await getDoc(doc(db, 'users_public', uid));
    if (pubSnap.exists()) {
      publicProfile = pubSnap.data() as UserPublicProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, publicPath);
  }

  try {
    const privSnap = await getDoc(doc(db, 'users_private', uid));
    if (privSnap.exists()) {
      privateProfile = privSnap.data() as UserPrivateProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    isAdminDoc = adminSnap.exists();
  } catch {
    isAdminDoc = false;
  }

  return {
    publicProfile,
    privateProfile,
    isAdmin: isAdminDoc || privateProfile?.role === 'admin',
  };
}

export interface RegistrationPayload {
  fullName: string;
  nickname: string;
  age: number;
  gender: GenderOption;
  city: string;
  relationshipStatus: RelationshipStatusOption;
  sadDialogue: string;
  avatarId: string;
  acceptedGuidelines: boolean;
}

export async function registerMember(
  uid: string,
  email: string,
  payload: RegistrationPayload,
): Promise<{ publicProfile: UserPublicProfile; privateProfile: UserPrivateProfile }> {
  const fullName = payload.fullName.trim().slice(0, FIELD_LIMITS.FULL_NAME_MAX);
  const nickname = payload.nickname.trim().slice(0, FIELD_LIMITS.NICKNAME_MAX);
  const city = payload.city.trim().slice(0, FIELD_LIMITS.CITY_MAX);
  const sadDialogue = payload.sadDialogue.trim().slice(0, FIELD_LIMITS.DIALOGUE_MAX);
  const age = Math.floor(payload.age);

  if (age < FIELD_LIMITS.AGE_MIN || age > FIELD_LIMITS.AGE_MAX) {
    throw new Error('Registration sirf 18+ adults ke liye allowed hai!');
  }
  if (!payload.acceptedGuidelines) {
    throw new Error('Community Guidelines accept karna zaroori hai.');
  }

  const isBootstrapAdmin = email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
  const role: 'member' | 'admin' = isBootstrapAdmin ? 'admin' : 'member';

  try {
    const statsRef = doc(db, 'stats', 'global');
    const statsSnap = await getDoc(statsRef);
    const batch = writeBatch(db);

    const privateRef = doc(db, 'users_private', uid);
    const publicRef = doc(db, 'users_public', uid);

    const privateData = {
      uid,
      email,
      fullName,
      age,
      acceptedGuidelines: true,
      role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const publicData = {
      uid,
      nickname,
      gender: payload.gender,
      city,
      relationshipStatus: payload.relationshipStatus,
      sadDialogue,
      avatarId: payload.avatarId || 'crying_chai',
      isBanned: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    batch.set(privateRef, privateData);
    batch.set(publicRef, publicData);

    const boyInc = payload.gender === 'Boy' ? 1 : 0;
    const girlInc = payload.gender === 'Girl' ? 1 : 0;
    const waitingInc =
      payload.relationshipStatus === 'Single Forever' ||
      payload.relationshipStatus === 'One-Sided Lover'
        ? 1
        : 0;

    if (!statsSnap.exists()) {
      batch.set(statsRef, {
        totalSingles: 1,
        boysInPain: boyInc,
        girlsInPain: girlInc,
        waitingForLove: waitingInc,
        totalPosts: 0,
        totalConfessions: 0,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(statsRef, {
        totalSingles: increment(1),
        boysInPain: increment(boyInc),
        girlsInPain: increment(girlInc),
        waitingForLove: increment(waitingInc),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      publicProfile: publicData as unknown as UserPublicProfile,
      privateProfile: privateData as unknown as UserPrivateProfile,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users_public/${uid}`);
  }
}

export async function updateMyProfile(
  uid: string,
  updates: {
    nickname: string;
    city: string;
    relationshipStatus: RelationshipStatusOption;
    sadDialogue: string;
    avatarId: string;
  },
): Promise<void> {
  const path = `users_public/${uid}`;
  try {
    await updateDoc(doc(db, 'users_public', uid), {
      nickname: updates.nickname.trim().slice(0, FIELD_LIMITS.NICKNAME_MAX),
      city: updates.city.trim().slice(0, FIELD_LIMITS.CITY_MAX),
      relationshipStatus: updates.relationshipStatus,
      sadDialogue: updates.sadDialogue.trim().slice(0, FIELD_LIMITS.DIALOGUE_MAX),
      avatarId: updates.avatarId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchPosts(): Promise<SinglesPost[]> {
  const path = 'posts';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(80));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SinglesPost, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPost(
  profile: UserPublicProfile,
  category: ClubCategoryId,
  content: string,
): Promise<string> {
  const cleanContent = content.trim().slice(0, FIELD_LIMITS.POST_MAX);
  if (cleanContent.length < FIELD_LIMITS.POST_MIN) {
    throw new Error('Kam se kam 5 characters ka dard toh likho yaar!');
  }

  const postId = generateSafeId('post');
  try {
    const statsRef = doc(db, 'stats', 'global');
    const statsSnap = await getDoc(statsRef);
    const batch = writeBatch(db);

    batch.set(doc(db, 'posts', postId), {
      authorId: profile.uid,
      authorNickname: profile.nickname,
      authorCity: profile.city,
      authorStatus: profile.relationshipStatus,
      authorAvatarId: profile.avatarId,
      category,
      content: cleanContent,
      likeCount: 0,
      cryCount: 0,
      laughCount: 0,
      commentCount: 0,
      popularityScore: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (statsSnap.exists()) {
      batch.update(statsRef, {
        totalPosts: increment(1),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return postId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${postId}`);
  }
}

export async function deleteOwnPost(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserReactionsForPost(
  postId: string,
  uid: string,
): Promise<ReactionType[]> {
  const path = `posts/${postId}/reactions`;
  try {
    const q = query(collection(db, 'posts', postId, 'reactions'), where('userId', '==', uid), limit(5));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data().type as ReactionType);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function togglePostReaction(
  postId: string,
  uid: string,
  type: ReactionType,
): Promise<{ added: boolean; likeCount: number; cryCount: number; laughCount: number }> {
  const path = `posts/${postId}`;
  const reactionId = `${uid}_${type}`;
  try {
    return await runTransaction(db, async (tx) => {
      const postRef = doc(db, 'posts', postId);
      const reactionRef = doc(db, 'posts', postId, 'reactions', reactionId);

      const postSnap = await tx.get(postRef);
      if (!postSnap.exists()) {
        throw new Error('Post nahi mila!');
      }
      const reactionSnap = await tx.get(reactionRef);
      const data = postSnap.data();

      let likeCount = Number(data.likeCount ?? 0);
      let cryCount = Number(data.cryCount ?? 0);
      let laughCount = Number(data.laughCount ?? 0);

      const added = !reactionSnap.exists();
      const delta = added ? 1 : -1;

      if (type === 'like') likeCount = Math.max(0, likeCount + delta);
      if (type === 'cry') cryCount = Math.max(0, cryCount + delta);
      if (type === 'laugh') laughCount = Math.max(0, laughCount + delta);

      const popularityScore = likeCount + cryCount + laughCount;

      if (added) {
        tx.set(reactionRef, {
          userId: uid,
          type,
          createdAt: serverTimestamp(),
        });
      } else {
        tx.delete(reactionRef);
      }

      tx.update(postRef, {
        likeCount,
        cryCount,
        laughCount,
        popularityScore,
        updatedAt: serverTimestamp(),
      });

      return { added, likeCount, cryCount, laughCount };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchComments(postId: string): Promise<PostComment[]> {
  const path = `posts/${postId}/comments`;
  try {
    const q = query(collection(db, 'posts', postId, 'comments'), orderBy('createdAt', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PostComment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addComment(
  postId: string,
  profile: UserPublicProfile,
  content: string,
): Promise<string> {
  const cleanContent = content.trim().slice(0, FIELD_LIMITS.COMMENT_MAX);
  if (cleanContent.length < FIELD_LIMITS.COMMENT_MIN) {
    throw new Error('Khaali comment nahi bhej sakte!');
  }
  const commentId = generateSafeId('cmt');
  const path = `posts/${postId}/comments/${commentId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'posts', postId, 'comments', commentId), {
      postId,
      authorId: profile.uid,
      authorNickname: profile.nickname,
      authorAvatarId: profile.avatarId,
      authorCity: profile.city,
      content: cleanContent,
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, 'posts', postId), {
      commentCount: increment(1),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return commentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteComment(postId: string, commentId: string): Promise<void> {
  const path = `posts/${postId}/comments/${commentId}`;
  try {
    const postRef = doc(db, 'posts', postId);
    const postSnap = await getDoc(postRef);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'posts', postId, 'comments', commentId));
    if (postSnap.exists() && Number(postSnap.data().commentCount ?? 0) > 0) {
      batch.update(postRef, {
        commentCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchConfessions(): Promise<AnonymousConfession[]> {
  const path = 'confessions';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AnonymousConfession, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createConfession(
  uid: string,
  moodTag: ConfessionMoodTag,
  content: string,
): Promise<string> {
  const cleanContent = content.trim().slice(0, FIELD_LIMITS.CONFESSION_MAX);
  if (cleanContent.length < FIELD_LIMITS.CONFESSION_MIN) {
    throw new Error('Kam se kam 5 characters ka confession likho!');
  }

  const confessionId = generateSafeId('conf');
  try {
    const statsRef = doc(db, 'stats', 'global');
    const statsSnap = await getDoc(statsRef);
    const batch = writeBatch(db);

    // Public anonymous document (zero author fields)
    batch.set(doc(db, 'confessions', confessionId), {
      moodTag,
      content: cleanContent,
      likeCount: 0,
      cryCount: 0,
      laughCount: 0,
      popularityScore: 0,
      createdAt: serverTimestamp(),
    });

    // Private admin-only accountability record
    batch.set(doc(db, 'confession_authors', confessionId), {
      confessionId,
      authorId: uid,
      createdAt: serverTimestamp(),
    });

    if (statsSnap.exists()) {
      batch.update(statsRef, {
        totalConfessions: increment(1),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return confessionId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `confessions/${confessionId}`);
  }
}

export async function fetchUserReactionsForConfession(
  confessionId: string,
  uid: string,
): Promise<ReactionType[]> {
  const path = `confessions/${confessionId}/reactions`;
  try {
    const q = query(collection(db, 'confessions', confessionId, 'reactions'), where('userId', '==', uid), limit(5));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data().type as ReactionType);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleConfessionReaction(
  confessionId: string,
  uid: string,
  type: ReactionType,
): Promise<{ added: boolean; likeCount: number; cryCount: number; laughCount: number }> {
  const path = `confessions/${confessionId}`;
  const reactionId = `${uid}_${type}`;
  try {
    return await runTransaction(db, async (tx) => {
      const confRef = doc(db, 'confessions', confessionId);
      const reactionRef = doc(db, 'confessions', confessionId, 'reactions', reactionId);

      const confSnap = await tx.get(confRef);
      if (!confSnap.exists()) {
        throw new Error('Confession nahi mila!');
      }
      const reactionSnap = await tx.get(reactionRef);
      const data = confSnap.data();

      let likeCount = Number(data.likeCount ?? 0);
      let cryCount = Number(data.cryCount ?? 0);
      let laughCount = Number(data.laughCount ?? 0);

      const added = !reactionSnap.exists();
      const delta = added ? 1 : -1;

      if (type === 'like') likeCount = Math.max(0, likeCount + delta);
      if (type === 'cry') cryCount = Math.max(0, cryCount + delta);
      if (type === 'laugh') laughCount = Math.max(0, laughCount + delta);

      const popularityScore = likeCount + cryCount + laughCount;

      if (added) {
        tx.set(reactionRef, {
          userId: uid,
          type,
          createdAt: serverTimestamp(),
        });
      } else {
        tx.delete(reactionRef);
      }

      tx.update(confRef, {
        likeCount,
        cryCount,
        laughCount,
        popularityScore,
      });

      return { added, likeCount, cryCount, laughCount };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitReport(
  reporterId: string,
  payload: {
    targetType: ReportTargetType;
    targetId: string;
    parentPostId?: string;
    targetPreview: string;
    reason: string;
  },
): Promise<void> {
  const cleanReason = payload.reason.trim().slice(0, FIELD_LIMITS.REPORT_MAX);
  if (cleanReason.length < FIELD_LIMITS.REPORT_MIN) {
    throw new Error('Kam se kam 3 characters mein reason likho.');
  }
  const reportId = generateSafeId('rep');
  const path = `reports/${reportId}`;
  try {
    const batch = writeBatch(db);
    const data: Record<string, unknown> = {
      reporterId,
      targetType: payload.targetType,
      targetId: payload.targetId,
      targetPreview: payload.targetPreview.slice(0, 160) || 'Reported content',
      reason: cleanReason,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (payload.parentPostId) {
      data.parentPostId = payload.parentPostId;
    }
    batch.set(doc(db, 'reports', reportId), data);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// -----------------------------------------------------------------------------
// Admin Dashboard Operations
// -----------------------------------------------------------------------------

export interface AdminMemberView {
  publicProfile: UserPublicProfile;
  privateProfile?: UserPrivateProfile;
}

export async function fetchAdminDashboardData(): Promise<{
  members: AdminMemberView[];
  posts: SinglesPost[];
  confessions: AnonymousConfession[];
  confessionAuthors: Record<string, ConfessionAuthorRecord>;
  reports: ModerationReport[];
  stats: GlobalStats;
}> {
  try {
    const [pubSnap, privSnap, postsSnap, confSnap, confAuthSnap, reportsSnap, stats] =
      await Promise.all([
        getDocs(query(collection(db, 'users_public'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'users_private'), limit(100))),
        getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'confessions'), orderBy('createdAt', 'desc'), limit(100))),
        getDocs(query(collection(db, 'confession_authors'), limit(100))),
        getDocs(query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(100))),
        fetchGlobalStats(),
      ]);

    const privMap = new Map<string, UserPrivateProfile>();
    privSnap.docs.forEach((d) => {
      privMap.set(d.id, d.data() as UserPrivateProfile);
    });

    const members: AdminMemberView[] = pubSnap.docs.map((d) => {
      const pub = d.data() as UserPublicProfile;
      return {
        publicProfile: pub,
        privateProfile: privMap.get(pub.uid),
      };
    });

    const posts = postsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SinglesPost, 'id'>),
    }));

    const confessions = confSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AnonymousConfession, 'id'>),
    }));

    const confessionAuthors: Record<string, ConfessionAuthorRecord> = {};
    confAuthSnap.docs.forEach((d) => {
      confessionAuthors[d.id] = {
        id: d.id,
        ...(d.data() as Omit<ConfessionAuthorRecord, 'id'>),
      };
    });

    const reports = reportsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ModerationReport, 'id'>),
    }));

    return { members, posts, confessions, confessionAuthors, reports, stats };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

export async function adminToggleBanMember(targetUid: string, isBanned: boolean): Promise<void> {
  const path = `users_public/${targetUid}`;
  try {
    await updateDoc(doc(db, 'users_public', targetUid), {
      isBanned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeletePost(postId: string): Promise<void> {
  const path = `posts/${postId}`;
  try {
    const statsRef = doc(db, 'stats', 'global');
    const statsSnap = await getDoc(statsRef);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'posts', postId));
    if (statsSnap.exists() && Number(statsSnap.data().totalPosts ?? 0) > 0) {
      batch.update(statsRef, {
        totalPosts: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminDeleteConfession(confessionId: string): Promise<void> {
  const path = `confessions/${confessionId}`;
  try {
    const statsRef = doc(db, 'stats', 'global');
    const statsSnap = await getDoc(statsRef);
    const batch = writeBatch(db);
    batch.delete(doc(db, 'confessions', confessionId));
    batch.delete(doc(db, 'confession_authors', confessionId));
    if (statsSnap.exists() && Number(statsSnap.data().totalConfessions ?? 0) > 0) {
      batch.update(statsRef, {
        totalConfessions: increment(-1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminUpdateReportStatus(
  reportId: string,
  status: ReportStatus,
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSeedStarterContent(adminProfile: UserPublicProfile): Promise<void> {
  try {
    const statsRef = doc(db, 'stats', 'global');
    const statsSnap = await getDoc(statsRef);
    const batch = writeBatch(db);

    const starterPosts: { category: ClubCategoryId; content: string }[] = [
      {
        category: 'boys_dard',
        content:
          'Raat ke 2 baje Spotify ne "Arijit Singh Sad Hits" play kar diya aur main bina wajah chhat pe jaake chaand ko ghoorne laga. Bhai, neend bhi seen-zone kar rahi hai.',
      },
      {
        category: 'girls_dard',
        content:
          'Mummy ne shaadi ka rishta bheja, ladke ka bio dekh ke laga HR round chal raha hai. Upar se crush ne 3 din baad "Haha nice" bheja hai.',
      },
      {
        category: 'one_sided',
        content:
          'Unki har Instagram story pe flame react karta hoon, aur woh bas meri chat archive mein rakh ke apni bestie ke saath coffee peeti hain. Dil se bura lagta hai bhai.',
      },
      {
        category: 'friendzone',
        content:
          'Maine poocha "Free ho Friday shaam?" Usne bola "Haan bestie! Mere aur Rohan ke breakup pe advice chahiye thi." Hey Bhagwan, utha le.',
      },
      {
        category: 'forever_single',
        content:
          'Mera phone mujhe pichle 4 saal se bas OTP aur Zomato ke "Miss you" notifications dikha raha hai. Pyaar gaya tel lene, main toh masala dosa khaane chala.',
      },
    ];

    starterPosts.forEach((p, idx) => {
      const id = generateSafeId(`seedp${idx}`);
      batch.set(doc(db, 'posts', id), {
        authorId: adminProfile.uid,
        authorNickname: adminProfile.nickname,
        authorCity: adminProfile.city,
        authorStatus: adminProfile.relationshipStatus,
        authorAvatarId: adminProfile.avatarId,
        category: p.category,
        content: p.content,
        likeCount: 0,
        cryCount: 0,
        laughCount: 0,
        commentCount: 0,
        popularityScore: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const starterConfessions: { moodTag: ConfessionMoodTag; content: string }[] = [
      {
        moodTag: 'Seen-Zone Trauma',
        content:
          'Maine crush ko galti se "Good morning" ke badle apna grocery list bhej diya. Usne "Pyaaz mehenga hai aajkal" reply kiya. Best conversation of my year.',
      },
      {
        moodTag: 'Shaadi Pressure',
        content:
          'Bua ji ne poocha "Koi pasand hai kya?" Maine jhooth bol diya "Haan career pe focus hai." Asliyat mein main 3 ghante se cat reels dekh raha hoon.',
      },
    ];

    starterConfessions.forEach((c, idx) => {
      const id = generateSafeId(`seedc${idx}`);
      batch.set(doc(db, 'confessions', id), {
        moodTag: c.moodTag,
        content: c.content,
        likeCount: 0,
        cryCount: 0,
        laughCount: 0,
        popularityScore: 0,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'confession_authors', id), {
        confessionId: id,
        authorId: adminProfile.uid,
        createdAt: serverTimestamp(),
      });
    });

    if (statsSnap.exists()) {
      batch.update(statsRef, {
        totalPosts: increment(starterPosts.length),
        totalConfessions: increment(starterConfessions.length),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'admin_seed_starter');
  }
}
