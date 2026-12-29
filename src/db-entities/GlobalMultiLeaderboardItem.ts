import { BaseEntity, Collection, type Ref, defineEntity, p } from "@mikro-orm/core";

import { GlobalMultiLeaderboardSubmission } from "./GlobalMultiLeaderboardSubmission";
import { GlobalMultiMap } from "./GlobalMultiMap";
import { GlobalMultiParticipant } from "./GlobalMultiParticipant";

export class GlobalMultiLeaderboardItem extends BaseEntity {
  id!: number;
  prTimestamp!: Date;
  prSecondsWhole!: number;
  prSecondsDecimal!: number;
  verified!: boolean;
  participant!: Ref<GlobalMultiParticipant>;
  map!: Ref<GlobalMultiMap>;
  globalMultiLeaderboardSubmissionCollection = new Collection<GlobalMultiLeaderboardSubmission>(
    this,
  );
}

export const GlobalMultiLeaderboardItemSchema = defineEntity({
  class: GlobalMultiLeaderboardItem,
  tableName: "global_multi_leaderboard",
  uniques: [{ name: "unq_global_multi_leaderboard", properties: ["map", "participant"] }],
  properties: {
    id: p.integer().primary(),
    prTimestamp: p.datetime(),
    prSecondsWhole: p.integer().unsigned(),
    prSecondsDecimal: p.tinyint().unsigned(),
    verified: p.boolean(),
    participant: () =>
      p
        .manyToOne(GlobalMultiParticipant)
        .ref()
        .updateRule("restrict")
        .deleteRule("cascade")
        .index("fk_global_multi_leaderboard_participant_id"),
    map: () =>
      p
        .manyToOne(GlobalMultiMap)
        .ref()
        .updateRule("restrict")
        .deleteRule("cascade")
        .index("idx_global_multi_leaderboard"),
    globalMultiLeaderboardSubmissionCollection: () =>
      p.oneToMany(GlobalMultiLeaderboardSubmission).mappedBy("leaderboardItem"),
  },
});
