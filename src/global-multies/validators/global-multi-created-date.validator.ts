import { CreateGlobalMultiEventDto, GlobalMultiEventValidator } from "../global-multies.types";

export const globalMultiCreatedDateValidator: GlobalMultiEventValidator<string> = {
  validate(errors: string[], event: CreateGlobalMultiEventDto) {
    const now = new Date();
    const fields = [
      {
        date: event.start,
        name: "start",
      },
      {
        date: event.end,
        name: "end",
      },
    ]
      .filter((df) => df.date && df.date < now)
      .map((df) => df.name);

    errors.push(...this.getMessages(fields));
  },

  getMessages(fields: string[]) {
    return fields.map((f) => `Event ${f} cannot be in the past`);
  },
};
