import z from "zod";

export const IdSchema = z.int().positive();

export const MapNameSchema = z.string().max(50).nonempty();

export const AliasSchema = z.string().max(30).optional();

export const EventNameSchema = z.string().max(100).nonempty();

export const DateSchema = z.preprocess((val) => {
  if (val === null || val === "") return undefined;
  return val;
}, z.coerce.date());

export const CreateDivisionMapSchema = z.object({
  name: MapNameSchema,
  divisionId: IdSchema,
});

export const CreateTimeLimitedDivisionMapSchema = z.object({
  ...CreateDivisionMapSchema.shape,
  timeLimit: z.number().positive(),
});

export const LeaderboardQuerySchema = z.object({
  mapId: z.coerce.number().int().positive(),
  page: z.coerce.number().int().positive(),
  pageSize: z.coerce.number().int().positive(),
});

export const TempusIdSchema = z.object({
  tempusId: IdSchema,
});

export const UserQuerySchema = z.object({
  query: z.string().nonempty(),
});

export const SetDisqualificationsSchema = z.object({
  disqualifiedParticipantIds: z.array(IdSchema),
  requalifiedParticipantIds: z.array(IdSchema),
});

export const PrSecondsSchema = z.object({
  whole: z.int().nonnegative(),
  decimal: z.int().nonnegative().max(99),
});

export const SetCanceledSchema = z.object({
  canceled: z.boolean(),
});
