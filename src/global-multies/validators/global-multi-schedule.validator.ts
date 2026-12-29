import { Schedule } from "#/types";

import { CreateGlobalMultiEventDto, GlobalMultiEventValidator } from "../global-multies.types";

export const globalMultiScheduleValidator: GlobalMultiEventValidator<Schedule> = {
  validate(errors: string[], event: CreateGlobalMultiEventDto) {
    if (event.start > event.end) {
      errors.push(...this.getMessages([{ earlier: "start time", later: "end time" }]));
    }
  },

  getMessages(invalidSchedules: Schedule[]) {
    return invalidSchedules.map((s) => `${s.later} cannot be earlier than ${s.earlier}`);
  },
};
