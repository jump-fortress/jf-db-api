import { allOutService } from "#/all-out/all-out.service";
import { globalMultiesService } from "#/global-multies/global-multies.service";
import { lanService } from "#/lan/lan.service";
import { tournamentsService } from "#/tournaments/tournaments.service";
import { EventPreviewDto } from "#/types";

export const eventsService = {
  async getAllEventPreviewsAsync(): Promise<EventPreviewDto[]> {
    const globalMultiEvents = await globalMultiesService.getAllEventPreviewsAsync();
    const lanEvents = await lanService.getAllEventPreviewsAsync();
    const allOutEvents = await allOutService.getAllEventPreviewsAsync();
    const tournamentEvents = await tournamentsService.getAllEventPreviewsAsync();
    return [
      ...getEventPreviewsWithType("global-multi", globalMultiEvents),
      ...getEventPreviewsWithType("lan", lanEvents),
      ...getEventPreviewsWithType("all-out", allOutEvents),
      ...getEventPreviewsWithType("tournament", tournamentEvents),
    ].sort((a, b) => b.event.start.getTime() - a.event.start.getTime());
  },
};

function getEventPreviewsWithType(
  type: EventPreviewDto["type"],
  events: EventPreviewDto["event"][],
) {
  return events.map((event) => ({
    type,
    event,
  }));
}
