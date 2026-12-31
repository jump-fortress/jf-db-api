import express from "express";

import { bodySchema } from "#/middlewares/body-schema.middleware";
import { id } from "#/middlewares/id.middleware";
import { loggedIn } from "#/middlewares/logged-in.middleware";
import { userCan } from "#/middlewares/user-can.middleware";
import { SetCanceledSchema, SetDisqualificationsSchema } from "#/schemas";

import { CreateLanEventSchema } from "./lan.schemas";
import { lanService } from "./lan.service";

export const lanRouter = express.Router();

lanRouter.get("/events", async (_, res) => {
  res.status(200).json(await lanService.getAllEventPreviewsAsync());
});

lanRouter.get("/events/:eventId", id("eventId"), async (req, res) => {
  res.status(200).json(await lanService.getEventDetailsAsync(req.ids.eventId));
});

lanRouter.post(
  "/events",
  loggedIn,
  userCan("manage events"),
  bodySchema(CreateLanEventSchema),
  async (req, res) => {
    res.status(201).json(await lanService.createEventAsync(CreateLanEventSchema.parse(req.body)));
  },
);

lanRouter.put(
  "/events/:eventId",
  loggedIn,
  userCan("manage events"),
  bodySchema(CreateLanEventSchema),
  id("eventId"),
  async (req, res) => {
    res
      .status(200)
      .json(
        await lanService.updateEventAsync(req.ids.eventId, CreateLanEventSchema.parse(req.body)),
      );
  },
);

lanRouter.post(
  "/events/:eventId/set-canceled",
  loggedIn,
  userCan("manage events"),
  bodySchema(SetCanceledSchema),
  id("eventId"),
  async (req, res) => {
    await lanService.setEventCanceledAsync(
      req.ids.eventId,
      SetCanceledSchema.parse(req.body).canceled,
    );
    res.status(204).send();
  },
);

lanRouter.post(
  "/set-disqualifications",
  loggedIn,
  userCan("manage events"),
  bodySchema(SetDisqualificationsSchema),
  async (req, res) => {
    await lanService.setParticipantDisqualificationsAsync(
      SetDisqualificationsSchema.parse(req.body),
    );

    res.status(204).send();
  },
);

lanRouter.delete(
  "/events/:eventId",
  loggedIn,
  userCan("manage events"),
  id("eventId"),
  async (req, res) => {
    await lanService.deleteEventAsync(req.ids.eventId);
    res.status(204).send();
  },
);
