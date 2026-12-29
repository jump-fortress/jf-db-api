import { BaseEntity, type Ref, defineEntity, p } from "@mikro-orm/core";

import { GlobalMultiEvent } from "./GlobalMultiEvent";
import { GlobalMultiLeaderboardItem } from "./GlobalMultiLeaderboardItem";

export class GlobalMultiLeaderboardSubmission extends BaseEntity {
  id!: number;
  submissionTimestamp!: Date;
  tempusServerId!: number;
  leaderboardItem!: Ref<GlobalMultiLeaderboardItem>;
  event!: Ref<GlobalMultiEvent>;
}

export const GlobalMultiLeaderboardSubmissionSchema = defineEntity({
  class: GlobalMultiLeaderboardSubmission,
  uniques: [
    {
      name: "unq_global_multi_leaderboard_submissions",
      properties: ["event", "leaderboardItem"],
    },
  ],
  properties: {
    id: p.integer().primary(),
    submissionTimestamp: p.datetime(),
    tempusServerId: p.integer().unsigned(),
    leaderboardItem: () =>
      p
        .manyToOne(GlobalMultiLeaderboardItem)
        .ref()
        .updateRule("restrict")
        .deleteRule("cascade")
        .index("fk_global_multi_leaderboard_submissions_leaderboard_item_id"),
    event: () => p.manyToOne(GlobalMultiEvent).ref().updateRule("restrict").deleteRule("cascade"),
  },
});
