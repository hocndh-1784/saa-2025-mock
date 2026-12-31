"use client";

import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type AppModalName = "compose" | "rules" | "secret-box";

export type AppModals = {
  /** The modal that is open, or null. At most one is open at a time. */
  openModal: AppModalName | null;
  open: (name: AppModalName) => void;
  close: () => void;
};

const AppModalContext = createContext<AppModals | null>(null);

/** Holds which app modal is open. The modals themselves arrive in later phases. */
export function AppModalProvider({ children }: { children: ReactNode }) {
  const [openModal, setOpenModal] = useState<AppModalName | null>(null);

  const value = useMemo<AppModals>(
    () => ({ openModal, open: setOpenModal, close: () => setOpenModal(null) }),
    [openModal],
  );

  return <AppModalContext.Provider value={value}>{children}</AppModalContext.Provider>;
}

export function useAppModals(): AppModals {
  const context = useContext(AppModalContext);
  if (!context) {
    throw new Error("useAppModals needs an AppModalProvider above it.");
  }
  return context;
}
