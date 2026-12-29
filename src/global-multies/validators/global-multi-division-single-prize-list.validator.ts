import { getDuplicates } from "#/util";

import { GlobalMultiEventValidator, CreateGlobalMultiEventDto } from "../global-multies.types";

export const globalMultiDivisionSinglePrizeListValidator: GlobalMultiEventValidator<number> = {
  validate(errors: string[], event: CreateGlobalMultiEventDto) {
    const duplicates = getDuplicates(event.prizes, (p) => p.divisionId);
    errors.push(...this.getMessages(duplicates.map((d) => d.divisionId)));
  },

  getMessages(divisionsWithMultiplePrizeLists: number[]) {
    return divisionsWithMultiplePrizeLists.map(
      (dId) => `Division with id '${dId}' has multiple prize lists`,
    );
  },
};
