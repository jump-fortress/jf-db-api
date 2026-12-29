import { BaseEntity, type Ref, defineEntity, p } from "@mikro-orm/core";

import { AllOutParticipant } from "./AllOutParticipant";
import { AllOutStage3Map } from "./AllOutStage3Map";

export class AllOutStage3LeaderboardItem extends BaseEntity {
  id!: number;
  prTimestamp!: Date;
  prSecondsWhole!: number;
  prSecondsDecimal!: number;
  participant!: Ref<AllOutParticipant>;
  map!: Ref<AllOutStage3Map>;
}

export const AllOutStage3LeaderboardItemSchema = defineEntity({
  class: AllOutStage3LeaderboardItem,
  tableName: "all_out_stage_3_leaderboard",
  uniques: [
    {
      name: "unq_all_out_stage_3_leaderboard",
      properties: ["map", "participant"],
    },
  ],
  checks: [
    {
      name: "chk_all_out_stage_3_leaderboard_pr_seconds_decimal",
      expression: "`pr_seconds_decimal` <= 99",
    },
  ],
  properties: {
    id: p.integer().primary(),
    prTimestamp: p.datetime(),
    prSecondsWhole: p.integer().unsigned(),
    prSecondsDecimal: p.tinyint().unsigned(),
    participant: () =>
      p
        .manyToOne(AllOutParticipant)
        .ref()
        .updateRule("restrict")
        .deleteRule("cascade")
        .index("fk_all_out_stage_3_leaderboard_participant_id"),
    map: () =>
      p
        .manyToOne(AllOutStage3Map)
        .ref()
        .updateRule("restrict")
        .deleteRule("cascade")
        .index("idx_all_out_stage_3_leaderboard"),
  },
});
