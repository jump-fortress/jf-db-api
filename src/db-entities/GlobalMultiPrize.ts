import { BaseEntity, type Ref, defineEntity, p } from "@mikro-orm/core";

import { Division } from "./Division";
import { GlobalMultiEvent } from "./GlobalMultiEvent";

export class GlobalMultiPrize extends BaseEntity {
  id!: number;
  keyAmount!: number;
  placement!: number;
  division!: Ref<Division>;
  event!: Ref<GlobalMultiEvent>;
}

export const GlobalMultiPrizeSchema = defineEntity({
  class: GlobalMultiPrize,
  uniques: [
    {
      name: "unq_global_multi_prize",
      properties: ["event", "division", "placement"],
    },
  ],
  checks: [
    { name: "chk_global_multi_prize_keys", expression: "`key_amount` > 0" },
    { name: "chk_global_multi_prize_placement", expression: "`placement` > 0" },
  ],
  properties: {
    id: p.integer().primary(),
    keyAmount: p.integer().unsigned(),
    placement: p.integer().unsigned(),
    division: () =>
      p
        .manyToOne(Division)
        .ref()
        .updateRule("restrict")
        .deleteRule("restrict")
        .index("fk_global_multi_prize_divison_id"),
    event: () =>
      p
        .manyToOne(GlobalMultiEvent)
        .ref()
        .updateRule("restrict")
        .deleteRule("cascade")
        .index("idx_global_multi_prize"),
  },
});
