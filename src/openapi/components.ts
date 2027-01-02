import z from "zod";

import { CreateAllOutEventSchema } from "#/all-out/all-out.schemas";
import { GlobalMultiEventType } from "#/db-entities/GlobalMultiEvent";
import { TournamentEventType } from "#/db-entities/TournamentEvent";
import { UserTempusIdStatus } from "#/db-entities/User";
import { CreateDivisionSchema, CreateDivisionsListSchema } from "#/divisions/divisions.schemas";
import {
  CreateGlobalMultiEventSchema,
  GlobalMultiTimeSubmissionDetailsSchema,
} from "#/global-multies/global-multies.schemas";
import { CreateLanEventSchema } from "#/lan/lan.schemas";
import { CreateRoleSchema } from "#/roles/roles.schemas";
import {
  AliasSchema,
  CreateDivisionMapSchema,
  CreateTimeLimitedDivisionMapSchema,
  EventNameSchema,
  LeaderboardQuerySchema,
  MapNameSchema,
  PrSecondsSchema,
  SetCanceledSchema,
  SetDisqualificationsSchema,
  TempusIdSchema,
  UserQuerySchema,
} from "#/schemas";
import {
  CreateTournamentEventSchema,
  CreateTournamentParticipantSchema,
  SetTournamentMatchupsSchema,
  SetTournamentMatchupWinnerSchema,
  TournamentPrizeSchema,
} from "#/tournaments/tournaments.schemas";
import { SetUserDivisionsSchema, SetUserRoleSchema } from "#/users/users.schemas";

const registry = z.registry<{ id: string }>();

function register<T extends z.ZodType>(id: string, schema: T) {
  registry.add(schema, { id });
  return schema;
}

const dateTime = register("DateTime", z.iso.datetime());
const division = register("CreateDivision", CreateDivisionSchema);
const divisionWithId = register(
  "DivisionWithId",
  CreateDivisionSchema.extend({
    id: z.int().positive(),
  }),
);
const steamUser = register(
  "SteamUser",
  z.object({
    steam64Id: z.string().length(17),
    name: z.string(),
    avatar: z.string(),
  }),
);
const appUser = register(
  "AppUser",
  steamUser.extend({
    id: z.int().positive(),
    role: z.object({
      id: z.int().positive(),
      level: z.int().nonnegative(),
      name: z.string(),
    }),
    tempusId: z.int().positive().nullable(),
    tempusIdStatus: z.enum(Object.values(UserTempusIdStatus)),
    claims: z.array(z.string()),
    soldierDivision: divisionWithId,
    demomanDivision: divisionWithId,
  }),
);
register(
  "Participant",
  steamUser.extend({
    id: z.int().positive(),
    userId: z.int().positive(),
    resigned: z.boolean(),
    soldierDivision: divisionWithId,
    demomanDivision: divisionWithId,
  }),
);
register(
  "SteamUserWithId",
  steamUser.extend({
    id: z.int().positive(),
  }),
);
const lanParticipant = register(
  "LanParticipant",
  steamUser.extend({
    id: z.int().positive(),
    userId: z.int().positive(),
    disqualified: z.boolean(),
    alias: AliasSchema.unwrap(),
    soldierDivision: division,
    demomanDivision: division,
  }),
);
register(
  "GlobalMultiParticipant",
  steamUser.extend({
    id: z.int().positive(),
    resigned: z.boolean(),
    division: divisionWithId,
  }),
);
const claim = register(
  "Claim",
  z.object({
    id: z.int().positive(),
    name: z.string(),
  }),
);
const globalMultiMap = register(
  "GlobalMultiMap",
  z.object({
    id: z.int().positive(),
    name: MapNameSchema,
    division: divisionWithId,
  }),
);
const globalMultiPrize = register(
  "GlobalMultiPrize",
  z.object({
    division: divisionWithId,
    keyAmounts: z.array(z.int().positive()),
  }),
);
const divisionMap = register(
  "DivisionMap",
  z.object({
    id: z.int().positive(),
    name: MapNameSchema,
    division: divisionWithId,
  }),
);
const timeLimitedDivisionMap = register(
  "TimeLimitedDivisionMap",
  divisionMap.extend({
    timeLimit: z.number().positive(),
  }),
);
const personalRecord = register(
  "PersonalRecord",
  z.object({
    seconds: PrSecondsSchema,
    timestamp: dateTime,
  }),
);

