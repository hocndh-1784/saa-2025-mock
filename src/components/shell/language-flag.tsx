import type { Locale } from "../../lib/locale/locale-cookie";

const flagFrame = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
  focusable: false,
} as const;

/**
 * Stand-in flag drawings. The design's flag artwork is not available, so the
 * colours here are the flags' own and not design tokens.
 */
export function LanguageFlag({ locale }: { locale: Locale }) {
  if (locale === "en") {
    return (
      <svg {...flagFrame}>
        <rect x="2" y="5" width="20" height="14" rx="1" fill="#012169" />
        <path d="M2 5l20 14M22 5L2 19" stroke="#ffffff" strokeWidth="2.4" />
        <path d="M12 5v14M2 12h20" stroke="#ffffff" strokeWidth="4.6" />
        <path d="M12 5v14M2 12h20" stroke="#c8102e" strokeWidth="2.6" />
      </svg>
    );
  }
  return (
    <svg {...flagFrame}>
      <rect x="2" y="5" width="20" height="14" rx="1" fill="#da251d" />
      <path
        d="M12 7.8l1.03 3.17h3.33l-2.69 1.96 1.03 3.17L12 14.14l-2.7 1.96 1.03-3.17-2.69-1.96h3.33z"
        fill="#ffff00"
      />
    </svg>
  );
}
