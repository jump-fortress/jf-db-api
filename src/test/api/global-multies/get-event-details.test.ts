import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";
import { EventNotFoundError } from "#/errors";
import { getAppError } from "#/middlewares/error-handler.middleware";

import { testSoldierDivision } from "../test-entities";
import { setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";
import {
  testGlobalMultiEvent,
  testGlobalMultiMap,
  testGlobalMultiPrize1,
  testGlobalMultiPrize2,
} from "./global-multi-test-entities";

function request(eventId: number) {
  return supertest(app).get(`/global-multies/events/${eventId}`);
}

describe("GET /global-multies/events/:eventId", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync();
  });

  it("returns event details", async () => {
    const res = await request(testGlobalMultiEvent.id);

    assert(res.ok);
    assert.deepStrictEqual(res.body, {
      id: testGlobalMultiEvent.id,
      type: testGlobalMultiEvent.type,
      name: testGlobalMultiEvent.name,
      canceled: testGlobalMultiEvent.canceled,
      description: testGlobalMultiEvent.description,
      start: testGlobalMultiEvent.start.toISOString(),
      end: testGlobalMultiEvent.end.toISOString(),
      maps: [
        {
          id: testGlobalMultiMap.id,
          name: testGlobalMultiMap.name,
          division: {
            id: testSoldierDivision.id,
            name: testSoldierDivision.name,
            color: testSoldierDivision.color,
          },
        },
      ],
      prizes: [
        {
          division: {
            id: testSoldierDivision.id,
            name: testSoldierDivision.name,
            color: testSoldierDivision.color,
          },
          keyAmounts: [testGlobalMultiPrize1.keyAmount, testGlobalMultiPrize2.keyAmount],
        },
      ],
    });
  });

  it("returns event not found error when event doesn't exist", async () => {
    const res = await request(200_000);

    assert.equal(res.statusCode, 404);
    assert.deepStrictEqual(res.body, getAppError(new EventNotFoundError(200_000)));
  });
});
