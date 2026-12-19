import express from "express";

import { bodySchema } from "#/middlewares/body-schema.middleware";
import { loggedIn } from "#/middlewares/logged-in.middleware";
import { userCan } from "#/middlewares/user-can.middleware";

import { CreateDivisionsListSchema } from "./divisions.schemas";
import { divisionsService } from "./divisions.service";

export const divisionsRouter = express.Router();

divisionsRouter.get("/", async (_, res) => {
  res.status(200).json(await divisionsService.getAllDivisionsAsync());
});

divisionsRouter.get("/users", async (_, res) => {
  res.status(200).json(await divisionsService.getAllDivisionUsersAsync());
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
