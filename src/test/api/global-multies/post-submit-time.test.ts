vi.mock("node:worker_threads", () => ({
  parentPort: null,
  Worker: class {
    on() {
      return this;
    }

    postMessage() {}
  },
}));

import "dotenv/config";
import { BaseEntity } from "@mikro-orm/core";
import { Server } from "node:http";
import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it, vi } from "vitest";

import { app } from "#/app";
import { authService } from "#/auth/auth.service";
import { ctx } from "#/db-context";
import { GlobalMultiEventType } from "#/db-entities/GlobalMultiEvent";
import { User } from "#/db-entities/User";
import { envConfig } from "#/env-config";
import {
  EventEndedError,
  EventNotFoundError,
  EventNotStartedError,
  RegistrationNotFoundError,
  TempusServerNotFoundError,
} from "#/errors";
import { globalMultiesService } from "#/global-multies/global-multies.service";
import { GlobalMultiTimeSubmissionDto } from "#/global-multies/global-multies.types";
import { getAppError } from "#/middlewares/error-handler.middleware";
import { tempusService } from "#/tempus/tempus.service";
import { tomorrow, yesterday } from "#/test/test-dates";

import { testSoldierDivision, testUser1 } from "../test-entities";
import {
  createServerAsync,
  getSingleSseResponseAsync,
  setupApiTestSuiteAsync,
  teardownApiTestSuiteAsync,
} from "../util";

async function request({
  eventId,
  asUser,
  details,
}: {
  eventId: number;
  asUser?: User | undefined;
  details?: GlobalMultiTimeSubmissionDto["details"];
}) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (asUser) {
    headers["Authorization"] = "Bearer " + authService.getToken({ id: asUser.id });
  }

  return await getSingleSseResponseAsync(
    `http://localhost:4002/global-multies/events/${eventId}/submit-time`,
    {
      method: "POST",
      body: details
        ? {
            details,
          }
        : undefined,
      headers,
    },
  );
}

let server: Server;

