import { BaseEntity, Collection, type Opt, defineEntity, p } from "@mikro-orm/core";

import { GlobalMultiLeaderboardSubmission } from "./GlobalMultiLeaderboardSubmission";
import { GlobalMultiMap } from "./GlobalMultiMap";
import { GlobalMultiParticipant } from "./GlobalMultiParticipant";
import { GlobalMultiPrize } from "./GlobalMultiPrize";

export class GlobalMultiEvent extends BaseEntity {
  id!: number;
  name!: string;
  type!: TGlobalMultiEventType;
  canceled: boolean & Opt = false;
  description!: string;
  start!: Date;
  end!: Date;
  globalMultiLeaderboardSubmissionCollection = new Collection<GlobalMultiLeaderboardSubmission>(
    this,
  );
  globalMultiMapCollection = new Collection<GlobalMultiMap>(this);
  globalMultiParticipantCollection = new Collection<GlobalMultiParticipant>(this);
  globalMultiPrizeCollection = new Collection<GlobalMultiPrize>(this);
}

export const GlobalMultiEventType = {
  SOLDIER: "soldier",
  DEMOMAN: "demoman",
} as const;

export type TGlobalMultiEventType =
  (typeof GlobalMultiEventType)[keyof typeof GlobalMultiEventType];

export const GlobalMultiEventSchema = defineEntity({
  class: GlobalMultiEvent,
  properties: {
    id: p.integer().primary(),
    name: p.string().length(100),
    type: p.enum(() => GlobalMultiEventType),
    canceled: p.boolean(),
    description: p.text().length(65535),
    start: p.datetime(),
    end: p.datetime(),
    globalMultiLeaderboardSubmissionCollection: () =>
      p.oneToMany(GlobalMultiLeaderboardSubmission).mappedBy("event"),
    globalMultiMapCollection: () => p.oneToMany(GlobalMultiMap).mappedBy("event"),
    globalMultiParticipantCollection: () => p.oneToMany(GlobalMultiParticipant).mappedBy("event"),
    globalMultiPrizeCollection: () => p.oneToMany(GlobalMultiPrize).mappedBy("event"),
  },
});
