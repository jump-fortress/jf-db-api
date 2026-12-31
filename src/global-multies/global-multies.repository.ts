import { Loaded, Reference, wrap } from "@mikro-orm/core";

import { ctx } from "#/db-context";
import { Division } from "#/db-entities/Division";
import { GlobalMultiEvent } from "#/db-entities/GlobalMultiEvent";
import { GlobalMultiLeaderboardItem } from "#/db-entities/GlobalMultiLeaderboardItem";
import { GlobalMultiLeaderboardSubmission } from "#/db-entities/GlobalMultiLeaderboardSubmission";
import { GlobalMultiMap } from "#/db-entities/GlobalMultiMap";
import { GlobalMultiParticipant } from "#/db-entities/GlobalMultiParticipant";
import { User } from "#/db-entities/User";
import { setDivisionMapsAsync } from "#/helpers/division-map.helper";
import { CreateDivisionMapDto, Registration } from "#/types";

import { CreateGlobalMultiEventDto, CreateGlobalMultiPrize } from "./global-multies.types";

export const globalMultiesRepository = {
  async getAllEventsAsync() {
    return await ctx.globalMulties.events.findAll({ orderBy: { start: "DESC" } });
  },

  async getEventByIdAsync(eventId: number) {
    return await ctx.globalMulties.events.findOne(
      { id: eventId },
      {
        populate: ["globalMultiMapCollection.division", "globalMultiPrizeCollection.division"],
        orderBy: { globalMultiPrizeCollection: { placement: "ASC" } },
      },
    );
  },

  async getParticipantAsync(eventId: number, user: User) {
    return await ctx.globalMulties.participants.findOne({ event: eventId, user });
  },

  async getAllEventParticipantsAsync(eventId: number) {
    return await ctx.globalMulties.participants.find(
      { event: eventId },
      { populate: ["division", "user"] },
    );
  },

  async getLeaderboardAsync(mapId: number) {
    const [items] = await ctx.globalMulties.leaderboard.findAndCount(
      { map: mapId, participant: { resigned: false } },
      {
        populate: ["participant.user.steam64Id"],
        orderBy: { prSecondsWhole: "ASC", prSecondsDecimal: "ASC" },
      },
    );

    return items;
  },

  async getLeaderboardItemsAsync(itemIds: number[]) {
    return await ctx.globalMulties.leaderboard.find({ id: { $in: itemIds } });
  },

  async getLeaderboardItemAsync(itemId: number) {
    return await ctx.globalMulties.leaderboard.findOne({ id: itemId });
  },

  async getAllLeaderboardSubmissionsAsync() {
    return await ctx.globalMulties.leaderboardSubmissions.findAll({
      populate: ["leaderboardItem.map.name", "leaderboardItem.participant.user.steam64Id", "event"],
    });
  },

  async getLeaderboardSubmissionsByIdsAsync(submissionIds: number[]) {
    return await ctx.globalMulties.leaderboardSubmissions.find({ id: { $in: submissionIds } });
  },

  async mapExistsAsync(mapId: number) {
    return (await ctx.globalMulties.maps.findOne({ id: mapId })) !== null;
  },

  async registrationExistsAsync(registration: Registration) {
    return !!(await ctx.globalMulties.participants.findOne({
      user: registration.user,
      event: registration.eventId,
    }));
  },

  async usersHaveEventDivisionsAsync(eventId: number, users: Loaded<User, "divisionCollection">[]) {
    const event = await ctx.globalMulties.events.findOneOrFail(
      { id: eventId },
      {
        populate: ["globalMultiMapCollection.division.id"],
      },
    );

    const divisionIds = new Set<number>(event.globalMultiMapCollection.$.map((m) => m.division.id));
    return new Map<number, boolean>(
      users.map(
        (u) => [u.id, u.divisionCollection.$.exists((d) => divisionIds.has(d.id))] as const,
      ),
    );
  },

  async userHasEventDivisionsAsync(eventId: number, user: Loaded<User, "divisionCollection">) {
    const result = await this.usersHaveEventDivisionsAsync(eventId, [user]);
    return result.get(user.id)!;
  },

  async createEventAsync(event: CreateGlobalMultiEventDto) {
    const createdEvent = ctx.globalMulties.events.create(transformToDbGlobalMultiEvent(event));
    await setMapsAsync(createdEvent, event.maps);
    await setPrizesAsync(createdEvent, event.prizes);
    await ctx.saveAsync();
    return createdEvent.id;
  },

  async updateEventAsync(originalEvent: GlobalMultiEvent, event: CreateGlobalMultiEventDto) {
    wrap(originalEvent).assign(transformToDbGlobalMultiEvent(event));
    await setMapsAsync(originalEvent, event.maps);
    await setPrizesAsync(originalEvent, event.prizes);
    await updateEventParticipantsAsync(originalEvent);
    await ctx.saveAsync();
  },

  async registerAsync(registration: Registration) {
    if (await this.registrationExistsAsync(registration)) {
      return;
    }

    const user = registration.user;
    const event = await ctx.globalMulties.events.findOneOrFail({ id: registration.eventId });
    const division = user.divisionCollection.$.find((d) => d.type === event.type)!;
    const participant = ctx.globalMulties.participants.create({
      event,
      user,
      division,
    });

    this.setParticipantDivisionAsync(participant, division);
    await ctx.saveAsync();
  },

  async setLeaderboardItemAsync(item: {
    verified: boolean;
    map: GlobalMultiMap;
    participant: GlobalMultiParticipant;
    prSeconds: {
      whole: number;
      decimal: number;
    };
    prTimestamp: Date;
  }) {
    const originalItem = await ctx.globalMulties.leaderboard.findOne({
      map: item.map,
      participant: item.participant,
    });

    const dbItem = {
      verified: item.verified,
      map: item.map,
      participant: item.participant,
      prTimestamp: item.prTimestamp,
      prSecondsWhole: item.prSeconds.whole,
      prSecondsDecimal: item.prSeconds.decimal,
    };

    let createdItem;
    if (originalItem) {
      wrap(originalItem).assign(dbItem);
    } else {
      createdItem = ctx.globalMulties.leaderboard.create(dbItem);
    }

    await ctx.saveAsync();
    return originalItem ?? createdItem!;
  },

  async setLeaderboardSubmission(submission: {
    submissionTimestamp: Date;
    tempusServerId: number;
    leaderboardItem: GlobalMultiLeaderboardItem;
    event: GlobalMultiEvent;
  }) {
    const originalSubmission = await ctx.globalMulties.leaderboardSubmissions.findOne({
      event: submission.event,
      leaderboardItem: submission.leaderboardItem,
    });

    if (originalSubmission) {
      wrap(originalSubmission).assign(submission);
    } else {
      ctx.globalMulties.leaderboardSubmissions.create(submission);
    }

    await ctx.saveAsync();
  },

  async verifyLeaderboardItemsAsync(
    items: {
      leaderboardItem: GlobalMultiLeaderboardItem;
      prTimestamp: Date;
    }[],
  ) {
    items.forEach((i) => {
      i.leaderboardItem.verified = true;
      i.leaderboardItem.prTimestamp = i.prTimestamp;
    });

    await ctx.saveAsync();
  },

  async setParticipantDivisionAsync(participant: GlobalMultiParticipant, division: Division) {
    participant.division = Reference.create(division);
    await ctx.saveAsync();
  },

  async deleteRegistrationAsync(registration: Registration) {
    const participant = await ctx.globalMulties.participants.findOneOrFail({
      user: registration.user,
      event: registration.eventId,
    });

    ctx.em.remove(participant);
    await ctx.saveAsync();
  },

  async resignAsync(registration: Registration) {
    const participant = await ctx.globalMulties.participants.findOneOrFail({
      user: registration.user,
      event: registration.eventId,
    });

    participant.resigned = true;
    await ctx.saveAsync();
  },

  async deleteEventAsync(event: GlobalMultiEvent) {
    ctx.em.remove(event);
    await ctx.saveAsync();
  },

  async setEventCanceledAsync(event: GlobalMultiEvent, canceled: boolean) {
    event.canceled = canceled;
    await ctx.saveAsync();
  },

  async deleteLeaderboardItemsAsync(items: GlobalMultiLeaderboardItem[]) {
    items.forEach((i) => ctx.em.remove(i));
    await ctx.saveAsync();
  },

  async deleteLeaderboardSubmissionsAsync(submissions: GlobalMultiLeaderboardSubmission[]) {
    submissions.forEach((s) => ctx.em.remove(s));
    await ctx.saveAsync();
  },
};

