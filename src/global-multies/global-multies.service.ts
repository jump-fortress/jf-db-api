import { Loaded } from "@mikro-orm/core";
import crypto from "node:crypto";
import { Worker } from "node:worker_threads";

import { Division } from "#/db-entities/Division";
import { GlobalMultiEvent } from "#/db-entities/GlobalMultiEvent";
import { GlobalMultiPrize } from "#/db-entities/GlobalMultiPrize";
import { DivisionsNotFoundError } from "#/divisions/divisions.errors";
import { divisionsRepository } from "#/divisions/divisions.repository";
import { envConfig } from "#/env-config";
import {
  AlreadyRegisteredError,
  EventEndedError,
  EventNotFoundError,
  EventNotStartedError,
  EventStartedInPastError,
  LeaderboardItemNotFoundError,
  MapNotFoundError,
  NoMapsWithUserDivisionsError,
  RegistrationNotFoundError,
  TempusServerNotFoundError,
  ValidationError,
} from "#/errors";
import { steamService } from "#/steam/steam.service";
import { tempusService } from "#/tempus/tempus.service";
import { TempusCompletionResult } from "#/tempus/tempus.types";
import { LoadedUser, Registration, RegistrationDetails } from "#/types";

import { globalMultiesRepository } from "./global-multies.repository";
import {
  CreateGlobalMultiEventDto,
  GlobalMultiEventDetailsDto,
  GlobalMultiEventPreviewDto,
  GlobalMultiEventValidator,
  GlobalMultiLeaderboardItemDto,
  GlobalMultiLeaderboardSubscriber,
  GlobalMultiParticipantDto,
  GlobalMultiTimeSubmissionDto,
  GlobalMultiTimeSubmissionResult,
  GlobalMultiLeaderboardSubmissionDto,
  GlobalMultiLeaderboardVerificationWorkerResult,
} from "./global-multies.types";
import { submissionVerificationWorkerFileName } from "./submission-verification.worker";
import { globalMultiCreatedDateValidator } from "./validators/global-multi-created-date.validator";
import { globalMultiDivisionSingleMapValidator } from "./validators/global-multi-division-single-map.validator";
import { globalMultiDivisionSinglePrizeListValidator } from "./validators/global-multi-division-single-prize-list.validator";
import { globalMultiDivisionTypeValidator } from "./validators/global-multi-division-type.validator";
import { globalMultiScheduleValidator } from "./validators/global-multi-schedule.validator";
import { globalMultiUpdatedDateValidator } from "./validators/global-multi-updated-date.validator";

const tempusServerIdCache = new Set<number>();
const leaderboardSubscribers: GlobalMultiLeaderboardSubscriber[] = [];
const leaderboardCache = new Map<number, GlobalMultiLeaderboardItemDto[]>();
const verificationWorker = new Worker(submissionVerificationWorkerFileName, {
  execArgv: ["--import", "tsx"],
});

let verificationTimer: NodeJS.Timeout | undefined;

