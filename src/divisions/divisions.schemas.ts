import z from "zod";

export const CreateDivisionSchema = z.object({
  name: z.string().nonempty(),
  color: z.string().length(6),
});

export const CreateDivisionsListSchema = z.object({
  soldier: z.array(CreateDivisionSchema),
  demoman: z.array(CreateDivisionSchema),
});