function transformToDbGlobalMultiEvent(event: CreateGlobalMultiEventDto) {
  return {
    name: event.name,
    type: event.type,
    description: event.description,
    start: event.start,
    end: event.end,
  };
}

async function setMapsAsync(event: GlobalMultiEvent, maps: CreateDivisionMapDto[]) {
  const divisionIds = maps.map((m) => m.divisionId);
  const divisions = await ctx.divisions.find({ id: { $in: divisionIds } });
  const divisionsMap = new Map(divisions.map((d) => [d.id, d]));
  const transformFn = (m: CreateDivisionMapDto) => ({
    name: m.name,
    division: divisionsMap.get(m.divisionId)!,
    event,
  });

  await setDivisionMapsAsync(ctx.globalMulties.maps, event, maps, transformFn, transformFn);
}

async function setPrizesAsync(event: GlobalMultiEvent, prizes: CreateGlobalMultiPrize[]) {
  const existing = await ctx.globalMulties.prizes.find({ event });
  existing.forEach((e) => ctx.em.remove(e));
  prizes.forEach((p) =>
    p.keyAmounts.forEach((keyAmount, idx) =>
      ctx.globalMulties.prizes.create({
        keyAmount,
        placement: idx + 1,
        division: p.divisionId,
        event,
      }),
    ),
  );
}

async function updateEventParticipantsAsync(event: GlobalMultiEvent) {
  const participants = await ctx.globalMulties.participants.find(
    { event },
    { populate: ["user.divisionCollection"] },
  );

  const canParticipate = await globalMultiesRepository.usersHaveEventDivisionsAsync(
    event.id,
    participants.map((p) => p.user.$),
  );

  participants.forEach(async (p) => {
    if (!canParticipate.get(p.user.id)) {
      ctx.em.remove(p);
    }
  });
}