export const globalMultiesService = {
  submissionAccepted: getTimeSubmissionResult("accepted", "Accepted submitted time"),
  submissionVerified: getTimeSubmissionResult("verified", "Tempus record successfully verified"),
  recordNotFound: getTimeSubmissionResult("rejected", "Tempus record not found for map"),
  recordOlderThanEvent: getTimeSubmissionResult(
    "rejected",
    "Tempus record is older than event's start time",
  ),
  recordNewerThanEvent: getTimeSubmissionResult(
    "rejected",
    "Tempus record is after event's end time",
  ),
  recordSlowerThanSubmission: getTimeSubmissionResult(
    "rejected",
    "Tempus record is slower than submitted time",
  ),

  async getEventDetailsAsync(eventId: number): Promise<GlobalMultiEventDetailsDto> {
    const event = await getEventByIdAsync(eventId);
    return {
      id: event.id,
      type: event.type,
      name: event.name,
      canceled: event.canceled,
      description: event.description,
      start: event.start,
      end: event.end,
      maps: event.globalMultiMapCollection.$.map(({ id, name, division }) => ({
        id,
        name,
        division: {
          id: division.$.id,
          name: division.$.name,
          color: division.$.color,
        },
      })),
      prizes: getPrizeDtos(event.globalMultiPrizeCollection.$.getItems()),
    };
  },

  async getAllEventPreviewsAsync(): Promise<GlobalMultiEventPreviewDto[]> {
    const events = await globalMultiesRepository.getAllEventsAsync();
    return events.map(({ id, type, name, start, end, canceled }) => ({
      id,
      type,
      name,
      start,
      end,
      canceled,
    }));
  },

  async getAllEventParticipantsAsync(eventId: number): Promise<GlobalMultiParticipantDto[]> {
    await getEventByIdAsync(eventId);
    const participants = await globalMultiesRepository.getAllEventParticipantsAsync(eventId);
    const users = await steamService.getUsersAsync(participants.map((p) => p.user.$.steam64Id));
    return participants.map((p) => ({
      id: p.id,
      resigned: p.resigned,
      division: {
        id: p.division.$.id,
        name: p.division.$.name,
        color: p.division.$.color,
      },
      ...users.get(p.user.$.steam64Id)!,
    }));
  },

  async getRegistrationDetailsAsync(registration: Registration): Promise<RegistrationDetails> {
    await getEventByIdAsync(registration.eventId);
    const participant = await globalMultiesRepository.getParticipantAsync(
      registration.eventId,
      registration.user,
    );

    return {
      registered: !!participant,
      resigned: participant ? participant.resigned : false,
    };
  },

  async subscribeToLeaderboardAsync(
    mapId: number,
    callback: (items: GlobalMultiLeaderboardItemDto[]) => void,
  ) {
    await checkMapExistsAsync(mapId);
    const subscriberId = crypto.randomUUID();
    const handler = () => {
      callback(leaderboardCache.get(mapId)!);
    };

    leaderboardSubscribers.push({
      id: subscriberId,
      mapId,
      handler,
    });

    if (!leaderboardCache.has(mapId)) {
      updateLeaderboardCacheAsync(mapId);
    } else {
      handler();
    }

    return subscriberId;
  },

  unsubscribeFromLeaderboard(subscriberId: string) {
    const idx = leaderboardSubscribers.findIndex((s) => s.id === subscriberId);
    if (idx > -1) {
      leaderboardSubscribers.splice(idx, 1);
    }
  },

  async createEventAsync(event: CreateGlobalMultiEventDto) {
    const divisions = await getDivisionsAsync(event);
    validate(
      [
        globalMultiDivisionSingleMapValidator,
        globalMultiCreatedDateValidator,
        globalMultiScheduleValidator,
        globalMultiDivisionTypeValidator,
        globalMultiDivisionSinglePrizeListValidator,
      ],
      event,
      divisions,
    );

    const id = await globalMultiesRepository.createEventAsync(event);
    return await this.getEventDetailsAsync(id);
  },

  async updateEventAsync(eventId: number, event: CreateGlobalMultiEventDto) {
    const originalEvent = await getEventByIdAsync(eventId);
    const divisions = await getDivisionsAsync(event);
    validate(
      [
        globalMultiDivisionSingleMapValidator,
        globalMultiUpdatedDateValidator,
        globalMultiScheduleValidator,
        globalMultiDivisionTypeValidator,
        globalMultiDivisionSinglePrizeListValidator,
      ],
      event,
      divisions,
      originalEvent,
    );

    await globalMultiesRepository.updateEventAsync(originalEvent, event);
    return await this.getEventDetailsAsync(eventId);
  },

  async submitTimeAsync(
    user: LoadedUser,
    submission: GlobalMultiTimeSubmissionDto,
  ): Promise<GlobalMultiTimeSubmissionResult> {
    const now = new Date();
    const event = await getEventByIdAsync(submission.eventId);
    checkEventStarted(event);
    checkCanSubmitTimeToEvent(event);
    const participant = await getParticipantAsync({ eventId: submission.eventId, user });
    const map = event.globalMultiMapCollection.$.find(
      (m) => m.division.$.id === participant.division.id,
    )!;

    const completion = await tempusService.getCompletionAsync({
      type: event.type,
      tempusId: user.tempusId!,
      mapName: map.name,
    });

    const result = verifyTimeSubmission(event, submission, completion);
    let updateCache = false;
    if (result.status === "verified") {
      updateCache = true;
      await globalMultiesRepository.setLeaderboardItemAsync({
        verified: true,
        map,
        participant,
        ...completion!,
      });
    } else if (result.status === "accepted") {
      await checkTempusServerExistsAsync(submission.details!.tempusServerId!);
      updateCache = true;
      const leaderboardItem = await globalMultiesRepository.setLeaderboardItemAsync({
        verified: false,
        map,
        participant,
        prSeconds: submission.details!.timeSeconds!,
        prTimestamp: now,
      });

      await globalMultiesRepository.setLeaderboardSubmission({
        submissionTimestamp: now,
        tempusServerId: submission.details!.tempusServerId,
        leaderboardItem,
        event,
      });

      processLeaderboardSubmissions(event);
    }

    if (updateCache) {
      updateLeaderboardCacheAsync(map.id);
    }

    return result;
  },

  async registerAsync(registration: Registration) {
    const event = await getEventByIdAsync(registration.eventId);
    checkEventNotEnded(event);
    await checkNotAlreadyRegisteredAsync(registration);
    await checkUserHasEventDivisionsAsync(event, registration.user);
    await globalMultiesRepository.registerAsync(registration);
  },

  async resignOrDeleteRegistrationAsync(registration: Registration) {
    const event = await getEventByIdAsync(registration.eventId);
    await checkRegistrationExistsAsync(registration);
    checkEventNotEnded(event);
    const now = new Date();
    if (event.start <= now) {
      await globalMultiesRepository.resignAsync(registration);
    } else {
      await globalMultiesRepository.deleteRegistrationAsync(registration);
    }
  },

  async deleteEventAsync(eventId: number) {
    const event = await getEventByIdAsync(eventId);
    checkEventNotStartedInPast(event);
    await globalMultiesRepository.deleteEventAsync(event);
  },

  async setEventCanceledAsync(eventId: number, canceled: boolean) {
    const event = await getEventByIdAsync(eventId);
    checkEventNotEnded(event);
    await globalMultiesRepository.setEventCanceledAsync(event, canceled);
  },

  async deleteLeaderboardItemAsync(itemId: number) {
    const item = await getLeaderboardItemAsync(itemId);
    await globalMultiesRepository.deleteLeaderboardItemsAsync([item]);
  },
};

