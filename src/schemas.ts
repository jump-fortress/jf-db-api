import z from "zod";

export const CreateDivisionMapSchema = z.object({
  name: z.string().nonempty().max(50),
  divisionId: z.int().positive(),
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
  tempusId: z.int().positive(),
});

export const UserQuerySchema = z.object({
  query: z.string().nonempty(),
});

export const SetDisqualificationsSchema = z.object({
  disqualifiedParticipantIds: z.array(z.int().positive()),
  requalifiedParticipantIds: z.array(z.int().positive()),
});

export const PrSecondsSchema = z.object({
  whole: z.int().nonnegative(),
  decimal: z.int().nonnegative().max(99),
});

export const SetCanceledSchema = z.object({
  canceled: z.boolean(),
});