register("CreateDivisionMap", CreateDivisionMapSchema);
register("CreateTimeLimitedDivisionMap", CreateTimeLimitedDivisionMapSchema);
register("CreateGlobalMultiEvent", CreateGlobalMultiEventSchema);
register("GlobalMultiTimeSubmissionDetails", GlobalMultiTimeSubmissionDetailsSchema);
register("CreateAllOutEvent", CreateAllOutEventSchema);
register("CreateLanEvent", CreateLanEventSchema);
register("SetCanceled", SetCanceledSchema);
register("SetDisqualifications", SetDisqualificationsSchema);
register("CreateTournamentEvent", CreateTournamentEventSchema);
register("CreateTournamentParticipant", CreateTournamentParticipantSchema);
register("SetTournamentMatchups", SetTournamentMatchupsSchema);
register("SetTournamentMatchupWinner", SetTournamentMatchupWinnerSchema);
register("LeaderboardQuery", LeaderboardQuerySchema);
register("UserQuery", UserQuerySchema);
register("TempusId", TempusIdSchema);
register("CreateDivisionsList", CreateDivisionsListSchema);
register("CreateRole", CreateRoleSchema);
register("SetUserDivisions", SetUserDivisionsSchema);
register("SetUserRole", SetUserRoleSchema);
register(
  "Divisions",
  z.object({
    soldier: z.array(divisionWithId),
    demoman: z.array(divisionWithId),
  }),
);
register(
  "UserCount",
  z.object({
    id: z.int().positive(),
    userCount: z.int().nonnegative(),
  }),
);
const divisionUsers = register(
  "DivisionUsers",
  z.object({
    division,
    users: z.array(steamUser),
  }),
);
register(
  "ClassDivisionUsers",
  z.object({
    soldier: z.array(divisionUsers),
    demoman: z.array(divisionUsers),
  }),
);
const globalMultiEventPreview = register(
  "GlobalMultiEventPreview",
  z.object({
    id: z.int().positive(),
    type: z.enum(Object.values(GlobalMultiEventType)),
    name: EventNameSchema,
    start: dateTime,
    end: dateTime,
    canceled: z.boolean(),
  }),
);
register(
  "GlobalMultiEventDetails",
  z.object({
    id: z.int().positive(),
    type: z.enum(Object.values(GlobalMultiEventType)),
    name: EventNameSchema,
    canceled: z.boolean(),
    description: z.string(),
    start: dateTime,
    end: dateTime,
    maps: z.array(globalMultiMap),
    prizes: z.array(globalMultiPrize),
  }),
);
register(
  "GlobalMultiLeaderboardItem",
  z.object({
    id: z.int().positive(),
    user: steamUser,
    pr: z.object({
      verified: z.boolean(),
      seconds: PrSecondsSchema,
      timestamp: dateTime,
    }),
  }),
);
register(
  "GlobalMultiTimeSubmissionResult",
  z.object({
    status: z.enum(["verified", "accepted", "rejected"]),
    message: z.string(),
  }),
);
register(
  "Registration",
  z.object({
    registered: z.boolean(),
    resigned: z.boolean(),
  }),
);
const lanEventPreview = register(
  "LanEventPreview",
  z.object({
    id: z.int().positive(),
    name: EventNameSchema,
    start: dateTime,
    end: dateTime.optional(),
    canceled: z.boolean(),
  }),
);
register(
  "LanEventDetails",
  z.object({
    id: z.int().positive(),
    name: EventNameSchema,
    start: dateTime,
    end: dateTime.optional(),
    description: z.string(),
    trailerUrl: z.url().max(200),
    posterUrl: z.url().max(200),
    canceled: z.boolean(),
    maps: z.object({
      soldier: z.array(MapNameSchema),
      demoman: z.array(MapNameSchema),
    }),
    participants: z.array(lanParticipant),
  }),
);
const tournamentParticipant = register(
  "TournamentParticipant",
  steamUser.extend({
    id: z.int().positive(),
    userId: z.int().positive(),
    disqualified: z.boolean(),
    alias: AliasSchema.unwrap(),
    soldierDivision: division,
    demomanDivision: division,
  }),
);
const tournamentPrize = register("TournamentPrize", TournamentPrizeSchema);
const tournamentEventPreview = register(
  "TournamentEventPreview",
  z.object({
    id: z.int().positive(),
    type: z.enum(Object.values(TournamentEventType)),
    name: EventNameSchema,
    start: dateTime,
    end: dateTime.optional(),
    canceled: z.boolean(),
  }),
);
register(
  "TournamentEventDetails",
  z.object({
    id: z.int().positive(),
    type: z.enum(Object.values(TournamentEventType)),
    name: EventNameSchema,
    description: z.string(),
    start: dateTime,
    end: dateTime.optional(),
    canceled: z.boolean(),
    maps: z.array(MapNameSchema),
    participants: z.array(tournamentParticipant),
    prizes: z.array(tournamentPrize),
  }),
);
const tournamentMatchupParticipant = steamUser.extend({
  id: z.int().positive(),
  alias: AliasSchema.unwrap(),
});
const tournamentMatchup = register(
  "TournamentMatchup",
  z.object({
    id: z.int().positive(),
    orderIndex: z.int().nonnegative(),
    winnerIndex: z.union([z.literal(0), z.literal(1)]).optional(),
    participants: z.tuple([
      tournamentMatchupParticipant.nullable(),
      tournamentMatchupParticipant.nullable(),
    ]),
  }),
);
const tournamentBracket = register(
  "TournamentBracket",
  z.object({
    bracketIndex: z.int().nonnegative(),
    matchups: z.array(tournamentMatchup),
  }),
);
register(
  "TournamentBrackets",
  z.object({
    winnerBrackets: z.array(tournamentBracket),
    loserBrackets: z.array(tournamentBracket),
  }),
);
const allOutEventPreview = register(
  "AllOutEventPreview",
  z.object({
    id: z.int().positive(),
    start: dateTime,
    end: dateTime,
    canceled: z.boolean(),
  }),
);