async function getEventByIdAsync(eventId: number) {
  const event = await globalMultiesRepository.getEventByIdAsync(eventId);
  if (!event) {
    throw new EventNotFoundError(eventId);
  }

  return event;
}

async function getParticipantAsync(registration: Registration) {
  const participant = await globalMultiesRepository.getParticipantAsync(
    registration.eventId,
    registration.user,
  );
  if (!participant) {
    throw new RegistrationNotFoundError(registration);
  }

  return participant;
}

async function getDivisionsAsync(event: CreateGlobalMultiEventDto) {
  const divisionIds = Array.from(
    new Set([...event.maps.map((m) => m.divisionId), ...event.prizes.map((p) => p.divisionId)]),
  );

  const exisitingDivisions = await divisionsRepository.getDivisionsByIdsAsync(divisionIds);
  if (exisitingDivisions.length !== divisionIds.length) {
    throw new DivisionsNotFoundError(
      divisionIds.filter((dId) => !exisitingDivisions.some((e) => e.id === dId)),
    );
  }

  return exisitingDivisions;
}

async function getAllLeaderboardSubmissionsAsync(): Promise<GlobalMultiLeaderboardSubmissionDto[]> {
  const items = await globalMultiesRepository.getAllLeaderboardSubmissionsAsync();
  return items.map((i) => ({
    id: i.id,
    mapId: i.leaderboardItem.$.map.id,
    leaderboardItemId: i.leaderboardItem.id,
    submissionTimestamp: i.submissionTimestamp,
    seconds: {
      whole: i.leaderboardItem.$.prSecondsWhole,
      decimal: i.leaderboardItem.$.prSecondsDecimal,
    },
    tempusServerId: i.tempusServerId,
    mapName: i.leaderboardItem.$.map.$.name,
    steam64Id: i.leaderboardItem.$.participant.$.user.$.steam64Id,
    event: {
      type: i.event.$.type,
      end: i.event.$.end,
    },
  }));
}