const entities: BaseEntity[] = [];
describe("POST /global-multies/events/:eventId/submit-time", () => {
  beforeAll(async () => {
    server = await createServerAsync(4002);
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync(entities);
    server.close();
  });

  it("verifies submission when tempus map record happened during event", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
    });
    entities.push(event);
    const map = await ctx.globalMulties.maps.upsert({
      name: "soldier map",
      division: testSoldierDivision,
      event,
    });
    const participant = await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    const now = new Date();
    const completion = {
      prSeconds: {
        whole: 100,
        decimal: 11,
      },
      prTimestamp: now,
    };

    vi.spyOn(tempusService, "getCompletionAsync").mockResolvedValue(completion);

    const res = await request({ eventId: event.id, asUser: testUser1 });

    assert.deepStrictEqual(res, globalMultiesService.submissionVerified);
    const leaderboardItem = await ctx.globalMulties.leaderboard.findOne({ map });
    assert.isNotNull(leaderboardItem);
    assert.containSubset(leaderboardItem.serialize(), {
      participant: participant.id,
      verified: true,
      prSecondsWhole: completion.prSeconds.whole,
      prSecondsDecimal: completion.prSeconds.decimal,
    });
  }, 60_000);

  it("doesn't reject submission after event ended but extra minutes haven't passed yet", async () => {
    const oneMinuteBeforeExtraMinutesInThePast = new Date(
      new Date().getTime() - (envConfig.MONTHLY_SUBMISSION_EXTRA_MINUTES - 1) * 1000 * 60,
    );
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: oneMinuteBeforeExtraMinutesInThePast,
    });
    entities.push(event);
    await ctx.globalMulties.maps.upsert({
      name: "soldier map",
      division: testSoldierDivision,
      event,
    });
    await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    const completion = {
      prSeconds: {
        whole: 100,
        decimal: 11,
      },
      prTimestamp: new Date(`${yesterday} 11:00`),
    };
    vi.spyOn(tempusService, "getCompletionAsync").mockResolvedValue(completion);

    const res = await request({ eventId: event.id, asUser: testUser1 });

    assert.deepStrictEqual(res, globalMultiesService.submissionVerified);
  }, 60_000);

  it("accepts submission with details when tempus map record is faster than submitted time", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
    });
    entities.push(event);
    const map = await ctx.globalMulties.maps.upsert({
      name: "soldier map",
      division: testSoldierDivision,
      event,
    });
    const participant = await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    const now = new Date();
    const completion = {
      prSeconds: {
        whole: 100,
        decimal: 11,
      },
      prTimestamp: now,
    };
    vi.spyOn(tempusService, "getCompletionAsync").mockResolvedValue(completion);

    const tempusServerId = 62;
    const res = await request({
      eventId: event.id,
      asUser: testUser1,
      details: {
        timeSeconds: {
          whole: 110,
          decimal: 11,
        },
        tempusServerId,
      },
    });

    assert.deepStrictEqual(res, globalMultiesService.submissionAccepted);
    const leaderboardItem = await ctx.globalMulties.leaderboard.findOne({ map });
    assert.isNotNull(leaderboardItem);
    assert.containSubset(leaderboardItem.serialize(), {
      participant: participant.id,
      verified: false,
      prSecondsWhole: 110,
      prSecondsDecimal: 11,
    });
    const leaderSubmission = await ctx.globalMulties.leaderboardSubmissions.findOne({
      leaderboardItem,
    });
    assert.isNotNull(leaderSubmission);
    assert.containsSubset(leaderSubmission.serialize(), {
      event: event.id,
      tempusServerId,
    });
  }, 60_000);

  it("rejects submission when tempus map record doesn't exist", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
    });
    entities.push(event);
    const map = await ctx.globalMulties.maps.upsert({
      name: "soldier map",
      division: testSoldierDivision,
      event,
    });
    await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    vi.spyOn(tempusService, "getCompletionAsync").mockResolvedValue(null);

    const res = await request({ eventId: event.id, asUser: testUser1 });

    assert.deepStrictEqual(res, globalMultiesService.recordNotFound);
    const leaderboardItem = await ctx.globalMulties.leaderboard.findOne({ map });
    assert.notExists(leaderboardItem?.id);
  }, 60_000);

  it("rejects submisison when tempus map record happened before event started", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
    });
    entities.push(event);
    const map = await ctx.globalMulties.maps.upsert({
      name: "soldier map",
      division: testSoldierDivision,
      event,
    });
    await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    const completion = {
      prSeconds: {
        whole: 100,
        decimal: 11,
      },
      prTimestamp: new Date(`${yesterday} 09:00`),
    };
    vi.spyOn(tempusService, "getCompletionAsync").mockResolvedValue(completion);

    const res = await request({ eventId: event.id, asUser: testUser1 });

    assert.deepStrictEqual(res, globalMultiesService.recordOlderThanEvent);
    const leaderboardItem = await ctx.globalMulties.leaderboard.findOne({ map });
    assert.notExists(leaderboardItem?.id);
  }, 60_000);

  it("rejects submisison when tempus map record happened after event ended", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(),
    });
    entities.push(event);
    const map = await ctx.globalMulties.maps.upsert({
      name: "soldier map",
      division: testSoldierDivision,
      event,
    });
    await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    const completion = {
      prSeconds: {
        whole: 100,
        decimal: 11,
      },
      prTimestamp: new Date(event.end.getTime() + 1),
    };
    vi.spyOn(tempusService, "getCompletionAsync").mockResolvedValue(completion);

    const res = await request({ eventId: event.id, asUser: testUser1 });

    assert.deepStrictEqual(res, globalMultiesService.recordNewerThanEvent);
    const leaderboardItem = await ctx.globalMulties.leaderboard.findOne({ map });
    assert.notExists(leaderboardItem?.id);
  }, 60_000);

  it("rejects submission with details when tempus map record is slower than submitted time", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
    });
    entities.push(event);
    const map = await ctx.globalMulties.maps.upsert({
      name: "soldier map",
      division: testSoldierDivision,
      event,
    });
    await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    const completion = {
      prSeconds: {
        whole: 100,
        decimal: 11,
      },
      prTimestamp: new Date(),
    };
    vi.spyOn(tempusService, "getCompletionAsync").mockResolvedValue(completion);

    const res = await request({
      eventId: event.id,
      asUser: testUser1,
      details: {
        timeSeconds: {
          whole: 99,
          decimal: 11,
        },
        tempusServerId: 62,
      },
    });

    assert.deepStrictEqual(res, globalMultiesService.recordSlowerThanSubmission);
    const leaderboardItem = await ctx.globalMulties.leaderboard.findOne({ map });
    assert.notExists(leaderboardItem?.id);
  }, 60_000);

  it("returns event ended error when trying to submit to an event that ended and extra minutes passed", async () => {
    const extraMinutesInThePast = new Date(
      new Date().getTime() - envConfig.MONTHLY_SUBMISSION_EXTRA_MINUTES * 1000 * 60,
    );
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: extraMinutesInThePast,
    });
    entities.push(event);

    const res = await request({ eventId: event.id, asUser: testUser1 });

    assert.deepStrictEqual(res, getAppError(new EventEndedError(event.id, extraMinutesInThePast)));
  });

  it("returns event not found error when event doesn't exist", async () => {
    const res = await request({ eventId: 200_000, asUser: testUser1 });

    assert.deepStrictEqual(res, getAppError(new EventNotFoundError(200_000)));
  });

  it("returns event not started error when event hasn't started yet", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${tomorrow} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
    });
    entities.push(event);

    const res = await request({ eventId: event.id, asUser: testUser1 });

    assert.deepStrictEqual(res, getAppError(new EventNotStartedError(event.id, event.start)));
  });

  it("returns registration not found error when trying to submit time without registration", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
    });
    entities.push(event);

    const res = await request({ eventId: event.id, asUser: testUser1 });

    assert.deepStrictEqual(
      res,
      getAppError(new RegistrationNotFoundError({ user: testUser1, eventId: event.id })),
    );
  });

  it("returns tempus server not found error when tempus server doesn't exist", async () => {
    const event = await ctx.globalMulties.events.upsert({
      type: GlobalMultiEventType.SOLDIER,
      name: "global multi event",
      description: "description",
      start: new Date(`${yesterday} 10:00`),
      end: new Date(`${tomorrow} 16:00`),
    });
    entities.push(event);
    await ctx.globalMulties.maps.upsert({
      name: "soldier map",
      division: testSoldierDivision,
      event,
    });
    await ctx.globalMulties.participants.upsert({
      user: testUser1,
      division: testSoldierDivision,
      event,
    });
    const completion = {
      prSeconds: {
        whole: 100,
        decimal: 11,
      },
      prTimestamp: new Date(),
    };
    vi.spyOn(tempusService, "getCompletionAsync").mockResolvedValue(completion);

    const res = await request({
      eventId: event.id,
      asUser: testUser1,
      details: {
        timeSeconds: {
          whole: 110,
          decimal: 11,
        },
        tempusServerId: 200_000,
      },
    });

    assert.deepStrictEqual(res, getAppError(new TempusServerNotFoundError(200_000)));
  });

  it("returns unauthorized when user is not logged in", async () => {
    const res = await supertest(app).post(`/global-multies/events/200000/submit-time`);

    assert.equal(res.statusCode, 401);
  });
});
