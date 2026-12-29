import { MikroORM } from "@mikro-orm/core";

import { AllOutEvent } from "./db-entities/AllOutEvent";
import { AllOutParticipant } from "./db-entities/AllOutParticipant";
import { AllOutStage1LeaderboardItem } from "./db-entities/AllOutStage1LeaderboardItem";
import { AllOutStage1Map } from "./db-entities/AllOutStage1Map";
import { AllOutStage2LeaderboardItem } from "./db-entities/AllOutStage2LeaderboardItem";
import { AllOutStage2Map } from "./db-entities/AllOutStage2Map";
import { AllOutStage3LeaderboardItem } from "./db-entities/AllOutStage3LeaderboardItem";
import { AllOutStage3Map } from "./db-entities/AllOutStage3Map";
import { Claim } from "./db-entities/Claim";
import { Division } from "./db-entities/Division";
import { GlobalMultiEvent } from "./db-entities/GlobalMultiEvent";
import { GlobalMultiLeaderboardItem } from "./db-entities/GlobalMultiLeaderboardItem";
import { GlobalMultiLeaderboardSubmission } from "./db-entities/GlobalMultiLeaderboardSubmission";
import { GlobalMultiMap } from "./db-entities/GlobalMultiMap";
import { GlobalMultiParticipant } from "./db-entities/GlobalMultiParticipant";
import { GlobalMultiPrize } from "./db-entities/GlobalMultiPrize";
import { LanEvent } from "./db-entities/LanEvent";
import { LanMap } from "./db-entities/LanMap";
import { LanParticipant } from "./db-entities/LanParticipant";
import { Role } from "./db-entities/Role";
import { TournamentEvent } from "./db-entities/TournamentEvent";
import { TournamentMap } from "./db-entities/TournamentMap";
import { TournamentMatchup } from "./db-entities/TournamentMatchup";
import { TournamentParticipant } from "./db-entities/TournamentParticipant";
import { TournamentPrize } from "./db-entities/TournamentPrize";
import { User } from "./db-entities/User";
import mikroOrmConfig from "./mikro-orm.config";

const orm: MikroORM = null!;
export const ctx = {
  orm,
  get em() {
    return this.orm.em;
  },
  get divisions() {
    return this.em.getRepository(Division);
  },
  get users() {
    return this.em.getRepository(User);
  },
  get roles() {
    return this.em.getRepository(Role);
  },
  get claims() {
    return this.em.getRepository(Claim);
  },
  get allOut() {
    return {
      events: this.em.getRepository(AllOutEvent),
      participants: this.em.getRepository(AllOutParticipant),
      stage1Maps: this.em.getRepository(AllOutStage1Map),
      stage1Leaderboard: this.em.getRepository(AllOutStage1LeaderboardItem),
      stage2Maps: this.em.getRepository(AllOutStage2Map),
      stage2Leaderboard: this.em.getRepository(AllOutStage2LeaderboardItem),
      stage3Maps: this.em.getRepository(AllOutStage3Map),
      stage3Leaderboard: this.em.getRepository(AllOutStage3LeaderboardItem),
    };
  },
  get lan() {
    return {
      events: this.em.getRepository(LanEvent),
      participants: this.em.getRepository(LanParticipant),
      maps: this.em.getRepository(LanMap),
    };
  },
  get globalMulties() {
    return {
      events: this.em.getRepository(GlobalMultiEvent),
      participants: this.em.getRepository(GlobalMultiParticipant),
      maps: this.em.getRepository(GlobalMultiMap),
      leaderboard: this.em.getRepository(GlobalMultiLeaderboardItem),
      leaderboardSubmissions: this.em.getRepository(GlobalMultiLeaderboardSubmission),
      prizes: this.em.getRepository(GlobalMultiPrize),
    };
  },
  get tournaments() {
    return {
      events: this.em.getRepository(TournamentEvent),
      participants: this.em.getRepository(TournamentParticipant),
      maps: this.em.getRepository(TournamentMap),
      matchups: this.em.getRepository(TournamentMatchup),
      prizes: this.em.getRepository(TournamentPrize),
    };
  },
  async saveAsync() {
    return await this.em.flush();
  },
};

export async function initCtx() {
  if (ctx.orm) {
    return;
  }

  ctx.orm = await MikroORM.init(mikroOrmConfig);
}
