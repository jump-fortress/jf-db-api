import { BaseEntity, Collection, type Opt, type Ref, defineEntity, p } from "@mikro-orm/core";

import { Division } from "./Division";
import { GlobalMultiEvent } from "./GlobalMultiEvent";
import { GlobalMultiLeaderboardItem } from "./GlobalMultiLeaderboardItem";
import { User } from "./User";

export class GlobalMultiParticipant extends BaseEntity {
  id!: number;
  user!: Ref<User>;
  event!: Ref<GlobalMultiEvent>;
  division!: Ref<Division>;
  resigned: boolean & Opt = false;
  globalMultiLeaderboardItemCollection = new Collection<GlobalMultiLeaderboardItem>(this);
}

export const GlobalMultiParticipantSchema = defineEntity({
  class: GlobalMultiParticipant,
  indexes: [{ name: "idx_global_multi_participant_3", properties: ["event", "user"] }],
  uniques: [{ name: "unq_global_multi_participant", properties: ["event", "user"] }],
  properties: {
    id: p.integer().primary(),
    user: () =>
      p
        .manyToOne(User)
        .ref()
        .updateRule("restrict")
        .deleteRule("restrict")
        .index("idx_global_multi_participant_2"),
    event: () =>
      p
        .manyToOne(GlobalMultiEvent)
        .ref()
        .updateRule("restrict")
        .deleteRule("cascade")
        .index("idx_global_multi_participant_1"),
    division: () =>
      p
        .manyToOne(Division)
        .ref()
        .updateRule("restrict")
        .deleteRule("restrict")
        .index("fk_global_multi_participant_division_id"),
    resigned: p.boolean(),
    globalMultiLeaderboardItemCollection: () =>
      p.oneToMany(GlobalMultiLeaderboardItem).mappedBy("participant"),
  },
});
