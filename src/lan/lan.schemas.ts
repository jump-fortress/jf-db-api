import z from "zod";

import { AliasSchema, DateSchema, EventNameSchema, IdSchema, MapNameSchema } from "#/schemas";

export const CreateLanParticipantSchema = z.object({
  userId: IdSchema,
  alias: AliasSchema,
});

export const CreateLanEventSchema = z.object({
  name: EventNameSchema,
  start: DateSchema,
  end: DateSchema.optional(),
  description: z.string().nonempty(),
  trailerUrl: z.url().max(200).optional(),
  posterUrl: z.url().max(200).optional(),
  participants: z.array(CreateLanParticipantSchema),
  maps: z.object({
    soldier: z.array(MapNameSchema),
    demoman: z.array(MapNameSchema),
  }),
});
