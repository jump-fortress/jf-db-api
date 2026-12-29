import { BaseEntity } from "@mikro-orm/core";
import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";
import { ctx } from "#/db-context";
import { GlobalMultiEventType } from "#/db-entities/GlobalMultiEvent";
import { EventNotFoundError, EventStartedInPastError } from "#/errors";
import { getAppError } from "#/middlewares/error-handler.middleware";
import { yesterday } from "#/test/test-dates";

import { testHeadAdmin, testSoldierDivision, testUser1 } from "../test-entities";
import { loginAs, setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request(eventId: number) {
  return supertest(app).delete(`/global-multies/events/${eventId}`);
}

const entities: BaseEntity[] = [];

describe("DELETE /global-multies/events/:eventId", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync(entities);
  });

  it("deletes event, its maps, participants, prizes and leaderboard entries", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "event to delete",
      start: new Date("2030-01-01 10:00"),
      end: new Date("2030-01-31 16:00"),
    });
    const map = await ctx.globalMulties.maps.upsert({
      name: "map to delete",
      division: testSoldierDivision,
      event,
    });
    const participant = await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    await ctx.globalMulties.prizes.upsert({
      placement: 1,
      keyAmount: 5,
      division: testSoldierDivision,
      event,
    });
    const leaderboardItem = await ctx.globalMulties.leaderboard.upsert({
      prSecondsWhole: 301,
      prSecondsDecimal: 11,
      prTimestamp: new Date("2030-01-01 11:11"),
      participant,
      map,
      verified: true,
    });
    await ctx.globalMulties.leaderboardSubmissions.upsert({
      submissionTimestamp: new Date("2030-01-01 11:12"),
      tempusServerId: 62,
      leaderboardItem,
      event,
    });

    const res = await loginAs(testHeadAdmin, request(event.id));

    assert.equal(res.statusCode, 204);
    const deletedEvent = await ctx.globalMulties.events.findOne({ id: event.id });
    assert.notExists(deletedEvent?.id);
    const deletedMaps = await ctx.globalMulties.maps.find({ event });
    assert.isEmpty(deletedMaps);
    const deletedParticipants = await ctx.globalMulties.participants.find({ event });
    assert.isEmpty(deletedParticipants);
    const deletedPrizes = await ctx.globalMulties.prizes.find({ event });
    assert.isEmpty(deletedPrizes);
    const deletedLeaderboardItems = await ctx.globalMulties.leaderboard.find({ map });
    assert.isEmpty(deletedLeaderboardItems);
    const deletedSubmissions = await ctx.globalMulties.leaderboardSubmissions.find({ event });
    assert.isEmpty(deletedSubmissions);
  });

  it("returns event started in past error when trying to delete an event that started in the past", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      description: "past event",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${yesterday} 16:00`),
    });
    entities.push(event);

    const res = await loginAs(testHeadAdmin, request(event.id));

    assert.equal(res.status, 403);
    assert.deepStrictEqual(
      res.body,
      getAppError(new EventStartedInPastError(event.id, event.start)),
    );
  });

  it("returns event not found error when event doesn't exist", async () => {
    const res = await loginAs(testHeadAdmin, request(200_000));

    assert.equal(res.statusCode, 404);
    assert.deepStrictEqual(res.body, getAppError(new EventNotFoundError(200_000)));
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
