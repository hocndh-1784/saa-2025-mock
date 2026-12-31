/*
 * Stand-in icons for the kudos card. MoMorph returns no icon artwork, so these
 * are plain shapes; none of them is the design's icon. They carry no text,
 * because the control around them holds the accessible name.
 */

type IconProps = {
  className?: string;
};

export const HeartIcon = ({ className }: IconProps) => (
  <svg
    width="32"
    height="32"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    <path d="M12 21S3 14.5 3 8.5c0-3 2.500-5 5-5 1.700 0 3.100.9 4 2.300.9-1.400 2.300-2.300 4-2.300 2.500 0 5 2 5 5 0 6-9 12.500-9 12.500z" />
  </svg>
);

export const StarIcon = ({ className }: IconProps) => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    <path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z" />
  </svg>
);

export const LinkIcon = ({ className }: IconProps) => (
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
    <path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1" />
  </svg>
);

export const SentArrowIcon = ({ className }: IconProps) => (
  <svg
    width="32"
    height="32"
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
    <path d="M4 12h16M14 6l6 6-6 6" />
  </svg>
);
