"use client";

const MAIL_PILL_CLASS =
  "inline-flex items-center overflow-hidden rounded-full bg-white text-neutral-900 font-inter font-semibold text-base sm:text-lg shadow-lg hover:bg-neutral-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80";

export function MailPill({ className = "" }: { className?: string }) {
  return (
    <a
      href="mailto:info@stardour.com"
      className={`${MAIL_PILL_CLASS} ${className}`}
    >
      <span className="py-3 pl-5 pr-4 sm:py-3.5 sm:pl-6 sm:pr-5">
        info@stardour.com
      </span>
      <span className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 mr-1.5 sm:mr-2">
        <svg
          className="h-5 w-5 sm:h-6 sm:w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      </span>
    </a>
  );
}