register(
  "TempusServer",
  z.object({
    id: z.int().positive(),
    name: z.string(),
  }),
);
register(
  "EventPreview",
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("global-multi"), event: globalMultiEventPreview }),
    z.object({ type: z.literal("lan"), event: lanEventPreview }),
    z.object({ type: z.literal("all-out"), event: allOutEventPreview }),
    z.object({ type: z.literal("tournament"), event: tournamentEventPreview }),
  ]),
);

function allOutStage(maps: z.ZodType) {
  return z.object({
    description: z.string(),
    start: dateTime,
    end: dateTime,
    maps: z.object({
      soldier: z.array(maps),
      demoman: z.array(maps),
    }),
  });
}

register(
  "AllOutEventDetails",
  z.object({
    id: z.int().positive(),
    canceled: z.boolean(),
    description: z.string(),
    stage1: allOutStage(timeLimitedDivisionMap),
    stage2: allOutStage(divisionMap),
    stage3: allOutStage(divisionMap),
  }),
);
register(
  "LeaderboardItem",
  z.object({
    id: z.int().positive(),
    user: steamUser,
    pr: personalRecord,
  }),
);
register(
  "LapLeaderboardItem",
  z.object({
    id: z.int().positive(),
    user: steamUser,
    pr: personalRecord,
    lap: z.object({
      count: z.int(),
      lastTimestamp: dateTime,
    }),
  }),
);
register(
  "Role",
  z.object({
    id: z.int().positive(),
    level: z.int().nonnegative(),
    isDefault: z.boolean().optional(),
    name: CreateRoleSchema.shape.name,
    claims: z.array(claim),
  }),
);
register(
  "AuthResponse",
  z.object({
    token: z.string(),
    user: appUser,
  }),
);
register(
  "TempusIdVerificationResult",
  z.object({
    status: z.enum(Object.values(UserTempusIdStatus)),
    tempusId: z.int().positive(),
  }),
);
register(
  "AppErrorMessage",
  z.object({
    errorCode: z.string(),
    errorMessage: z.string(),
  }),
);
register(
  "AppErrorMessages",
  z.object({
    errorCode: z.string(),
    errorMessages: z.array(z.string()),
  }),
);

const generated = z.toJSONSchema(registry, {
  target: "openapi-3.0",
  uri: (id) => `#/components/schemas/${id}`,
  unrepresentable: ({ message }) => {
    if (message.startsWith("Date cannot be represented")) {
      return {
        type: "string",
        description: "Parsed with Date.parse. An ISO-8601 datetime is recommended.",
      };
    }

    return "throw";
  },
});

export const componentSchemas = Object.fromEntries(
  Object.entries(generated.schemas).map(([id, schema]) => [id, cleanSchema(schema)]),
);

function cleanSchema(schema: object): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    if (
      key === "~standard" ||
      key === "$id" ||
      key === "$schema" ||
      key === "additionalProperties"
    ) {
      continue;
    }

    cleaned[key] = cleanValue(value);
  }

  return cleaned;
}

function cleanValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(cleanValue);
  }

  if (value && typeof value === "object") {
    return cleanSchema(value);
  }

  return value;
}
