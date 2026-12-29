import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";

import { testAllOutEvent } from "../all-out/all-out-test-entities";
import { testGlobalMultiEvent } from "../global-multies/global-multi-test-entities";
import { testLanEvent } from "../lan/lan-test-entities";
import { testTournamentEvent } from "../tournaments/tournament-test-entities";
import { setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request() {
  return supertest(app).get("/events");
}

describe("GET /events", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync();
  });

  it("returns event previews with their event types", async () => {
    const res = await request();

    assert(res.ok);
    assert.containsSubset(res.body, [
      {
        type: "global-multi",
        event: {
          id: testGlobalMultiEvent.id,
          name: testGlobalMultiEvent.name,
          type: testGlobalMultiEvent.type,
          description: testGlobalMultiEvent.description,
          start: testGlobalMultiEvent.start.toISOString(),
          end: testGlobalMultiEvent.end.toISOString(),
          canceled: testGlobalMultiEvent.canceled,
        },
      },
      {
        type: "lan",
        event: {
          id: testLanEvent.id,
          name: testLanEvent.name,
          start: testLanEvent.start.toISOString(),
          canceled: testLanEvent.canceled,
        },
      },
      {
        type: "all-out",
        event: {
          id: testAllOutEvent.id,
          start: testAllOutEvent.stage1Start.toISOString(),
          end: testAllOutEvent.stage3End.toISOString(),
          canceled: testAllOutEvent.canceled,
        },
      },
      {
        type: "tournament",
        event: {
          id: testTournamentEvent.id,
          type: testTournamentEvent.type,
          start: testTournamentEvent.start.toISOString(),
          end: testTournamentEvent.end?.toISOString(),
          canceled: testTournamentEvent.canceled,
        },
      },
    ]);
  });
});
