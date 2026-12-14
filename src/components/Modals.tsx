import { X } from 'lucide-react';
import { useState } from 'react';
import { submitReport } from '../services/clubService.ts';
import { FIELD_LIMITS, type ReportTargetType } from '../types/club.ts';

interface ReportModalProps {
  target: {
    targetType: ReportTargetType;
    targetId: string;
    parentPostId?: string;
    targetPreview: string;
  } | null;
  reporterUid: string | null;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function ReportModal({ target, reporterUid, onClose, onToast }: ReportModalProps) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!target) return null;

  const quickReasons = [
    'Abusive language / gaali-galoch',
    'Spam ya promotional link',
    'Harassment ya personal attack',
    'Inappropriate / unsafe content',
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!reporterUid) {
      setError('Report karne ke liye login hona zaroori hai.');
      return;
    }
    const clean = reason.trim();
    if (clean.length < FIELD_LIMITS.REPORT_MIN) {
      setError('Kam se kam 3 characters mein reason likho.');
      return;
    }
    setSubmitting(true);
    try {
      await submitReport(reporterUid, { ...target, reason: clean });
      setReason('');
      onToast('Shukriya! Report admin team ko bhej di gayi hai 🚩');
      onClose();
    } catch {
      setError('Report submit nahi ho paayi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="comic-card w-full max-w-md rounded-2xl p-6 relative space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close report modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#A79BC8] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-extrabold text-white">Content Report Karo 🚩</h3>
        <p className="text-xs text-[#C4B5FD] bg-[#0D0A1A] border border-[#2E244D] rounded-xl p-3 truncate">
          &ldquo;{target.targetPreview}&rdquo;
        </p>

        <div className="flex flex-wrap gap-2">
          {quickReasons.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setReason(r)}
              className="px-2.5 py-1 rounded-lg bg-[#241B40] hover:bg-[#2E244D] text-[11px] font-semibold text-[#D8CCF8] cursor-pointer"
            >
              {r}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={FIELD_LIMITS.REPORT_MAX}
            rows={3}
            placeholder="Kya dikkat hai is post/comment mein? Detail likho..."
            className="w-full rounded-xl bg-[#0D0A1A] border-2 border-[#2E244D] focus:border-[#FF2E93] p-3 text-sm text-white outline-none resize-none"
          />
          {error && <p className="text-xs font-semibold text-[#FB7185]">{error}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#2E244D] text-xs font-bold text-[#C4B5FD] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="comic-btn px-4 py-2 rounded-xl bg-[#FF2E93] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Bhej rahe hain...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface PolicyModalProps {
  mode: 'privacy' | 'guidelines' | null;
  onClose: () => void;
}

export function PolicyModal({ mode, onClose }: PolicyModalProps) {
  if (!mode) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="comic-card w-full max-w-lg rounded-2xl p-6 sm:p-7 relative space-y-4 max-h-[85vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close legal modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-[#A79BC8] hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {mode === 'privacy' ? (
          <>
            <h3 className="text-2xl font-extrabold text-white">Privacy Policy 🔒</h3>
            <div className="space-y-3 text-sm text-[#D8CCF8] leading-relaxed">
              <p>
                <strong>1. Email &amp; Real Name 100% Private:</strong> Aapka email address, poora
                naam, aur exact age sirf verification aur security ke liye private database mein
                rehta hai. Public wall par sirf aapka Nickname, City, Status aur Meme Avatar
                dikhega.
              </p>
              <p>
                <strong>2. Anonymous Confessions:</strong> Confession Box mein bheje gaye raaz
                publicly bina kisi nickname ya profile link ke dikhte hain. Author ID sirf abuse
                moderation ke liye admin-only backend mein store hota hai.
              </p>
              <p>
                <strong>3. 18+ Adult Policy:</strong> Ye community strictly 18+ adults ke liye hai.
              </p>
            </div>
          </>
        ) : (
          <>
            <h3 className="text-2xl font-extrabold text-white">Community Guidelines 📜</h3>
            <div className="space-y-3 text-sm text-[#D8CCF8] leading-relaxed">
              <p>
                <strong>1. Comedy &amp; Entertainment Only:</strong> &ldquo;Hey Bhagwan, Utha
                Le&rdquo; sirf ek light-hearted desi meme theme hai. Self-harm, suicide, ya kisi bhi
                tarah ki violence ko promote karna strictly prohibited hai.
              </p>
              <p>
                <strong>2. No Harassment or Doxxing:</strong> Kisi ka asli naam, phone number, ya
                private chat screenshot leak karna mana hai. Abuse karne wale accounts turant ban
                kar diye jayenge.
              </p>
              <p>
                <strong>3. Report &amp; Help Keep It Fun:</strong> Agar koi post ya comment toxic
                lage toh turant 🚩 Report button dabao.
              </p>
            </div>
          </>
        )}

        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="comic-btn px-5 py-2 rounded-xl bg-[#FFD166] text-[#0D0A1A] text-xs font-extrabold cursor-pointer"
          >
            Samajh Gaya 👍
          </button>
        </div>
      </div>
    </div>
  );
}
