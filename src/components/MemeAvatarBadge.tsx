import { getMemeAvatar } from '../types/club.ts';

interface MemeAvatarBadgeProps {
  avatarId?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function MemeAvatarBadge({ avatarId, size = 'md' }: MemeAvatarBadgeProps) {
  const avatar = getMemeAvatar(avatarId);

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 text-lg rounded-lg'
      : size === 'lg'
        ? 'w-16 h-16 text-3xl rounded-xl'
        : 'w-11 h-11 text-xl rounded-xl';

  return (
    <div
      className={`${sizeClass} shrink-0 overflow-hidden bg-[#241B40] border-2 border-[#FFD166] flex items-center justify-center relative select-none`}
      title={avatar.label}
    >
      {avatar.imageSrc ? (
        <img
          src={avatar.imageSrc}
          alt={avatar.label}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      ) : null}
      <span
        className={avatar.imageSrc ? 'sr-only' : 'leading-none'}
        aria-hidden={Boolean(avatar.imageSrc)}
      >
        {avatar.emoji}
      </span>
    </div>
  );
}
