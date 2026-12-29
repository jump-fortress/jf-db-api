import { getDuplicates } from "#/util";

import { GlobalMultiEventValidator, CreateGlobalMultiEventDto } from "../global-multies.types";

export const globalMultiDivisionSingleMapValidator: GlobalMultiEventValidator<number> = {
  validate(errors: string[], event: CreateGlobalMultiEventDto) {
    const duplicates = getDuplicates(event.maps, (m) => m.divisionId);
    errors.push(...this.getMessages(duplicates.map((d) => d.divisionId)));
  },

  getMessages(divisionsWithMultipleMaps: number[]) {
    return divisionsWithMultipleMaps.map((dId) => `Division with id '${dId}' has multiple maps`);
  },
};
