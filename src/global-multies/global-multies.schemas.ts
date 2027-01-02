import z from "zod";

import { GlobalMultiEventType } from "#/db-entities/GlobalMultiEvent";
import { CreateDivisionMapSchema, DateSchema, EventNameSchema, IdSchema } from "#/schemas";

export const CreateGlobalMultiPrizeSchema = z.object({
  divisionId: IdSchema,
  keyAmounts: z.array(z.int().positive()),
});

export const CreateGlobalMultiEventSchema = z.object({
  type: z.enum(Object.values(GlobalMultiEventType)),
  name: EventNameSchema,
  description: z.string().nonempty(),
  start: DateSchema,
  end: DateSchema,
  maps: z.array(CreateDivisionMapSchema),
  prizes: z.array(CreateGlobalMultiPrizeSchema),
});

export const GlobalMultiTimeSubmissionDetailsSchema = z.object({
  details: z
    .object({
      timeSeconds: z.object({
        whole: z.int().nonnegative(),
        decimal: z.int().min(0).max(99),
      }),
      tempusServerId: IdSchema,
    })
    .optional(),
});
