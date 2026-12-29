import { BaseEntity, Collection, type Ref, defineEntity, p } from "@mikro-orm/core";

import { Division } from "./Division";
import { GlobalMultiEvent } from "./GlobalMultiEvent";
import { GlobalMultiLeaderboardItem } from "./GlobalMultiLeaderboardItem";

export class GlobalMultiMap extends BaseEntity {
  id!: number;
  name!: string;
  division!: Ref<Division>;
  event!: Ref<GlobalMultiEvent>;
  globalMultiLeaderboardItemCollection = new Collection<GlobalMultiLeaderboardItem>(this);
}

export const GlobalMultiMapSchema = defineEntity({
  class: GlobalMultiMap,
  uniques: [{ name: "unq_global_multi_map", properties: ["event", "name"] }],
  checks: [{ name: "chk_global_multi_map_name", expression: "char_length(`name`) > 0" }],
  properties: {
    id: p.integer().primary(),
    name: p.string().length(100),
    division: () =>
      p
        .manyToOne(Division)
        .ref()
        .updateRule("restrict")
        .deleteRule("restrict")
        .index("fk_global_multi_map_divison_id"),
    event: () =>
      p
        .manyToOne(GlobalMultiEvent)
        .ref()
        .updateRule("restrict")
        .deleteRule("cascade")
        .index("idx_global_multi_map"),
    globalMultiLeaderboardItemCollection: () =>
      p.oneToMany(GlobalMultiLeaderboardItem).mappedBy("map"),
  },
});
