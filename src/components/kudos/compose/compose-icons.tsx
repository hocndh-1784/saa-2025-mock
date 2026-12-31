import type { ReactNode } from "react";

/*
 * Stand-in line icons for the compose modal, drawn here because MoMorph
 * returns no icon artwork. None of them is the design's icon.
 */

type IconProps = { className?: string };

function LineIcon({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {children}
    </svg>
  );
}

export const BoldIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />
  </LineIcon>
);

export const ItalicIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M10 5h8M6 19h8M14 5l-4 14" />
  </LineIcon>
);

export const StrikeIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M4 12h16M16 7a4 3 0 0 0-4-2c-3 0-4 1.500-4 3M8 17a4 3 0 0 0 4 2c3 0 4-1.500 4-3" />
  </LineIcon>
);

export const NumberedListIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M10 6h10M10 12h10M10 18h10M4 5l1-1v4M4 16h2l-2 3h2" />
  </LineIcon>
);

export const LinkIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1" />
    <path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1" />
  </LineIcon>
);

export const QuoteIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M5 16V11a4 4 0 0 1 4-4M5 16h4v-4H5M14 16V11a4 4 0 0 1 4-4M14 16h4v-4h-4" />
  </LineIcon>
);

export const PlusIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M12 5v14M5 12h14" />
  </LineIcon>
);

export const SendIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M21 3L10 14M21 3l-7 18-4-7-7-4z" />
  </LineIcon>
);

export const CheckIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M5 12l5 5 9-10" />
  </LineIcon>
);
