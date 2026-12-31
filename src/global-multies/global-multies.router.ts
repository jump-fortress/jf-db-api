import express from "express";

import { AppError } from "#/errors";
import { bodySchema } from "#/middlewares/body-schema.middleware";
import { getAppError } from "#/middlewares/error-handler.middleware";
import { id } from "#/middlewares/id.middleware";
import { loggedIn } from "#/middlewares/logged-in.middleware";
import { userCan } from "#/middlewares/user-can.middleware";
import { SetCanceledSchema } from "#/schemas";
import { initSse } from "#/sse";

import {
  CreateGlobalMultiEventSchema,
  GlobalMultiTimeSubmissionDetailsSchema,
} from "./global-multies.schemas";
import { globalMultiesService } from "./global-multies.service";

export const globalMultiesRouter = express.Router();

globalMultiesRouter.get("/events", async (_, res) => {
  res.status(200).json(await globalMultiesService.getAllEventPreviewsAsync());
});

globalMultiesRouter.get("/events/:eventId", id("eventId"), async (req, res) => {
  res.status(200).json(await globalMultiesService.getEventDetailsAsync(req.ids.eventId));
});

globalMultiesRouter.get("/events/:eventId/participants", id("eventId"), async (req, res) => {
  res.status(200).json(await globalMultiesService.getAllEventParticipantsAsync(req.ids.eventId));
});

globalMultiesRouter.get(
  "/events/:eventId/registration",
  loggedIn,
  id("eventId"),
  async (req, res) => {
    const registration = {
      eventId: req.ids.eventId,
      user: req.user!,
    };

    res.status(200).json(await globalMultiesService.getRegistrationDetailsAsync(registration));
  },
);

globalMultiesRouter.get("/leaderboard/:mapId", id("mapId"), async (req, res) => {
  const sse = initSse(res);
  try {
    const subscriberId = await globalMultiesService.subscribeToLeaderboardAsync(
      req.ids.mapId,
      (items) => {
        sse.send("Items", items);
      },
    );

    sse.onClose = () => globalMultiesService.unsubscribeFromLeaderboard(subscriberId);
  } catch (err) {
    if (err instanceof AppError) {
      sse.send("Error", getAppError(err as AppError));
    } else {
      sse.send("Error", "Something went wrong");
    }

    sse.close();
  }
});

globalMultiesRouter.post(
  "/events",
  loggedIn,
  userCan("manage events"),
  bodySchema(CreateGlobalMultiEventSchema),
  async (req, res) => {
    res
      .status(201)
      .json(
        await globalMultiesService.createEventAsync(CreateGlobalMultiEventSchema.parse(req.body)),
      );
  },
);

globalMultiesRouter.post(
  "/events/:eventId/set-canceled",
  loggedIn,
  userCan("manage events"),
  bodySchema(SetCanceledSchema),
  id("eventId"),
  async (req, res) => {
    await globalMultiesService.setEventCanceledAsync(
      req.ids.eventId,
      SetCanceledSchema.parse(req.body).canceled,
    );
    res.status(204).send();
  },
);

globalMultiesRouter.post(
  "/events/:eventId/registration",
  loggedIn,
  id("eventId"),
  async (req, res) => {
    const registration = {
      eventId: req.ids.eventId,
      user: req.user!,
    };

    await globalMultiesService.registerAsync(registration);
    res.status(204).send();
  },
);

globalMultiesRouter.post("/events/:eventId/resign", loggedIn, id("eventId"), async (req, res) => {
  const registration = {
    eventId: req.ids.eventId,
    user: req.user!,
  };

  await globalMultiesService.resignOrDeleteRegistrationAsync(registration);
  res.status(204).send();
});

globalMultiesRouter.post(
  "/events/:eventId/submit-time",
  loggedIn,
  id("eventId"),
  bodySchema(GlobalMultiTimeSubmissionDetailsSchema),
  async (req, res) => {
    const sse = initSse(res);
    const submission = {
      eventId: req.ids.eventId,
      details: GlobalMultiTimeSubmissionDetailsSchema.parse(req.body).details,
    };

    try {
      const result = await globalMultiesService.submitTimeAsync(req.user!, submission);
      sse.send("Result", result);
    } catch (err) {
      console.log(err);
      if (err instanceof AppError) {
        sse.send("Error", getAppError(err as AppError));
      } else {
        sse.send("Error", "Something went wrong");
      }
    }

    sse.close();
  },
);

globalMultiesRouter.put(
  "/events/:eventId",
  loggedIn,
  userCan("manage events"),
  bodySchema(CreateGlobalMultiEventSchema),
  id("eventId"),
  async (req, res) => {
    res
      .status(200)
      .json(
        await globalMultiesService.updateEventAsync(
          req.ids.eventId,
          CreateGlobalMultiEventSchema.parse(req.body),
        ),
      );
  },
);

globalMultiesRouter.delete(
  "/events/:eventId",
  loggedIn,
  userCan("manage events"),
  id("eventId"),
  async (req, res) => {
    await globalMultiesService.deleteEventAsync(req.ids.eventId);
    res.status(204).send();
  },
);
