import z from "zod";

import { SteamUser } from "#/steam/steam.types";

import { CreateDivisionSchema, CreateDivisionsListSchema } from "./divisions.schemas";

export type CreateDivisionDto = z.infer<typeof CreateDivisionSchema>;

export type DivisionDto = CreateDivisionDto & {
  id: number;
};

export type CreateDivisionsListDto = z.infer<typeof CreateDivisionsListSchema>;

export type DivisionsListDto = {
  soldier: DivisionDto[];
  demoman: DivisionDto[];
};

export type DivisionUsersDto = {
  division: DivisionDto;
  users: SteamUser[];
};

export type ClassDivisionUsersDto = {
  soldier: DivisionUsersDto[];
  demoman: DivisionUsersDto[];
};

export type DivisionValidator = {
  validate(errors: string[], divisions: CreateDivisionsListDto): void;
  getMessages(divisions: CreateDivisionsListDto): string[];
};
