import { allOutRepository } from "#/all-out/all-out.repository";
import { Role } from "#/db-entities/Role";
import { User, UserTempusIdStatus } from "#/db-entities/User";
import { DivisionsNotFoundError } from "#/divisions/divisions.errors";
import { divisionsRepository } from "#/divisions/divisions.repository";
import { EventNotFoundError, UserNotFoundError, ValidationError } from "#/errors";
import { globalMultiesRepository } from "#/global-multies/global-multies.repository";
import { RoleNotFoundError } from "#/roles/roles.errors";
import { rolesRepository } from "#/roles/roles.repository";
import { steamService } from "#/steam/steam.service";
import { tempusService } from "#/tempus/tempus.service";
import { AppUser, LoadedUser } from "#/types";
import { convertToSteam64Id, getAppUser } from "#/util";

import {
  AlreadySetTempusIdError,
  CannotSetOwnRoleError,
  CannotSetRoleWithLevelError,
  CannotSetUserRoleError,
} from "./users.errors";
import { usersRepository } from "./users.repository";
import { SetUserDivisions, SetUserRole, UserDivisions } from "./users.types";
import { divisionTypeValidator } from "./validators/division-type.validator";

export const usersService = {
  async queryUsersAsync(query: string): Promise<AppUser[]> {
    const steam64Id = convertToSteam64Id(query);
    if (steam64Id) {
      const user = await usersRepository.getUserBySteamIdAsync(steam64Id);
      if (!user) {
        return [];
      }

      const steamUser = await steamService.getUserAsync(steam64Id);
      return [getAppUser(user, steamUser)];
    }

    const users = await usersRepository.getAllUsersAsync();
    const steamUsers = await steamService.getUsersAsync(users.map((u) => u.steam64Id));
    return users
      .map((u) => getAppUser(u, steamUsers.get(u.steam64Id)!))
      .filter((u) => u.name.toLowerCase().includes(query.toLowerCase()));
  },

  async getAppUserByIdAsync(userId: number): Promise<AppUser> {
    const user = await getUserAsync(userId);
    const steamUser = await steamService.getUserAsync(user.steam64Id);
    return getAppUser(user, steamUser);
  },

  async verifyAndSetTempusIdAsync(user: User, tempusId: number) {
    checkUserTempusIdNotSet(user);
    await usersRepository.setTempusIdStatus(user, UserTempusIdStatus.VERIFYING);
    const status = await tempusService.verifyTempusIdAsync({ steam64Id: user.steam64Id, tempusId });
    if (status === UserTempusIdStatus.FAILED) {
      await usersRepository.setTempusIdStatus(user, status);
    } else {
      await usersRepository.setTempusIdAsync(user, tempusId);
    }

    return status;
  },

  async setUserDivisionsAsync(setUserDivisions: SetUserDivisions) {
    const user = await getUserAsync(setUserDivisions.userId);
    const divisions = await getDivisionsAsync(setUserDivisions);
    validateDivisionTypes(divisions);
    await usersRepository.setUserDivisionsAsync(user, divisions);
    await updateUserParticipationsAsync(user);
  },

  async setUserRoleAsync(adminUser: LoadedUser, setUserRole: SetUserRole) {
    const otherUser = await getUserAsync(setUserRole.userId);
    const role = await getRoleAsync(setUserRole.roleId);
    checkUserCanSetRole(adminUser, otherUser, role);
    await usersRepository.setUserRoleAsync(otherUser, role);
  },
};

function checkUserTempusIdNotSet(user: User) {
  if (user.tempusId) {
    throw new AlreadySetTempusIdError(user);
  }
}

function checkUserCanSetRole(adminUser: LoadedUser, otherUser: LoadedUser, role: Role) {
  if (adminUser.id === otherUser.id) {
    throw new CannotSetOwnRoleError();
  }

  if (adminUser.role.$.level >= role.level) {
    throw new CannotSetRoleWithLevelError();
  }

  if (otherUser.role.$.level <= adminUser.role.$.level) {
    throw new CannotSetUserRoleError();
  }
}

async function getUserAsync(userId: number) {
  const user = await usersRepository.getUserByIdAsync(userId);
  if (!user) {
    throw new UserNotFoundError(userId);
  }

  return user;
}

async function getRoleAsync(roleId: number) {
  const role = await rolesRepository.getRoleByIdAsync(roleId);
  if (!role) {
    throw new RoleNotFoundError(roleId);
  }

  return role;
}

async function getDivisionsAsync({
  soldierDivisionId,
  demomanDivisionId,
}: {
  soldierDivisionId: number;
  demomanDivisionId: number;
}): Promise<UserDivisions> {
  const soldierDivision = await divisionsRepository.getDivisionByIdAsync(soldierDivisionId);
  const demomanDivision = await divisionsRepository.getDivisionByIdAsync(demomanDivisionId);
  const notFoundDivisions = [];
  if (!soldierDivision) {
    notFoundDivisions.push(soldierDivisionId);
  }

  if (!demomanDivision) {
    notFoundDivisions.push(demomanDivisionId);
  }

  if (notFoundDivisions.length > 0) {
    throw new DivisionsNotFoundError(notFoundDivisions);
  }

  return {
    soldierDivision: soldierDivision!,
    demomanDivision: demomanDivision!,
  };
}

function validateDivisionTypes(divisions: UserDivisions) {
  const errors: string[] = [];
  divisionTypeValidator.validate(errors, divisions);
  if (errors.length > 0) {
    throw new ValidationError(errors);
  }
}

async function updateUserParticipationsAsync(user: LoadedUser) {
  const now = new Date();
  const upcomingAllOutParticipations = await user.allOutParticipantCollection.loadItems({
    where: { event: { stage1Start: { $gt: now } } },
  });

  const upcomingGlobalMultiParticipations = await user.globalMultiParticipantCollection.loadItems({
    where: { event: { start: { $gt: now } } },
  });

  await Promise.all([
    ...upcomingAllOutParticipations.map(async (p) => {
      if (!(await allOutRepository.userHasEventDivisionsAsync(p.event.id, user))) {
        return allOutRepository.deleteRegistrationAsync({ user, eventId: p.event.id });
      } else {
        return allOutRepository.setParticipantDivisionsAsync(
          p,
          user.divisionCollection.$.getItems(),
        );
      }
    }),
    ...upcomingGlobalMultiParticipations.map(async (p) => {
      const event = await p.event.load({ populate: ["type"] });
      if (!event) {
        throw new EventNotFoundError(p.event.id);
      }

      const division = user.divisionCollection.$.find((d) => d.type === event.type)!;
      if (!(await globalMultiesRepository.userHasEventDivisionsAsync(p.event.id, user))) {
        return globalMultiesRepository.deleteRegistrationAsync({ user, eventId: p.event.id });
      } else {
        return globalMultiesRepository.setParticipantDivisionAsync(p, division);
      }
    }),
  ]);
}
