interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="8" fill="#1D63DC" />
        <path
          d="M8.5 19.5L11.2 18.7L18.9 11C19.5 10.4 19.5 9.4 18.9 8.8C18.3 8.2 17.3 8.2 16.7 8.8L9 16.5L8.5 19.5Z"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M15.6 10L17.8 12.2"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M14.5 19.5H19.5"
          stroke="#BFDBFE"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-display font-semibold tracking-tight text-[#0F223A] text-[15px] md:text-[16px]">
        {compact ? 'Grammar Fixer' : 'Grammar and Clarity Fixer'}
      </span>
    </span>
  );
}
