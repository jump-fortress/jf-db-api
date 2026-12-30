import { BaseEntity } from "@mikro-orm/core";
import supertest from "supertest";
import { afterAll, assert, beforeAll, describe, it } from "vitest";

import { app } from "#/app";
import { ctx } from "#/db-context";
import { DuplicateError, ParticipantsNotFoundError } from "#/errors";
import { getAppError } from "#/middlewares/error-handler.middleware";
import { SetDisqualificationsDto } from "#/types";

import { testHeadAdmin, testUser1, testUser2 } from "../test-entities";
import { loginAs, setupApiTestSuiteAsync, teardownApiTestSuiteAsync } from "../util";

function request(setDisqualifications?: SetDisqualificationsDto) {
  return supertest(app).post("/tournaments/set-disqualifications").send(setDisqualifications);
}

const entities: BaseEntity[] = [];

describe("POST /tournaments/set-disqualifications", () => {
  beforeAll(async () => {
    await setupApiTestSuiteAsync();
  });

  afterAll(async () => {
    await teardownApiTestSuiteAsync(entities);
  });

  it("sets participant disqualifications", async () => {
    const event = await ctx.tournaments.events.upsert({
      type: "soldier",
      name: "tournament event",
      description: "description",
      start: new Date("2030-01-01 10:00"),
    });
    entities.push(event);
    const [participant1, participant2] = await ctx.tournaments.participants.upsertMany([
      {
        user: testUser1,
        event,
        disqualified: false,
      },
      {
        user: testUser2,
        event,
        disqualified: true,
      },
    ]);

    const res = await loginAs(
      testHeadAdmin,
      request({
        disqualifiedParticipantIds: [participant1.id],
        requalifiedParticipantIds: [participant2.id],
      }),
    );

    assert(res.ok);
    assert.isTrue(participant1.disqualified);
    assert.isFalse(participant2.disqualified);
  });

  it("returns validation error when there are duplicate participants", async () => {
    const res = await loginAs(
      testHeadAdmin,
      request({
        disqualifiedParticipantIds: [200_000],
        requalifiedParticipantIds: [200_000],
      }),
    );

    assert.equal(res.status, 400);
    assert.deepStrictEqual(res.body, getAppError(new DuplicateError("Participant", [200_000])));
  });

  it("returns bad request when body is incorrect", async () => {
    const res = await loginAs(testHeadAdmin, request());

    assert.equal(res.statusCode, 400);
  });

  it("returns participants not found error when participant doesn't exist", async () => {
    const res = await loginAs(
      testHeadAdmin,
      request({
        disqualifiedParticipantIds: [200_000],
        requalifiedParticipantIds: [],
      }),
    );

    assert.equal(res.statusCode, 404);
    assert.deepStrictEqual(res.body, getAppError(new ParticipantsNotFoundError([200_000])));
  });

  it("returns unauthorized when user is not logged in", async () => {
    const res = await request();

    assert.equal(res.statusCode, 401);
  });

  it("returns forbidden when user can't manage events", async () => {
    const res = await loginAs(testUser1, request());

    assert.equal(res.statusCode, 403);
  });
});
