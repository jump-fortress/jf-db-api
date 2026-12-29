import { GlobalMultiEvent } from "#/db-entities/GlobalMultiEvent";

import { GlobalMultiEventValidator, CreateGlobalMultiEventDto } from "../global-multies.types";

export const globalMultiUpdatedDateValidator: GlobalMultiEventValidator<string> = {
  validate(errors: string[], event: CreateGlobalMultiEventDto, _, originalEvent: GlobalMultiEvent) {
    const now = new Date();
    const fields = [
      {
        originalDate: originalEvent.start,
        date: event.start,
        name: "start",
      },
      {
        originalDate: originalEvent.end,
        date: event.end,
        name: "end",
      },
    ]
      .filter((df) => df.date && df.date < now && df.date.getTime() !== df.originalDate?.getTime())
      .map((df) => df.name);

    errors.push(...this.getMessages(fields));
  },

  getMessages(fields: string[]) {
    return fields.map((f) => `Event ${f} must be the same as current ${f} or be in the future`);
  },
};
