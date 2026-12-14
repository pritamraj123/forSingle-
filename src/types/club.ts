export type GenderOption = 'Boy' | 'Girl' | 'Other';

export type RelationshipStatusOption =
  | 'Single Forever'
  | 'One-Sided Lover'
  | 'Recently Single'
  | 'Friendzoned';

export type ClubCategoryId =
  | 'boys_dard'
  | 'girls_dard'
  | 'one_sided'
  | 'friendzone'
  | 'forever_single';

export type ReactionType = 'like' | 'cry' | 'laugh';

export type ConfessionMoodTag =
  | 'Late Night Overthinking'
  | 'Seen-Zone Trauma'
  | 'Shaadi Pressure'
  | 'Clown Moment'
  | 'Chai & Cope';

export type ReportTargetType = 'post' | 'comment' | 'confession';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export const ADMIN_BOOTSTRAP_EMAIL = 'pritamrajsl21@gmail.com';

// Verbatim constraints synced with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  NICKNAME_MIN: 2,
  NICKNAME_MAX: 32,
  FULL_NAME_MIN: 2,
  FULL_NAME_MAX: 80,
  CITY_MIN: 2,
  CITY_MAX: 48,
  AGE_MIN: 18,
  AGE_MAX: 110,
  DIALOGUE_MIN: 3,
  DIALOGUE_MAX: 200,
  POST_MIN: 5,
  POST_MAX: 600,
  COMMENT_MIN: 1,
  COMMENT_MAX: 300,
  CONFESSION_MIN: 5,
  CONFESSION_MAX: 500,
  REPORT_MIN: 3,
  REPORT_MAX: 250,
} as const;

export interface MemeAvatar {
  id: string;
  label: string;
  emoji: string;
  imageSrc?: string;
  caption: string;
}

export const MEME_AVATARS: MemeAvatar[] = [
  {
    id: 'crying_chai',
    label: 'Aansu & Chai',
    emoji: '😭',
    imageSrc: '/src/assets/images/sticker_crying_chai_1797260648966.jpg',
    caption: 'Tissue packet khatam ho gaya',
  },
  {
    id: 'sakht_sunglasses',
    label: 'Sakht Launda/Laundi',
    emoji: '😎',
    imageSrc: '/src/assets/images/sticker_sakht_sunglasses_1797260650319.jpg',
    caption: 'Pighalna mana hai',
  },
  {
    id: 'friendzone_coffee',
    label: 'Bestie Forever',
    emoji: '🤡',
    imageSrc: '/src/assets/images/sticker_friendzone_coffee_1797260651120.jpg',
    caption: 'Tu mera best friend hai yaar',
  },
  {
    id: 'masala_chai_boss',
    label: 'Chai Paglu',
    emoji: '☕',
    imageSrc: '/src/assets/images/sticker_masala_chai_boss_1797260651282.jpg',
    caption: 'Ishq se zyada kadak adrak chai',
  },
  {
    id: 'ghost_emoji',
    label: 'Seen-Zone Bhoot',
    emoji: '👻',
    caption: 'Blue tick dekh ke gayab',
  },
  {
    id: 'broken_dil',
    label: 'Toota Hua Aashiq',
    emoji: '💔',
    caption: 'Dil ke tukde hazaar hue',
  },
  {
    id: 'skull_single',
    label: 'Forever Kankaal',
    emoji: '💀',
    caption: 'Kundli mein hi shani baitha hai',
  },
  {
    id: 'dramatic_nautanki',
    label: 'Drama Queen/King',
    emoji: '🎭',
    caption: 'Roz ek naya sad status',
  },
];

export interface FunnyClubInfo {
  id: ClubCategoryId;
  title: string;
  emoji: string;
  subtitle: string;
  vibeLine: string;
  accentColor: string;
  stickerSrc?: string;
}

export const FUNNY_CLUBS: FunnyClubInfo[] = [
  {
    id: 'boys_dard',
    title: 'Boys Ka Dard 💔',
    emoji: '💔',
    subtitle: 'Late night sad playlist, gym motivation, aur "Bhai wo online thi" moments.',
    vibeLine: 'Gym jaake bhi woh wapas nahi aayi.',
    accentColor: '#FF2E93',
    stickerSrc: '/src/assets/images/sticker_sakht_sunglasses_1797260650319.jpg',
  },
  {
    id: 'girls_dard',
    title: 'Girls Ka Dard 😭',
    emoji: '😭',
    subtitle: 'Dry replies, mixed signals, aur mummy ke "Shaadi kab karegi?" taunts.',
    vibeLine: 'Cute toh lag rahi hoon par reply kyun nahi aa raha?',
    accentColor: '#9D4EDD',
    stickerSrc: '/src/assets/images/sticker_crying_chai_1797260648966.jpg',
  },
  {
    id: 'one_sided',
    title: 'One-Sided Lovers 🥀',
    emoji: '🥀',
    subtitle: 'Unke har story pe heart react karna, aur unka "Haha thanks" bol ke chale jaana.',
    vibeLine: 'Dil mein shaadi kar li, par unko naam bhi yaad nahi.',
    accentColor: '#FFD166',
  },
  {
    id: 'friendzone',
    title: 'Friendzone Victims 😂',
    emoji: '😂',
    subtitle: '"Tum mere sabse acche dost ho" sunke muskurane waale mahaan log.',
    vibeLine: 'Date pe bulaya tha, unhone relationship advice maang li.',
    accentColor: '#38BDF8',
    stickerSrc: '/src/assets/images/sticker_friendzone_coffee_1797260651120.jpg',
  },
  {
    id: 'forever_single',
    title: 'Forever Single Club 💀',
    emoji: '💀',
    subtitle: 'Couple reels dekh ke phone ulta rakh dene waali legendary janta.',
    vibeLine: 'Meri pyaar ki file Bhagwan ne recycle bin mein daal di.',
    accentColor: '#FB7185',
    stickerSrc: '/src/assets/images/sticker_masala_chai_boss_1797260651282.jpg',
  },
];

