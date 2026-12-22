import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";
import { DivisionNotFoundError } from "#/divisions/divisions.errors";
import { getAppError } from "#/middlewares/error-handler.middleware";

import { testSoldierDivision, testUser1, testUser2 } from "../test-entities";
import { setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request(divisionId: number) {
  return supertest(app).get(`/divisions/${divisionId}/users`);
}

describe("GET /divisions/users", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync();
  });

  it("returns users in division", async () => {
    const res = await request(testSoldierDivision.id);

    assert.equal(res.statusCode, 200);
    assert.deepStrictEqual(Object.keys(res.body[0]), ["id", "steam64Id", "name", "avatar"]);
    assert.containsSubset(res.body, [{ id: testUser1.id }, { id: testUser2.id }]);
  });

  it("returns division not found error when role doesn't exist", async () => {
    const res = await request(200_000);

    assert.equal(res.statusCode, 404);
    assert.deepStrictEqual(res.body, getAppError(new DivisionNotFoundError(200_000)));
  });
});
