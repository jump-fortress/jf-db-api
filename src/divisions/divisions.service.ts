import { ValidationError } from "#/errors";
import { steamService } from "#/steam/steam.service";
import { SteamUserWithId, UserCount } from "#/types";

import {
  DivisionNotFoundError,
  DivisionsHaveUsersError,
  UnassignedDivisionsDeletedError,
} from "./divisions.errors";
import { divisionsRepository } from "./divisions.repository";
import {
  DivisionsListDto,
  DivisionValidator,
  CreateDivisionsListDto,
  CreateDivisionDto,
} from "./divisions.types";
import { divisionUniqueNameValidator } from "./validators/division-unique-name.validator";

export const divisionsService = {
  async getAllDivisionsAsync(): Promise<DivisionsListDto> {
    const divisions = await divisionsRepository.getAllDivisionsAsync();
    const groups = Object.groupBy(divisions, (d) => d.type);
    return {
      soldier: groups.soldier!.map(({ id, name, color }) => ({ id, name, color })),
      demoman: groups.demoman!.map(({ id, name, color }) => ({ id, name, color })),
    };
  },

  async getAllDivisionUserCountsAsync(): Promise<UserCount[]> {
    const divisions = await divisionsRepository.getAllDivisionsAsync();
    return await Promise.all(
      divisions.map(async ({ id, userCollection }) => ({
        id,
        userCount: await userCollection.loadCount(),
      })),
    );
  },

  async getDivisionUsersByIdAsync(divisionId: number): Promise<SteamUserWithId[]> {
    const division = await getDivisionByIdAsync(divisionId);
    const users = await division.userCollection.load();
    const steamUsers = await steamService.getUsersAsync(users.map((u) => u.steam64Id));
    return users.map(({ id, steam64Id }) => ({
      id,
      ...steamUsers.get(steam64Id)!,
    }));
  },

  async setDivisionsAsync(divisions: CreateDivisionsListDto) {
    validate([divisionUniqueNameValidator], divisions);
    checkUnassignedDivisions(divisions);
    await checkDeletedDivisionsHaveNoUsersAsync(divisions);
    await divisionsRepository.setDivisionsAsync(divisions);
  },
};

async function getDivisionByIdAsync(divisionId: number) {
  const division = await divisionsRepository.getDivisionByIdAsync(divisionId);
  if (!division) {
    throw new DivisionNotFoundError(divisionId);
  }

  return division;
}

async function checkDeletedDivisionsHaveNoUsersAsync(divisions: CreateDivisionsListDto) {
  const divisionsMap = new Map<string, CreateDivisionDto>([
    ...divisions.soldier.map((d) => [d.name, d] as const),
    ...divisions.demoman.map((d) => [d.name, d] as const),
  ]);

  const existing = await divisionsRepository.getAllDivisionsAsync();
  const deletedNames = existing.filter((e) => !divisionsMap.get(e.name)).map((d) => d.name);
  const deletedDivisions = await divisionsRepository.getDivisionsByNameAsync(deletedNames);
  const deletedWithUsers = deletedDivisions
    .filter((d) => d.userCollection.$.length > 0)
    .map((d) => d.name);
  if (deletedWithUsers.length > 0) {
    throw new DivisionsHaveUsersError(deletedWithUsers);
  }
}

function checkUnassignedDivisions(divisions: CreateDivisionsListDto) {
  const deleted: string[] = [];
  if (!divisions.soldier.find((d) => d.name === "Unassigned Soldier")) {
    deleted.push("Unassigned Soldier");
  }

  if (!divisions.demoman.find((d) => d.name === "Unassigned Demoman")) {
    deleted.push("Unassigned Demoman");
  }

  if (deleted.length > 0) {
    throw new UnassignedDivisionsDeletedError(deleted);
  }
}

function validate(validators: DivisionValidator[], divisions: CreateDivisionsListDto) {
  const errors: string[] = [];
  validators.forEach((v) => v.validate(errors, divisions));
  if (errors.length > 0) {
    throw new ValidationError(errors);
  }
}
