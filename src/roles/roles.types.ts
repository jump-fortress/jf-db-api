import z from "zod";

import { ClaimDto } from "#/claims/claims.types";

import { CreateRoleSchema } from "./roles.schemas";

export type CreateRoleDto = z.infer<typeof CreateRoleSchema>;

export type RoleDto = {
  id: number;
  level: number;
  name: string;
};

export type RoleDetailsDto = {
  id: number;
  level: number;
  isDefault?: boolean;
  name: string;
  claims: ClaimDto[];
};

export type RoleValidator<T> = {
  validate(errors: string[], roles: CreateRoleDto[]): void;
  getMessages(items: T[]): string[];
};
