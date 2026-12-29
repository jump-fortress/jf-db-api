import { BaseEntity, Collection, defineEntity, p } from "@mikro-orm/core";

import { AllOutParticipant } from "./AllOutParticipant";
import { AllOutStage1Map } from "./AllOutStage1Map";
import { AllOutStage2Map } from "./AllOutStage2Map";
import { AllOutStage3Map } from "./AllOutStage3Map";
import { BountyPrize } from "./BountyPrize";
import { GlobalMultiMap } from "./GlobalMultiMap";
import { GlobalMultiParticipant } from "./GlobalMultiParticipant";
import { GlobalMultiPrize } from "./GlobalMultiPrize";
import { User } from "./User";

export class Division extends BaseEntity {
  id!: number;
  name!: string;
  color!: string;
  type!: TDivisionType;
  allOutParticipantCollection = new Collection<AllOutParticipant>(this);
  allOutStage1MapCollection = new Collection<AllOutStage1Map>(this);
  allOutStage2MapCollection = new Collection<AllOutStage2Map>(this);
  allOutStage3MapCollection = new Collection<AllOutStage3Map>(this);
  bountyPrizeCollection = new Collection<BountyPrize>(this);
  globalMultiMapCollection = new Collection<GlobalMultiMap>(this);
  globalMultiParticipantCollection = new Collection<GlobalMultiParticipant>(this);
  globalMultiPrizeCollection = new Collection<GlobalMultiPrize>(this);
  userCollection = new Collection<User>(this);
}

export const DivisionType = {
  SOLDIER: "soldier",
  DEMOMAN: "demoman",
} as const;

export type TDivisionType = (typeof DivisionType)[keyof typeof DivisionType];

export const DivisionSchema = defineEntity({
  class: Division,
  checks: [
    { name: "chk_division_color", expression: "char_length(`color`) = 7" },
    { name: "chk_division_name", expression: "char_length(`name`) > 0" },
  ],
  properties: {
    id: p.integer().primary(),
    name: p.string().length(30).unique("unq_division"),
    color: p.string().length(7),
    type: p.enum(() => DivisionType),
    allOutParticipantCollection: () =>
      p.manyToMany(AllOutParticipant).mappedBy("divisionCollection"),
    allOutStage1MapCollection: () => p.oneToMany(AllOutStage1Map).mappedBy("division"),
    allOutStage2MapCollection: () => p.oneToMany(AllOutStage2Map).mappedBy("division"),
    allOutStage3MapCollection: () => p.oneToMany(AllOutStage3Map).mappedBy("division"),
    bountyPrizeCollection: () => p.oneToMany(BountyPrize).mappedBy("division"),
    globalMultiMapCollection: () => p.oneToMany(GlobalMultiMap).mappedBy("division"),
    globalMultiParticipantCollection: () =>
      p.oneToMany(GlobalMultiParticipant).mappedBy("division"),
    globalMultiPrizeCollection: () => p.oneToMany(GlobalMultiPrize).mappedBy("division"),
    userCollection: () => p.manyToMany(User).mappedBy("divisionCollection"),
  },
});