async function getLeaderboardItemAsync(itemId: number) {
  const item = await globalMultiesRepository.getLeaderboardItemAsync(itemId);
  if (!item) {
    throw new LeaderboardItemNotFoundError(itemId);
  }

  return item;
}

function getPrizeDtos(prizes: Loaded<GlobalMultiPrize, "division">[]) {
  const groups = Object.groupBy(prizes, (prize) => prize.division.id);
  return Object.values(groups).map((group) => ({
    keyAmounts: group!.sort((a, b) => a.placement - b.placement).map(({ keyAmount }) => keyAmount),
    division: {
      id: group![0].division.$.id,
      name: group![0].division.$.name,
      color: group![0].division.$.color,
    },
  }));
}

async function checkMapExistsAsync(mapId: number) {
  if (!(await globalMultiesRepository.mapExistsAsync(mapId))) {
    throw new MapNotFoundError(mapId);
  }
}

async function checkRegistrationExistsAsync(registration: Registration) {
  if (!(await globalMultiesRepository.registrationExistsAsync(registration))) {
    throw new RegistrationNotFoundError(registration);
  }
}

async function checkUserHasEventDivisionsAsync(event: GlobalMultiEvent, user: LoadedUser) {
  if (!(await globalMultiesRepository.userHasEventDivisionsAsync(event.id, user))) {
    throw new NoMapsWithUserDivisionsError(event.id, user.id);
  }
}

async function checkNotAlreadyRegisteredAsync(registration: Registration) {
  if (await globalMultiesRepository.registrationExistsAsync(registration)) {
    throw new AlreadyRegisteredError(registration);
  }
}

function checkEventNotStartedInPast(event: GlobalMultiEvent) {
  const now = new Date();
  if (event.start <= now) {
    throw new EventStartedInPastError(event.id, event.start);
  }
}

function checkEventNotEnded(event: GlobalMultiEvent) {
  const now = new Date();
  if (event.end <= now) {
    throw new EventEndedError(event.id, event.end);
  }
}

function checkEventStarted(event: GlobalMultiEvent) {
  const now = new Date();
  if (event.start > now) {
    throw new EventNotStartedError(event.id, event.start);
  }
}

function checkCanSubmitTimeToEvent(event: GlobalMultiEvent) {
  if (getMinutesAfterEventEnded(event) > envConfig.MONTHLY_SUBMISSION_EXTRA_MINUTES) {
    throw new EventEndedError(event.id, event.end);
  }
}

async function checkTempusServerExistsAsync(serverId: number) {
  if (!tempusServerIdCache.has(serverId)) {
    const servers = await tempusService.getServersAsync();
    servers.forEach((s) => tempusServerIdCache.add(s.id));
    if (!tempusServerIdCache.has(serverId)) {
      throw new TempusServerNotFoundError(serverId);
    }
  }
}

async function updateLeaderboardCacheAsync(...mapIds: number[]) {
  return await Promise.all(
    mapIds.map(async (mId) => {
      const items = await globalMultiesRepository.getLeaderboardAsync(mId);
      const users = await steamService.getUsersAsync(
        items.map((i) => i.participant.$.user.$.steam64Id),
      );
      const dtos = items.map((i) => ({
        id: i.id,
        user: users.get(i.participant.$.user.$.steam64Id)!,
        pr: {
          verified: i.verified,
          seconds: {
            whole: i.prSecondsWhole,
            decimal: i.prSecondsDecimal,
          },
          timestamp: i.prTimestamp,
        },
      }));

      let cacheItems = leaderboardCache.get(mId);
      if (!cacheItems) {
        cacheItems = [];
        leaderboardCache.set(mId, cacheItems);
      }

      cacheItems.splice(0, cacheItems.length, ...dtos);
      leaderboardSubscribers.filter((s) => s.mapId === mId).forEach((s) => s.handler(cacheItems));
    }),
  );
}

