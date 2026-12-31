import { ComposePill } from "./compose-pill";

export type KudosBannerProps = {
  title: string;
  /** Accessible name of the KUDOS logo. */
  logoLabel: string;
  pillLabel: string;
};

/**
 * Rows A and A.1: the page title, the KUDOS logo under it and the pill that
 * opens the compose modal. The logo artwork is not available, so its lettering
 * is drawn as text in the fallback font and named as one image.
 */
export function KudosBanner({ title, logoLabel, pillLabel }: KudosBannerProps) {
  return (
    <div className="flex flex-col gap-16">
      <div className="flex flex-col items-start gap-2.5">
        <h1 className="text-(length:--saa-type-36-size) leading-(--saa-type-36-line) text-(--saa-color-text-primary-1)">
          {title}
        </h1>
        <div
          role="img"
          aria-label={logoLabel}
          className="max-w-full overflow-x-clip text-[length:clamp(64px,12vw,140px)] leading-[0.75] font-normal tracking-[-0.13em] text-[#dbd1c1]"
        >
          <span aria-hidden="true">KUDOS</span>
        </div>
      </div>
      <ComposePill label={pillLabel} />
    </div>
  );
}
