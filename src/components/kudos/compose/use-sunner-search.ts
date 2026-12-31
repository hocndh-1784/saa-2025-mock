import { useCallback, useEffect, useRef, useState } from "react";

import type { SunnerHit } from "../../../features/sunners/search-sunners-query";
import type { ComposeActionHandlers } from "./compose-copy";

const searchDelayMs = 200;

export type SunnerSearch = {
  hits: SunnerHit[];
  /** Asks for the Sunners of a term after a short pause. An older answer never replaces a newer one. */
  request: (term: string) => void;
  clear: () => void;
};

export function useSunnerSearch(search: ComposeActionHandlers["searchSunners"]): SunnerSearch {
  const [hits, setHits] = useState<SunnerHit[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ticket = useRef(0);

  const cancel = useCallback(() => {
    ticket.current += 1;
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const clear = useCallback(() => {
    cancel();
    setHits([]);
  }, [cancel]);

  const request = useCallback(
    (term: string) => {
      cancel();
      if (term.trim() === "") {
        setHits([]);
        return;
      }
      const mine = ticket.current;
      timer.current = setTimeout(() => {
        void search(term)
          .then((result) => (result.ok ? result.data : []))
          .catch(() => [])
          .then((found) => {
            if (ticket.current === mine) {
              setHits(found);
            }
          });
      }, searchDelayMs);
    },
    [cancel, search],
  );

  useEffect(() => cancel, [cancel]);

  return { hits, request, clear };
}
