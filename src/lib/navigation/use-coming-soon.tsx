"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export const comingSoonToastMs = 3000;

type ComingSoonContextValue = {
  showComingSoon: () => void;
  registerMenuCloser: (close: () => void) => () => void;
};

const ComingSoonContext = createContext<ComingSoonContextValue | null>(null);

function useComingSoonContext(): ComingSoonContextValue {
  const context = useContext(ComingSoonContext);
  if (!context) {
    throw new Error("The coming-soon hooks need a ComingSoonProvider above them.");
  }
  return context;
}

type ComingSoonProviderProps = {
  /** The toast text in the current language, passed down from the server. */
  message: string;
  children: ReactNode;
};

/**
 * Owns the one "coming soon" toast of the app. A destination that has no
 * screen yet calls `useComingSoon()`: the toast shows for three seconds, every
 * registered menu closes, and nothing navigates.
 */
export function ComingSoonProvider({ message, children }: ComingSoonProviderProps) {
  const [isVisible, setIsVisible] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuClosers = useRef(new Set<() => void>());

  const showComingSoon = useCallback(() => {
    for (const close of menuClosers.current) {
      close();
    }
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
    }
    setIsVisible(true);
    hideTimer.current = setTimeout(() => setIsVisible(false), comingSoonToastMs);
  }, []);

  const registerMenuCloser = useCallback((close: () => void) => {
    const closers = menuClosers.current;
    closers.add(close);
    return () => {
      closers.delete(close);
    };
  }, []);

  useEffect(
    () => () => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
    },
    [],
  );

  const value = useMemo(() => ({ showComingSoon, registerMenuCloser }), [showComingSoon, registerMenuCloser]);

  return (
    <ComingSoonContext.Provider value={value}>
      {children}
      <div role="status" className="coming-soon-toast">
        {isVisible ? message : null}
      </div>
    </ComingSoonContext.Provider>
  );
}

/** Returns the function to call when a destination resolves to `coming-soon`. */
export function useComingSoon(): () => void {
  return useComingSoonContext().showComingSoon;
}

/** For a menu: `close` runs whenever the coming-soon toast is shown. */
export function useCloseOnComingSoon(close: () => void): void {
  const { registerMenuCloser } = useComingSoonContext();
  useEffect(() => registerMenuCloser(close), [registerMenuCloser, close]);
}
