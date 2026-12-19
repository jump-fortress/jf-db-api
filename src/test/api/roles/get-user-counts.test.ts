import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";
import { headAdminRole, userRole } from "#/default-entities";
import { RoleUserCount } from "#/roles/roles.types";

import { setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request() {
  return supertest(app).get("/roles/user-counts");
}

describe("GET /roles/user-counts", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync();
  });

  it("returns user counts for roles", async () => {
    const res = await request();

    assert.equal(res.statusCode, 200);
    assert.deepStrictEqual(Object.keys(res.body[0]), ["roleId", "userCount"]);
    assert.containsSubset(res.body, [
      {
        roleId: headAdminRole.id,
      },
      {
        roleId: userRole.id,
      },
    ]);
  });
});
