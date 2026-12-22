import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";

import { testDemomanDivision, testSoldierDivision } from "../test-entities";
import { setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request() {
  return supertest(app).get("/divisions/user-counts");
}

describe("GET /divisions/user-counts", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync();
  });

  it("returns user counts for divisions", async () => {
    const res = await request();

    assert.equal(res.statusCode, 200);
    assert.deepStrictEqual(Object.keys(res.body[0]), ["id", "userCount"]);
    assert.containsSubset(res.body, [
      {
        id: testSoldierDivision.id,
      },
      {
        id: testDemomanDivision.id,
      },
    ]);
  });
});
