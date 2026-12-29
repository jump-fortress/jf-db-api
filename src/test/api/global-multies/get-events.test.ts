import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";

import { setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";
import { testGlobalMultiEvent } from "./global-multi-test-entities";

function request() {
  return supertest(app).get("/global-multies/events");
}

describe("GET /global-multies/events", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync();
  });

  it("returns event previews", async () => {
    const res = await request();

    assert(res.ok);
    assert.containsSubset(res.body, [
      {
        id: testGlobalMultiEvent.id,
        type: testGlobalMultiEvent.type,
        name: testGlobalMultiEvent.name,
        description: testGlobalMultiEvent.description,
        start: testGlobalMultiEvent.start.toISOString(),
        end: testGlobalMultiEvent.end.toISOString(),
        canceled: testGlobalMultiEvent.canceled,
      },
    ]);
  });
});
