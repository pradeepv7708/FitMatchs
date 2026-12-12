import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', onClick }) => {
  const textSize =
    size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-xl' : 'text-2xl';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center gap-2.5 text-left focus:outline-none"
      aria-label="FitMatch Home"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1C1B19]/15 bg-[#1C1B19] text-[#FAF8F5] transition-transform duration-200 group-hover:scale-105">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 7h16" />
          <path d="M4 7v10" />
          <path d="M20 7v10" />
          <path d="M8 7v4" />
          <path d="M12 7v6" />
          <path d="M16 7v4" />
        </svg>
      </span>
      <span className={`font-editorial font-semibold tracking-tight text-[#1C1B19] ${textSize}`}>
        Fit<span className="italic font-medium text-[#6E6A63]">Match</span>
      </span>
    </button>
  );
};
