import { Menu, ShieldAlert, X } from 'lucide-react';
import { useState } from 'react';
import type { UserPublicProfile } from '../types/club.ts';

export type ActiveSection = 'home' | 'wall' | 'clubs' | 'confessions' | 'admin';

interface NavbarProps {
  activeView: ActiveSection;
  isSignedIn: boolean;
  isRegistered: boolean;
  isAdmin: boolean;
  profile: UserPublicProfile | null;
  onNavigate: (section: ActiveSection) => void;
  onOpenAuthModal: () => void;
  onSignOut: () => void;
}

export function Navbar({
  activeView,
  isSignedIn,
  isRegistered,
  isAdmin,
  profile,
  onNavigate,
  onOpenAuthModal,
  onSignOut,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: ActiveSection; label: string }[] = [
    { id: 'home', label: 'Adda Home' },
    { id: 'wall', label: 'Singles Wall' },
    { id: 'clubs', label: 'Dard Clubs' },
    { id: 'confessions', label: 'Confessions' },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: 'Admin' });
  }

  const handleLinkClick = (id: ActiveSection) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const primaryLabel = !isSignedIn
    ? 'Register Karo 😂'
    : !isRegistered
      ? 'Finish Signup'
      : profile?.nickname || 'Mera Profile';

  return (
    <header className="sticky top-0 z-40 bg-[#0D0A1A]/95 backdrop-blur-md border-b-2 border-[#2E244D]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="text-lg sm:text-xl font-extrabold tracking-tight text-[#F7F4FF] hover:text-[#FFD166] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Hey Bhagwan, Utha Le 😂
        </button>

        {/* Zone 2: 4–5 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#C4B5FD]">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'text-[#FFD166] underline decoration-2 underline-offset-8 decoration-[#FF2E93]'
                    : 'hover:text-white'
                }`}
              >
                {item.id === 'admin' && <ShieldAlert className="w-4 h-4 text-[#FF2E93]" />}
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAuthModal}
            className="comic-btn px-4 py-2 rounded-xl bg-[#FF2E93] text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] truncate"
          >
            {primaryLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 rounded-lg border-2 border-[#2E244D] text-[#F7F4FF] hover:border-[#FF2E93] cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t-2 border-[#2E244D] bg-[#18122B] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-xl font-semibold text-sm cursor-pointer ${
                activeView === item.id
                  ? 'bg-[#2E244D] text-[#FFD166]'
                  : 'text-[#C4B5FD] hover:bg-[#241B40]'
              }`}
            >
              {item.label}
            </button>
          ))}
          {isSignedIn && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onSignOut();
              }}
              className="block w-full text-left px-3 py-2.5 rounded-xl font-semibold text-sm text-[#FB7185] hover:bg-[#241B40] cursor-pointer"
            >
              Logout Karo 👋
            </button>
          )}
        </div>
      )}
    </header>
  );
}
