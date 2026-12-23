import z from "zod";

export const CreateRoleSchema = z.object({
  name: z.string().nonempty(),
  level: z.int().nonnegative(),
  claimIds: z.array(z.int().positive()),
});
