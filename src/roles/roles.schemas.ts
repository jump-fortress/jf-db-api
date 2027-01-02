import z from "zod";

import { IdSchema } from "#/schemas";

export const CreateRoleSchema = z.object({
  name: z.string().nonempty().max(30),
  level: z.int().nonnegative(),
  claimIds: z.array(IdSchema),
});