function verifyTimeSubmission(
  event: GlobalMultiEvent,
  submission: GlobalMultiTimeSubmissionDto,
  completion: TempusCompletionResult | null,
) {
  if (!completion) {
    return globalMultiesService.recordNotFound;
  }

  if (!submission.details) {
    if (completion.prTimestamp < event.start) {
      return globalMultiesService.recordOlderThanEvent;
    } else if (completion.prTimestamp > event.end) {
      return globalMultiesService.recordNewerThanEvent;
    }

    return globalMultiesService.submissionVerified;
  } else {
    const completionSeconds = completion.prSeconds;
    const submittedSeconds = submission.details.timeSeconds;
    if (
      completionSeconds.whole > submittedSeconds.whole ||
      (completionSeconds.whole === submittedSeconds.whole &&
        completionSeconds.decimal > submittedSeconds.decimal)
    ) {
      return globalMultiesService.recordSlowerThanSubmission;
    }

    return globalMultiesService.submissionAccepted;
  }
}

function getTimeSubmissionResult<
  Status extends GlobalMultiTimeSubmissionResult["status"],
  Message extends string,
>(status: Status, message: Message) {
  return {
    status,
    message,
  } as const;
}

function validate(
  validators: GlobalMultiEventValidator<any>[],
  event: CreateGlobalMultiEventDto,
  divisions: Division[],
  originalEvent?: GlobalMultiEvent,
) {
  const errors: string[] = [];
  validators.forEach((v) => v.validate(errors, event, divisions, originalEvent));
  if (errors.length > 0) {
    throw new ValidationError(errors);
  }
}

function getMinutesAfterEventEnded(event: GlobalMultiEvent) {
  const now = new Date();
  return (now.getTime() - event.end.getTime()) / 1000 / 60;
}

function processLeaderboardSubmissions(event: GlobalMultiEvent) {
  if (verificationTimer) {
    return;
  }

  verificationTimer = setInterval(
    async () => {
      const submissions = await getAllLeaderboardSubmissionsAsync();
      if (
        submissions.length === 0 &&
        getMinutesAfterEventEnded(event) > envConfig.MONTHLY_SUBMISSION_EXTRA_MINUTES
      ) {
        verificationWorker.postMessage({ type: "cleanup" });
        clearInterval(verificationTimer);
        return;
      }

      if (submissions.length > 0) {
        verificationWorker.postMessage({
          type: "submissions",
          submissions,
        });
      }
    },
    envConfig.MONTHLY_VERIFICATION_LOOP_MINUTES * 1000 * 60,
  );
}

verificationWorker.on(
  "message",
  async ({
    verifiedSubmissions,
    rejectedSubmissions,
  }: GlobalMultiLeaderboardVerificationWorkerResult) => {
    if (verifiedSubmissions.length === 0 && rejectedSubmissions.length === 0) {
      return;
    }

    const prTimestamps = new Map<number, Date>(
      verifiedSubmissions.map((v) => [v.leaderboardItemId, v.prTimestamp!]),
    );

    const verifiedItems = await globalMultiesRepository.getLeaderboardItemsAsync(
      verifiedSubmissions.map((v) => v.leaderboardItemId),
    );

    const rejectedItems = await globalMultiesRepository.getLeaderboardItemsAsync(
      rejectedSubmissions.map((r) => r.leaderboardItemId),
    );

    const submissions = await globalMultiesRepository.getLeaderboardSubmissionsByIdsAsync([
      ...verifiedSubmissions.map((v) => v.id),
      ...rejectedSubmissions.map((r) => r.id),
    ]);

    await Promise.all([
      globalMultiesRepository.deleteLeaderboardItemsAsync(rejectedItems),
      globalMultiesRepository.deleteLeaderboardSubmissionsAsync(submissions),
      globalMultiesRepository.verifyLeaderboardItemsAsync(
        verifiedItems.map((i) => ({
          leaderboardItem: i,
          prTimestamp: prTimestamps.get(i.id)!,
        })),
      ),
    ]);

    const mapIds = Array.from(
      new Set([
        ...verifiedSubmissions.map((v) => v.mapId),
        ...rejectedSubmissions.map((r) => r.mapId),
      ]),
    );

    updateLeaderboardCacheAsync(...mapIds);
  },
);
