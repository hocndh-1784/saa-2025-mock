import type { ReactNode } from "react";

/*
 * Stand-in line icons. MoMorph returns no icon artwork, so these are plain
 * shapes drawn here; none of them is the design's icon. They carry no text and
 * no title, because the control around them holds the accessible name.
 */

type IconProps = {
  className?: string;
};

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

export const BellIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </LineIcon>
);

export const ChevronDownIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M7 10l5 5 5-5" />
  </LineIcon>
);

export const ChevronRightIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M10 7l5 5-5 5" />
  </LineIcon>
);

export const ArrowUpRightIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M7 17L17 7" />
    <path d="M9 7h8v8" />
  </LineIcon>
);

export const UserIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20a8 8 0 0 1 16 0" />
  </LineIcon>
);

export const PencilIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M4 20l1-4L16 5l3 3L8 19z" />
  </LineIcon>
);

export const RulesIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M9 8h6M9 12h6M9 16h3" />
  </LineIcon>
);

export const CloseIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
  </LineIcon>
);

export const TargetIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3" />
  </LineIcon>
);

export const DiamondIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M6 4h12l4 6-10 11L2 10z" />
    <path d="M2 10h20" />
  </LineIcon>
);

export const LicenseIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="12" cy="9" r="5" />
    <path d="M9 13l-2 8 5-3 5 3-2-8" />
  </LineIcon>
);

export const SignInProviderIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M20 12a8 8 0 1 1-2.4-5.7" />
    <path d="M20 12h-8" />
  </LineIcon>
);
