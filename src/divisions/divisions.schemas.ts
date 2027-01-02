import z from "zod";

export const CreateDivisionSchema = z.object({
  name: z.string().nonempty().max(30),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, { message: "color must be a hex color" }),
});

export const CreateDivisionsListSchema = z.object({
  soldier: z.array(CreateDivisionSchema),
  demoman: z.array(CreateDivisionSchema),
});
