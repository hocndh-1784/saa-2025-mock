import { getTranslations } from "next-intl/server";

import { getSpotlight } from "@/features/spotlight/spotlight-query";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

import { SpotlightBoard } from "./spotlight-board";
import { SpotlightNotice } from "./spotlight-frame";
import { buildSpotlightBoard } from "./spotlight-nodes";

/** Reads the published kudos as the signed-in caller and hands the browser names, places and times only. */
export async function SpotlightBoardLoader() {
  const client = await createSupabaseServerClient();
  const [spotlight, t, errors] = await Promise.all([
    getSpotlight(client),
    getTranslations("spotlight"),
    getTranslations("errors"),
  ]);
  if (!spotlight.ok) {
    return <SpotlightNotice>{errors("unexpected")}</SpotlightNotice>;
  }

  return (
    <SpotlightBoard
      total={t("total", { count: String(spotlight.data.total) })}
      board={buildSpotlightBoard(spotlight.data.receivers)}
      labels={{
        search: t("search"),
        panZoom: t("panZoom"),
        canvas: t("canvasLabel"),
        empty: t("empty"),
        noMatch: t("noMatch"),
      }}
    />
  );
}
