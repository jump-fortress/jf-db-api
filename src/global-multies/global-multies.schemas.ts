import z from "zod";

import { GlobalMultiEventType } from "#/db-entities/GlobalMultiEvent";
import { CreateDivisionMapSchema } from "#/schemas";

export const CreateGlobalMultiPrizeSchema = z.object({
  divisionId: z.int().positive(),
  keyAmounts: z.array(z.int().positive()),
});

export const CreateGlobalMultiEventSchema = z.object({
  type: z.enum(Object.values(GlobalMultiEventType)),
  name: z.string().nonempty(),
  description: z.string().nonempty(),
  start: z.coerce.date(),
  end: z.coerce.date(),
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
      tempusServerId: z.int().positive(),
    })
    .optional(),
});