export const DAILY_FUNNY_QUOTES: { quote: string; author: string }[] = [
  { quote: 'Relationship status: Bhagwan bharose.', author: 'Baba Singleanand' },
  { quote: 'Crush online hai, par reply offline hai.', author: 'Seen-Zone Samrat' },
  { quote: 'Single rehna meri choice nahi, circumstances hain.', author: 'Kismat Ka Maara' },
  { quote: 'Pyaar nahi mila, par memes bahut mile.', author: 'Meme Mantri' },
  { quote: 'Mummy kehti hain nazar lag gayi, par shayad shakal hi aisi hai.', author: 'Honest Aashiq' },
  { quote: 'Typing... dekh ke dil garden-garden hua, phir unhone "Hmm" bheja.', author: 'Delulu President' },
  { quote: 'Mera soulmate shayad Google Maps pe rasta bhatak gaya hai.', author: 'GPS Victim' },
  { quote: 'Valentine week mein main bas saste chocolates ka intezaar karta hoon.', author: '15 Feb Bargain Hunter' },
  { quote: 'Woh bolti thi "You deserve better", aur khud kisi toxic ke saath bhaag gayi.', author: 'Friendzone Awardee' },
  { quote: 'Jitna time maine crush ki story stalk karne mein lagaya, UPSC nikal jaata.', author: 'Midnight Philosopher' },
];

export const CONFESSION_MOODS: ConfessionMoodTag[] = [
  'Late Night Overthinking',
  'Seen-Zone Trauma',
  'Shaadi Pressure',
  'Clown Moment',
  'Chai & Cope',
];

export const RELATIONSHIP_STATUSES: RelationshipStatusOption[] = [
  'Single Forever',
  'One-Sided Lover',
  'Recently Single',
  'Friendzoned',
];

export const GENDER_OPTIONS: GenderOption[] = ['Boy', 'Girl', 'Other'];

export interface UserPublicProfile {
  uid: string;
  nickname: string;
  gender: GenderOption;
  city: string;
  relationshipStatus: RelationshipStatusOption;
  sadDialogue: string;
  avatarId: string;
  isBanned: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateProfile {
  uid: string;
  email: string;
  fullName: string;
  age: number;
  acceptedGuidelines: boolean;
  role: 'member' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GlobalStats {
  totalSingles: number;
  boysInPain: number;
  girlsInPain: number;
  waitingForLove: number;
  totalPosts: number;
  totalConfessions: number;
}

export interface SinglesPost {
  id: string;
  authorId: string;
  authorNickname: string;
  authorCity: string;
  authorStatus: RelationshipStatusOption;
  authorAvatarId: string;
  category: ClubCategoryId;
  content: string;
  likeCount: number;
  cryCount: number;
  laughCount: number;
  commentCount: number;
  popularityScore: number;
  createdAt?: unknown;
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorNickname: string;
  authorAvatarId: string;
  authorCity: string;
  content: string;
  createdAt?: unknown;
}

export interface AnonymousConfession {
  id: string;
  moodTag: ConfessionMoodTag;
  content: string;
  likeCount: number;
  cryCount: number;
  laughCount: number;
  popularityScore: number;
  createdAt?: unknown;
}

export interface ConfessionAuthorRecord {
  id: string;
  confessionId: string;
  authorId: string;
  createdAt?: unknown;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  parentPostId?: string;
  targetPreview: string;
  reason: string;
  status: ReportStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function getMemeAvatar(avatarId?: string): MemeAvatar {
  return MEME_AVATARS.find((a) => a.id === avatarId) ?? MEME_AVATARS[0];
}

export function getClubInfo(categoryId: ClubCategoryId): FunnyClubInfo {
  return FUNNY_CLUBS.find((c) => c.id === categoryId) ?? FUNNY_CLUBS[0];
}

export function formatRelativeHinglish(timestamp: unknown): string {
  if (!timestamp) return 'Abhi abhi';
  let date: Date | null = null;
  if (typeof timestamp === 'object' && timestamp !== null && 'toDate' in timestamp && typeof (timestamp as { toDate: () => Date }).toDate === 'function') {
    date = (timestamp as { toDate: () => Date }).toDate();
  } else if (timestamp instanceof Date) {
    date = timestamp;
  }
  if (!date) return 'Abhi abhi';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Abhi abhi';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m pehle`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h pehle`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d pehle`;
}
