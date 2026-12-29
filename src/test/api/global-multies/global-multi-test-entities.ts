import { ctx } from "#/db-context";
import { GlobalMultiEvent, GlobalMultiEventType } from "#/db-entities/GlobalMultiEvent";
import { GlobalMultiLeaderboardItem } from "#/db-entities/GlobalMultiLeaderboardItem";
import { GlobalMultiMap } from "#/db-entities/GlobalMultiMap";
import { GlobalMultiParticipant } from "#/db-entities/GlobalMultiParticipant";
import { GlobalMultiPrize } from "#/db-entities/GlobalMultiPrize";

import { testSoldierDivision, testUser1, testUser2 } from "../test-entities";

export let testGlobalMultiEvent: GlobalMultiEvent;
export let testGlobalMultiMap: GlobalMultiMap;
export let testGlobalMultiParticipant1: GlobalMultiParticipant;
export let testGlobalMultiParticipant2: GlobalMultiParticipant;
export let testGlobalMultiLeaderboardItem1: GlobalMultiLeaderboardItem;
export let testGlobalMultiLeaderboardItem2: GlobalMultiLeaderboardItem;
export let testGlobalMultiPrize1: GlobalMultiPrize;
export let testGlobalMultiPrize2: GlobalMultiPrize;

export async function createGlobalMultiTestEntitiesAsync() {
  testGlobalMultiEvent = await ctx.globalMulties.events.upsert({
    id: 100_000,
    type: GlobalMultiEventType.SOLDIER,
    name: "global multi event",
    description: "globalMulti event description",
    start: new Date("2030-01-01 10:00"),
    end: new Date("2030-01-31 16:00"),
    canceled: false,
  });

  testGlobalMultiMap = await ctx.globalMulties.maps.upsert({
    id: 100_000,
    name: "global multi map",
    division: testSoldierDivision,
    event: testGlobalMultiEvent,
  });

  [testGlobalMultiPrize1, testGlobalMultiPrize2] = await ctx.globalMulties.prizes.upsertMany([
    {
      id: 100_001,
      placement: 1,
      keyAmount: 5,
      division: testSoldierDivision,
      event: testGlobalMultiEvent,
    },
    {
      id: 100_002,
      placement: 2,
      keyAmount: 3,
      division: testSoldierDivision,
      event: testGlobalMultiEvent,
    },
  ]);

  [testGlobalMultiParticipant1, testGlobalMultiParticipant2] =
    await ctx.globalMulties.participants.upsertMany([
      {
        id: 100_001,
        user: testUser1,
        division: testSoldierDivision,
        event: testGlobalMultiEvent,
        resigned: false,
      },
      {
        id: 100_002,
        user: testUser2,
        division: testSoldierDivision,
        event: testGlobalMultiEvent,
        resigned: false,
      },
    ]);

  [testGlobalMultiLeaderboardItem1, testGlobalMultiLeaderboardItem2] =
    await ctx.globalMulties.leaderboard.upsertMany([
      {
        id: 100_001,
        prSecondsWhole: 301,
        prSecondsDecimal: 11,
        prTimestamp: new Date("2030-01-01 11:11"),
        participant: testGlobalMultiParticipant1,
        map: testGlobalMultiMap,
        verified: true,
      },
      {
        id: 100_002,
        prSecondsWhole: 302,
        prSecondsDecimal: 22,
        prTimestamp: new Date("2030-01-01 11:12"),
        participant: testGlobalMultiParticipant2,
        map: testGlobalMultiMap,
        verified: false,
      },
    ]);
}
