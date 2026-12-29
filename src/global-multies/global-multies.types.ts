import z from "zod";

import { Division } from "#/db-entities/Division";
import { GlobalMultiEvent, TGlobalMultiEventType } from "#/db-entities/GlobalMultiEvent";
import { DivisionDto } from "#/divisions/divisions.types";
import { SteamUser } from "#/steam/steam.types";
import { DivisionMapDto, PrSeconds } from "#/types";

import {
  CreateGlobalMultiEventSchema,
  CreateGlobalMultiPrizeSchema,
  GlobalMultiTimeSubmissionDetailsSchema,
} from "./global-multies.schemas";

export type CreateGlobalMultiPrize = z.infer<typeof CreateGlobalMultiPrizeSchema>;

export type CreateGlobalMultiEventDto = z.infer<typeof CreateGlobalMultiEventSchema>;

export type GlobalMultiEventPreviewDto = {
  id: number;
  type: TGlobalMultiEventType;
  name: string;
  canceled: boolean;
  start: Date;
  end: Date;
};

export type GlobalMultiEventDetailsDto = {
  id: number;
  type: TGlobalMultiEventType;
  name: string;
  canceled: boolean;
  description: string;
  start: Date;
  end: Date;
  maps: DivisionMapDto[];
  prizes: {
    division: DivisionDto;
    keyAmounts: number[];
  }[];
};

export type GlobalMultiParticipantDto = SteamUser & {
  id: number;
  resigned: boolean;
  division: DivisionDto;
};

export type GlobalMultiLeaderboardItemDto = {
  id: number;
  user: SteamUser;
  pr: {
    verified: boolean;
    timestamp: Date;
    seconds: PrSeconds;
  };
};

export type GlobalMultiTimeSubmissionDto = {
  eventId: number;
  details: z.infer<typeof GlobalMultiTimeSubmissionDetailsSchema>["details"];
};

export type GlobalMultiLeaderboardSubmissionDto = {
  id: number;
  mapId: number;
  mapName: string;
  steam64Id: string;
  leaderboardItemId: number;
  seconds: {
    whole: number;
    decimal: number;
  };
  tempusServerId: number;
  submissionTimestamp: Date;
  prTimestamp?: Date | undefined;
  event: {
    type: TGlobalMultiEventType;
    end: Date;
  };
};

export type GlobalMultiTimeSubmissionResult = {
  status: "verified" | "accepted" | "rejected";
  message: string;
};

export type GlobalMultiLeaderboardSubscriber = {
  id: string;
  mapId: number;
  handler: (items: GlobalMultiLeaderboardItemDto[]) => void;
};

export type GlobalMultiEventValidator<T> = {
  validate(
    errors: string[],
    event: CreateGlobalMultiEventDto,
    divisions: Division[],
    originalEvent?: GlobalMultiEvent,
  ): void;
  getMessages(items: T[]): string[];
};

export type GlobalMultiLeaderboardVerificationWorkerMessage = {
  type: "submissions" | "cleanup";
  submissions?: GlobalMultiLeaderboardSubmissionDto[] | undefined;
};

export type GlobalMultiLeaderboardVerificationWorkerResult = {
  verifiedSubmissions: GlobalMultiLeaderboardSubmissionDto[];
  rejectedSubmissions: GlobalMultiLeaderboardSubmissionDto[];
};
