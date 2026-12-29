import { initCtx } from "#/db-context";
import { seedEntitiesAsync } from "#/default-entities";

import { createAllOutTestEntitiesAsync } from "./all-out/all-out-test-entities";
import { createGlobalMultiTestEntitiesAsync } from "./global-multies/global-multi-test-entities";
import { createLanTestEntitiesAsync } from "./lan/lan-test-entities";
import { createTestEntitiesAsync } from "./test-entities";
import { createTournamentTestEntitiesAsync } from "./tournaments/tournament-test-entities";

export async function setup() {
  await initCtx();
  await seedEntitiesAsync();
  await createTestEntitiesAsync();
  await createAllOutTestEntitiesAsync();
  await createLanTestEntitiesAsync();
  await createGlobalMultiTestEntitiesAsync();
  await createTournamentTestEntitiesAsync();
}
