/*
 * Stand-in icons for the Spotlight. MoMorph returns no icon artwork, so these
 * are plain shapes; none of them is the design's icon. They carry no text,
 * because the control around them holds the accessible name.
 */

const lineIcon = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
} as const;

export const SearchIcon = () => (
  <svg width="16" height="16" {...lineIcon}>
    <circle cx="11" cy="11" r="7" />
    <path d="M16 16l5 5" />
  </svg>
);

export const PanZoomIcon = () => (
  <svg width="30" height="30" {...lineIcon}>
    <path d="M12 3v18M3 12h18" />
    <path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
  </svg>
);
