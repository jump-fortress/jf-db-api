import { BaseEntity } from "@mikro-orm/core";
import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";
import { ctx } from "#/db-context";
import { GlobalMultiEventType } from "#/db-entities/GlobalMultiEvent";
import { EventEndedError, EventNotFoundError } from "#/errors";
import { getAppError } from "#/middlewares/error-handler.middleware";
import { tomorrow, yesterday } from "#/test/test-dates";

import { testHeadAdmin, testUser1 } from "../test-entities";
import { loginAs, setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request(eventId: number, canceled?: boolean) {
  return supertest(app).post(`/global-multies/events/${eventId}/set-canceled`).send({ canceled });
}

const entities: BaseEntity[] = [];

describe("POST /global-multies/events/:eventId/set-canceled", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync(entities);
  });

  it("sets event canceled state", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${tomorrow} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
      canceled: true,
    });
    entities.push(event);

    const res = await loginAs(testHeadAdmin, request(event.id, false));

    assert(res.ok);
    assert.isFalse(event.canceled);
  });

  it("returns event ended error when trying to set canceled state of an event that has ended", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${yesterday} 16:00`),
    });
    entities.push(event);

    const res = await loginAs(testHeadAdmin, request(event.id, true));

    assert.equal(res.statusCode, 403);
    assert.deepStrictEqual(res.body, getAppError(new EventEndedError(event.id, event.end)));
  });

  it("returns event not found error when event doesn't exist", async () => {
    const res = await loginAs(testHeadAdmin, request(200_000, true));

    assert.equal(res.statusCode, 404);
    assert.deepStrictEqual(res.body, getAppError(new EventNotFoundError(200_000)));
  });

  it("returns bad request when canceled is missing", async () => {
    const res = await loginAs(testHeadAdmin, request(200_000));

    assert.equal(res.statusCode, 400);
  });

  it("returns unauthorized when user is not logged in", async () => {
    const res = await request(200_000);

    assert.equal(res.statusCode, 401);
  });

  it("returns forbidden when user can't manage events", async () => {
    const res = await loginAs(testUser1, request(200_000));

    assert.equal(res.statusCode, 403);
  });
});
