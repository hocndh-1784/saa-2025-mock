import { beforeAll, describe } from "vitest";

import { registerAnonymousReaderCases } from "./data-layer/anonymous-reader-cases";
import { registerCardShapeCases } from "./data-layer/card-shape-cases";
import { registerFeedPageCases } from "./data-layer/feed-page-cases";
import { registerFilterCases } from "./data-layer/filter-cases";
import { registerHeartCases } from "./data-layer/heart-cases";
import { registerHighlightCases } from "./data-layer/highlight-cases";
import { registerListCases } from "./data-layer/lists-cases";
import { registerMyDataCases } from "./data-layer/my-data-cases";
import { registerSearchCases } from "./data-layer/search-cases";
import { registerSecretBoxCases } from "./data-layer/secret-box-cases";
import { registerOwnHiddenKudosCases } from "./data-layer/own-hidden-kudos-cases";
import { registerSendBodyCases } from "./data-layer/send-body-cases";
import { registerSendCases } from "./data-layer/send-cases";
import { registerUploadCases } from "./data-layer/upload-cases";
import { connectToLocalSupabase, type LocalSupabaseTestClients } from "./support/local-supabase-test-clients";
import { isolateKudosState } from "./support/kudos-db-snapshot";

// One entry file for every Phase 10 data-layer test. It signs in at most three
// synthetic accounts (sunner-01, sunner-03, sunner-39), once each, so the local
// auth limit of 30 sign-ins per 5 minutes is not reached.
describe("kudos data layer against the local Supabase", () => {
  let clients: LocalSupabaseTestClients;

  beforeAll(() => {
    clients = connectToLocalSupabase();
  });

  isolateKudosState(() => clients.serviceRole);

  const getClients = () => clients;

  registerFeedPageCases(getClients);
  registerFilterCases(getClients);
  registerHighlightCases(getClients);
  registerCardShapeCases(getClients);
  registerMyDataCases(getClients);
  registerAnonymousReaderCases(getClients);
  registerListCases(getClients);
  registerSearchCases(getClients);
  registerSendCases(getClients);
  registerSendBodyCases(getClients);
  registerOwnHiddenKudosCases(getClients);
  registerHeartCases(getClients);
  registerSecretBoxCases(getClients);
  registerUploadCases(getClients);
});
