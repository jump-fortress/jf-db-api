import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";
import { UserNotFoundError } from "#/errors";
import { getAppError } from "#/middlewares/error-handler.middleware";

import { testDemomanDivision, testSoldierDivision, testUser1 } from "../test-entities";
import { setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request(userId: number | string) {
  return supertest(app).get(`/users/${userId}`);
}

describe("GET /users/:userId", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync();
  });

  it("returns the user", async () => {
    const res = await request(testUser1.id);

    assert.equal(res.statusCode, 200);
    assert.containSubset(res.body, {
      id: testUser1.id,
      tempusId: testUser1.tempusId,
      tempusIdStatus: testUser1.tempusIdStatus,
      role: {
        id: testUser1.role.$.id,
        level: testUser1.role.$.level,
        name: testUser1.role.$.name,
      },
      claims: [],
      soldierDivision: {
        id: testSoldierDivision.id,
        name: testSoldierDivision.name,
        color: testSoldierDivision.color,
      },
      demomanDivision: {
        id: testDemomanDivision.id,
        name: testDemomanDivision.name,
        color: testDemomanDivision.color,
      },
    });
  });

  it("returns user not found error when user doesn't exist", async () => {
    const res = await request(200_000);

    assert.equal(res.statusCode, 404);
    assert.deepStrictEqual(res.body, getAppError(new UserNotFoundError(200_000)));
  });
});
