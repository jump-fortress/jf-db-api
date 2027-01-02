import z from "zod";

import { TournamentEventType } from "#/db-entities/TournamentEvent";
import { TournamentPrizeUnit } from "#/db-entities/TournamentPrize";
import { DateSchema, EventNameSchema, IdSchema, MapNameSchema } from "#/schemas";

export const TournamentPrizeSchema = z.object({
  amount: z.int().positive(),
  unit: z.enum(Object.values(TournamentPrizeUnit)),
});

export const CreateTournamentParticipantSchema = z.object({
  userId: z.int().positive(),
  alias: z.string().max(30).optional(),
});

export const CreateTournamentEventSchema = z.object({
  type: z.enum(Object.values(TournamentEventType)),
  name: EventNameSchema,
  description: z.string().nonempty(),
  start: DateSchema,
  maps: z.array(MapNameSchema),
  participants: z.array(CreateTournamentParticipantSchema),
  prizes: z.array(TournamentPrizeSchema),
});

export const SetTournamentMatchupsSchema = z.object({
  format: z.enum(["linear", "alternating"]),
  matchups: z.array(
    z.object({
      participantIds: z.array(IdSchema).length(2),
    }),
  ),
});

export const SetTournamentMatchupWinnerSchema = z.object({
  matchupId: IdSchema,
  winnerIndex: z.union([z.literal(0), z.literal(1)]),
});
