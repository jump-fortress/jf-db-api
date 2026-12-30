import { Loaded } from "@mikro-orm/core";
import z from "zod";

import { AllOutEventPreviewDto } from "./all-out/all-out.types";
import { TUserTempusIdStatus, User } from "./db-entities/User";
import { DivisionDto } from "./divisions/divisions.types";
import { GlobalMultiEventPreviewDto } from "./global-multies/global-multies.types";
import { LanEventPreviewDto } from "./lan/lan.types";
import { RoleDto } from "./roles/roles.types";
import {
  CreateDivisionMapSchema,
  CreateTimeLimitedDivisionMapSchema,
  LeaderboardQuerySchema,
  PrSecondsSchema,
  SetDisqualificationsSchema,
} from "./schemas";
import { SteamUser } from "./steam/steam.types";
import { TournamentEventPreviewDto } from "./tournaments/tournaments.types";

export type PrSeconds = z.infer<typeof PrSecondsSchema>;

export type PrDto = {
  seconds: PrSeconds;
  timestamp: Date;
};

export type SteamUserWithId = SteamUser & {
  id: number;
};

export type AppUser = SteamUser & {
  id: number;
  role: RoleDto;
  tempusId?: number | undefined;
  tempusIdStatus: TUserTempusIdStatus;
  claims: string[];
  soldierDivision: DivisionDto;
  demomanDivision: DivisionDto;
};

export type ParticipantDto = SteamUser & {
  id: number;
  userId: number;
  resigned: boolean;
  soldierDivision: DivisionDto;
  demomanDivision: DivisionDto;
};

export type LeaderboardItemDto = {
  id: number;
  user: SteamUser;
  pr: PrDto;
};

export type CreateDivisionMapDto = z.infer<typeof CreateDivisionMapSchema>;

export type CreateTimeLimitedDivisionMapDto = z.infer<typeof CreateTimeLimitedDivisionMapSchema>;

export type DivisionMapDto = {
  id: number;
  name: string;
  division: DivisionDto;
};

export type UserCount = {
  id: number;
  userCount: number;
};

export type TimeLimitedDivisionMapDto = DivisionMapDto & {
  timeLimit: number;
};

export type MapsDto<TMap> = {
  soldier: TMap[];
  demoman: TMap[];
};

export type Lap = {
  count: number;
  lastTimestamp: Date;
};

export type LapLeaderboardItemDto = LeaderboardItemDto & {
  lap: Lap;
};

export type LeaderboardQuery = z.infer<typeof LeaderboardQuerySchema>;

export type Registration = {
  eventId: number;
  user: LoadedUser;
};

export type RegistrationDetails = {
  registered: boolean;
  resigned: boolean;
};

export type Schedule = {
  earlier: string;
  later: string;
};

export type StageInvalidDateFields = {
  stage: number;
  invalidDateFields: string[];
};

export type LoadedUser = Loaded<User, "role.claimCollection" | "divisionCollection">;

export type DemoChatMessage = {
  kind: string;
  from: string;
  text: string;
  tick: number;
};

export type DemoUser = {
  name: string;
  steamId: string;
};

export type DemoContent = {
  chat: DemoChatMessage[];
  users: Record<string, DemoUser>;
  intervalPerTick: number;
};

export type EventPreviewDto = {
  type: "global-multi" | "lan" | "all-out" | "tournament";
  event:
    | GlobalMultiEventPreviewDto
    | LanEventPreviewDto
    | AllOutEventPreviewDto
    | TournamentEventPreviewDto;
};

export type SetDisqualificationsDto = z.infer<typeof SetDisqualificationsSchema>;
