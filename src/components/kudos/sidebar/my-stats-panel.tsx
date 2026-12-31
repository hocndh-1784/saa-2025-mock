"use client";

import { useLayoutEffect, useRef } from "react";

import { useAppModals } from "../../../features/modals/app-modal-context";
import type { MyStats } from "../../../features/profile/my-stats-query";
import { GiftIcon } from "./sidebar-icons";
import { sidebarPanelStyle, sidebarTitleTextStyle } from "./sidebar-panel-style";

export type MyStatsLabels = {
  kudosReceived: string;
  kudosSent: string;
  heartsReceived: string;
  boxesOpened: string;
  boxesUnopened: string;
  openGift: string;
};

export type MyStatsPanelProps = {
  stats: MyStats;
  labels: MyStatsLabels;
};

const kudosRows = ["kudosReceived", "kudosSent", "heartsReceived"] as const;
const boxRows = ["boxesOpened", "boxesUnopened"] as const;

function StatRow({ label, value }: { label: string; value: number }) {
  return (
    <p className="flex min-h-10 items-center justify-between gap-2">
      <span className={`min-w-0 ${sidebarTitleTextStyle}`}>{label}</span>
      <span className="shrink-0 text-right text-[32px] leading-10 text-(--saa-color-text-primary-1)">{value}</span>
    </p>
  );
}

export function MyStatsPanel({ stats, labels }: MyStatsPanelProps) {
  const { open } = useAppModals();
  const panelRef = useRef<HTMLDivElement>(null);
  const giftButtonRef = useRef<HTMLButtonElement>(null);
  const hasNoBox = stats.boxesUnopened < 1;

  // New numbers can disable the button while it has the focus, which the browser would then drop.
  useLayoutEffect(() => {
    if (hasNoBox && document.activeElement === giftButtonRef.current) {
      panelRef.current?.focus();
    }
  }, [hasNoBox]);

  return (
    <div ref={panelRef} tabIndex={-1} className={`${sidebarPanelStyle} flex flex-col gap-4 p-6`}>
      {kudosRows.map((key) => (
        <StatRow key={key} label={labels[key]} value={stats[key]} />
      ))}
      <hr className="h-px w-full border-0 bg-(--saa-color-divider)" />
      {boxRows.map((key) => (
        <StatRow key={key} label={labels[key]} value={stats[key]} />
      ))}
      <button
        ref={giftButtonRef}
        type="button"
        disabled={hasNoBox}
        onClick={() => open("secret-box")}
        className={`flex min-h-[60px] w-full items-center justify-center gap-2 rounded-(--saa-radius-8) bg-(--saa-color-button-primary-bg) p-4 text-(--saa-color-button-primary-text) hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${sidebarTitleTextStyle}`}
      >
        {labels.openGift}
        <GiftIcon />
      </button>
    </div>
  );
}
