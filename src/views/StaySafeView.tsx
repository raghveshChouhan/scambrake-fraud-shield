import {
  Bot,
  ExternalLink,
  KeyRound,
  Link2Off,
  PhoneCall,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';

const SAFETY_CARDS = [
  {
    title: 'Recognise phishing',
    Icon: Link2Off,
    bullets: [
      'Watch out for urgent messages claiming your bank account, SIM, or electricity will be cut off today.',
      'Check website addresses carefully: scammers use lookalike links like sbi-kyc-update.in instead of official bank apps.',
      'Banks and government offices never ask you to update KYC through an SMS or WhatsApp link.',
    ],
    remember: 'Always open your official bank app directly instead of tapping a link in an SMS.',
  },
  {
    title: 'Avoid impersonation scams',
    Icon: UserCheck,
    bullets: [
      'Scammers pretend to be TRAI, Police, CBI, Customs, or Courier staff claiming a parcel in your name has illegal items.',
      'There is no such thing as a "Digital Arrest" over a phone or video call.',
      'Real officers never tell you to stay on video call, hide from family, or transfer money to "verify" innocence.',
    ],
    remember: 'Hang up calmly right away and tell a family member or call 1930.',
  },
  {
    title: 'Protect personal information',
    Icon: KeyRound,
    bullets: [
      'Never share an OTP, UPI PIN, ATM PIN, CVV, or net-banking password with anyone—even if they sound polite.',
      'You never need to enter your UPI PIN or approve a collect request to receive a refund or prize.',
      'Do not install screen-sharing apps like AnyDesk or TeamViewer when told by a stranger.',
    ],
    remember: 'Entering a UPI PIN only sends money out—it is never needed to receive money.',
  },
  {
    title: 'Recognise AI-powered scams',
    Icon: Bot,
    bullets: [
      'Scammers can copy a relative’s or friend’s voice from social media videos to ask for urgent hospital or bail money.',
      'Fake video calls may look slightly blurry or avoid answering personal family questions.',
      'Pause if someone insists on secrecy or demands money within minutes.',
    ],
    remember: 'Hang up and call your family member back on their saved phone number to confirm.',
  },
  {
    title: "What to do if you're targeted",
    Icon: ShieldAlert,
    bullets: [
      'Stop replying, stop any ongoing payment, and take screenshots of the chat, number, and transaction ID.',
      'If you already shared an OTP or clicked a link, call your bank immediately to freeze your card and UPI.',
      'Warn elderly parents and relatives in your family WhatsApp group using the exact number or trick used.',
    ],
    remember: 'Do not feel embarrassed—reporting quickly within the first hour gives the best chance to recover funds.',
  },
];

export function StaySafeView({ onOpenFamilyCode }: { onOpenFamilyCode?: () => void }) {
  return (
    <div className="space-y-8">
      <div className="max-w-3xl space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Stay Safe: Simple Rules for Everyday Protection
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300">
          No account or login needed. Keep these five plain-language rules handy and share them with
          your parents and family.
        </p>
      </div>

      {/* 5 Visual Safety Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {SAFETY_CARDS.map((card, idx) => {
          const Icon = card.Icon;
          return (
            <article
              key={card.title}
              className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-5 ${
                idx === 4 ? 'md:col-span-2' : ''
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-slate-50">
                    {card.title}
                  </h2>
                </div>

                <ul className="space-y-2 text-base text-slate-700 dark:text-slate-300 list-disc pl-5">
                  {card.bullets.map((bullet) => (
                    <li key={bullet} className="leading-relaxed">
                      {bullet}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 px-4 py-3 text-sm text-slate-800 dark:text-slate-200">
                  <span className="font-bold text-blue-800 dark:text-blue-300">Remember: </span>
                  <span>{card.remember}</span>
                </div>
                {card.title === 'Recognise AI-powered scams' && onOpenFamilyCode && (
                  <button
                    type="button"
                    onClick={onOpenFamilyCode}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Set Up Weekly Family Safe Code</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Prominent Emergency Block */}
      <section
        aria-label="Emergency cyber crime help"
        className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/80 rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
              Official Government of India Emergency Help
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-50">
              National Cyber Crime Helpline: 1930
            </h2>
            <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
              If money has been debited or you shared your OTP/PIN, call 1930 immediately or file a
              complaint at the National Cyber Crime Reporting Portal.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <a
              href="tel:1930"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Call 1930 Now</span>
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-white dark:bg-slate-900 border border-red-300 dark:border-red-700 hover:bg-red-100/50 dark:hover:bg-red-950 text-red-800 dark:text-red-200 text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <span>cybercrime.gov.in</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* First 3 steps if you've been scammed */}
        <div className="bg-white dark:bg-slate-900 border border-red-200/80 dark:border-red-900/70 rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-50 mb-3">
            First 3 steps if you&apos;ve been scammed
          </h3>
          <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm sm:text-base text-slate-800 dark:text-slate-200">
            <li className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <span className="font-bold text-red-700 dark:text-red-400 block mb-1">
                1. Stop all payments
              </span>
              <span>
                End the call, close any screen-sharing app, and freeze your bank card or UPI ID.
              </span>
            </li>
            <li className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <span className="font-bold text-red-700 dark:text-red-400 block mb-1">
                2. Call 1930 immediately
              </span>
              <span>
                Reporting fast helps authorities put a hold on the scammer&apos;s bank account.
              </span>
            </li>
            <li className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <span className="font-bold text-red-700 dark:text-red-400 block mb-1">
                3. File a report with screenshots
              </span>
              <span>
                Save screenshots of SMS, WhatsApp chats, phone numbers, and transaction receipts at
                cybercrime.gov.in.
              </span>
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
}
