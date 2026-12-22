import express from "express";

import { UserTempusIdStatus } from "#/db-entities/User";
import { AppError } from "#/errors";
import { bodySchema } from "#/middlewares/body-schema.middleware";
import { getAppError } from "#/middlewares/error-handler.middleware";
import { id } from "#/middlewares/id.middleware";
import { loggedIn } from "#/middlewares/logged-in.middleware";
import { querySchema } from "#/middlewares/query-schema.middleware";
import { userCan } from "#/middlewares/user-can.middleware";
import { TempusIdSchema, UserQuerySchema } from "#/schemas";
import { initSse } from "#/sse";
import { steamService } from "#/steam/steam.service";
import { TempusIdVerificationResult } from "#/tempus/tempus.types";
import { getAppUser } from "#/util";

import { SetUserDivisionsSchema, SetUserRoleSchema } from "./users.schemas";
import { usersService } from "./users.service";

export const usersRouter = express.Router();

usersRouter.get("/", querySchema(UserQuerySchema), async (req, res) => {
  const { query } = UserQuerySchema.parse(req.query);
  res.status(200).json(await usersService.queryUsersAsync(query));
});

usersRouter.get("/me", loggedIn, async (req, res) => {
  const user = req.user!;
  const steamUser = await steamService.getUserAsync(user.steam64Id);
  return res.status(200).json(getAppUser(user, steamUser));
});

usersRouter.get("/:userId", id("userId"), async (req, res) => {
  return res.status(200).json(await usersService.getAppUserByIdAsync(req.ids.userId));
});

usersRouter.post(
  "/set-role",
  loggedIn,
  userCan("manage users"),
  bodySchema(SetUserRoleSchema),
  async (req, res) => {
    await usersService.setUserRoleAsync(req.user!, SetUserRoleSchema.parse(req.body));
    res.status(204).send();
  },
);

usersRouter.post(
  "/set-divisions",
  loggedIn,
  userCan("manage user divisions"),
  bodySchema(SetUserDivisionsSchema),
  async (req, res) => {
    await usersService.setUserDivisionsAsync(SetUserDivisionsSchema.parse(req.body));
    res.status(204).send();
  },
);

usersRouter.post("/set-tempus-id", loggedIn, bodySchema(TempusIdSchema), async (req, res) => {
  const sse = initSse(res);
  const user = req.user!;
  const { tempusId } = TempusIdSchema.parse(req.body);
  try {
    if (!user.tempusId) {
      sse.send("Result", { status: UserTempusIdStatus.VERIFYING, tempusId });
    }

    const status = await usersService.verifyAndSetTempusIdAsync(user, tempusId);
    const result: TempusIdVerificationResult = { status, tempusId };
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
});
