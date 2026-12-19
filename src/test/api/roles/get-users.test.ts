import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";
import { userRole } from "#/default-entities";
import { getAppError } from "#/middlewares/error-handler.middleware";
import { RoleNotFoundError } from "#/roles/roles.errors";

import { testUser1, testUser2 } from "../test-entities";
import { setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request(roleId: number | string) {
  return supertest(app).get(`/roles/${roleId}/users`);
}

describe("GET /roles/:roleId/users", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync();
  });

  it("returns users in a role", async () => {
    const res = await request(userRole.id);

    assert.equal(res.statusCode, 200);
    assert.deepStrictEqual(Object.keys(res.body[0]), ["id", "steam64Id", "name", "avatar"]);
    assert.containsSubset(res.body, [{ id: testUser1.id }, { id: testUser2.id }]);
  });

  it("returns role not found error when role doesn't exist", async () => {
    const res = await request(200_000);

    assert.equal(res.statusCode, 404);
    assert.deepStrictEqual(res.body, getAppError(new RoleNotFoundError(200_000)));
  });
});
