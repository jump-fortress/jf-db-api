import { ClaimsNotFoundError } from "#/claims/claims.errors";
import { claimsRepository } from "#/claims/claims.repository";
import { ValidationError } from "#/errors";
import { steamService } from "#/steam/steam.service";
import { SteamUserWithId, UserCount } from "#/types";

import {
  DefaultRolesDeletedError,
  DefaultRolesModifiedError,
  RoleNotFoundError,
  RolesHaveUsersError,
} from "./roles.errors";
import { rolesRepository } from "./roles.repository";
import { CreateRoleDto, RoleDetailsDto, RoleValidator } from "./roles.types";
import { roleUniqueClaimValidator } from "./validators/role-unique-claim.validator";
import { roleUniqueNameValidator } from "./validators/role-unique-name.validator";

export const rolesService = {
  async getAllRolesAsync(): Promise<RoleDetailsDto[]> {
    const roles = await rolesRepository.getAllRolesAsync();
    const defaultRoles = await rolesRepository.getDefaultRolesAsync();
    return roles.map(({ id, level, name, claimCollection }) => ({
      id,
      level,
      isDefault: defaultRoles.some((r) => r.id === id),
      name,
      claims: claimCollection.$.map(({ id, name }) => ({
        id,
        name,
      })),
    }));
  },

  async getAllRoleUserCounts(): Promise<UserCount[]> {
    const roles = await rolesRepository.getAllRolesAsync();
    return await Promise.all(
      roles.map(async ({ id, userCollection }) => ({
        id,
        userCount: await userCollection.loadCount(),
      })),
    );
  },

  async getRoleUsersByIdAsync(roleId: number): Promise<SteamUserWithId[]> {
    const role = await getRoleByIdAsync(roleId);
    const users = await role.userCollection.load();
    const steamUsers = await steamService.getUsersAsync(users.map((u) => u.steam64Id));
    return users.map(({ id, steam64Id }) => ({
      id,
      ...steamUsers.get(steam64Id)!,
    }));
  },

  async setRolesAsync(roles: CreateRoleDto[]) {
    validate([roleUniqueNameValidator, roleUniqueClaimValidator], roles);
    await checkClaimsExistAsync(roles);
    await checkDefaultRolesAsync(roles);
    await checkDeletedRolesHaveNoUsersAsync(roles);
    await rolesRepository.setRolesAsync(roles);
    return this.getAllRolesAsync();
  },
};

async function getRoleByIdAsync(roleId: number) {
  const role = await rolesRepository.getRoleByIdAsync(roleId);
  if (!role) {
    throw new RoleNotFoundError(roleId);
  }

  return role;
}

async function checkClaimsExistAsync(roles: CreateRoleDto[]) {
  const claimIds = roles.map((r) => r.claimIds).flat();
  const foundClaims = await claimsRepository.getClaimsByIdAsync(claimIds);
  const foundIds = foundClaims.map((f) => f.id);
  const notFoundIds = claimIds.filter((c) => !foundIds.includes(c));
  if (notFoundIds.length > 0) {
    throw new ClaimsNotFoundError(notFoundIds);
  }
}

async function checkDefaultRolesAsync(roles: CreateRoleDto[]) {
  const defaultRoles = await rolesRepository.getDefaultRolesAsync();
  const roleNames = new Set(roles.map((r) => r.name));
  const deleted: string[] = defaultRoles.map((d) => d.name).filter((r) => !roleNames.has(r));
  if (deleted.length > 0) {
    throw new DefaultRolesDeletedError(deleted);
  }

  const modified = defaultRoles
    .filter((d) => {
      const defaultClaimIds = d.claimCollection.$.map((c) => c.id).sort();
      const role = roles.find((r) => r.name === d.name)!;
      const claimIds = role.claimIds.sort();
      return d.level !== role.level || JSON.stringify(defaultClaimIds) !== JSON.stringify(claimIds);
    })
    .map((m) => m.name);

  if (modified.length > 0) {
    throw new DefaultRolesModifiedError(modified);
  }
}

async function checkDeletedRolesHaveNoUsersAsync(roles: CreateRoleDto[]) {
  const rolesMap = new Map<string, CreateRoleDto>(roles.map((r) => [r.name, r]));
  const existing = await rolesRepository.getAllRolesAsync();
  const deletedNames = existing.filter((e) => !rolesMap.get(e.name)).map((d) => d.name);
  const deletedRoles = await rolesRepository.getRolesByNameAsync(deletedNames);
  const deletedWithUsers = deletedRoles
    .filter((d) => d.userCollection.$.length > 0)
    .map((d) => d.name);

  if (deletedWithUsers.length > 0) {
    throw new RolesHaveUsersError(deletedWithUsers);
  }
}

function validate(validators: RoleValidator<any>[], roles: CreateRoleDto[]) {
  const errors: string[] = [];
  validators.forEach((v) => v.validate(errors, roles));
  if (errors.length > 0) {
    throw new ValidationError(errors);
  }
}
