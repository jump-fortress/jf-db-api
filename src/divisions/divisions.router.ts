import express from "express";

import { bodySchema } from "#/middlewares/body-schema.middleware";
import { id } from "#/middlewares/id.middleware";
import { loggedIn } from "#/middlewares/logged-in.middleware";
import { userCan } from "#/middlewares/user-can.middleware";

import { CreateDivisionsListSchema } from "./divisions.schemas";
import { divisionsService } from "./divisions.service";

export const divisionsRouter = express.Router();

divisionsRouter.get("/", async (_, res) => {
  res.status(200).json(await divisionsService.getAllDivisionsAsync());
});

divisionsRouter.get("/user-counts", async (_, res) => {
  res.status(200).json(await divisionsService.getAllDivisionUserCountsAsync());
});

divisionsRouter.get("/:divisionId/users", id("divisionId"), async (req, res) => {
  res.status(200).json(await divisionsService.getDivisionUsersByIdAsync(req.ids.divisionId));
});

divisionsRouter.post(
  "/",
  loggedIn,
  userCan("manage divisions"),
  bodySchema(CreateDivisionsListSchema),
  async (req, res) => {
    await divisionsService.setDivisionsAsync(CreateDivisionsListSchema.parse(req.body));
    res.status(204).send();
  },
);
