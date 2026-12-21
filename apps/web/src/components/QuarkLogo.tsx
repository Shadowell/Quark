import { cn } from '../lib/utils';

interface QuarkLogoProps {
  size?: number;
  className?: string;
}

/**
 * Quark Logo #06 — Modular Monolith (积木重构 Q).
 * Light mode: obsidian squircle with white modular Q & blue tail accent.
 * Dark mode: inverted crisp white squircle with obsidian Q & constant blue accent.
 */
export function QuarkLogo({ size = 24, className }: QuarkLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect
        width="48"
        height="48"
        rx="12"
        className="fill-[#0B0D12] dark:fill-[#F8FAFC]"
      />
      <path
        d="M12 18C12 13.582 15.582 10 20 10H30C34.418 10 38 13.582 38 18V22H31V18.5C31 17.672 30.328 17 29.5 17H20.5C19.672 17 19 17.672 19 18.5V29.5C19 30.328 19.672 31 20.5 31H24V38H20C15.582 38 12 34.418 12 30V18Z"
        className="fill-white dark:fill-[#0B0D12]"
      />
      <path
        d="M31 25H38V30C38 31.8 37.4 33.4 36.4 34.7L31 29.3V25Z"
        className="fill-white/72 dark:fill-[#0B0D12]/72"
      />
      <path d="M27.2 31L34.2 38H39L32 31H27.2Z" fill="#3B82F6" />
    </svg>
  );
}
