import { claimNames } from "#/claim-names";

import { componentSchemas } from "./components";

type ErrorStatus = 400 | 403 | 404 | 409 | 502;

type Success =
  | { status: 200 | 201; description: string; schema: string }
  | { status: 200 | 201; description: string; arrayOf: string }
  | { status: 200; description: string }
  | { status: 204; description: string }
  | { status: 302; description: string }
  | { status: 200; description: string; sse: Record<string, unknown> };

type Route = {
  method: "get" | "post" | "put" | "delete";
  path: string;
  tag: string;
  operationId: string;
  summary: string;
  description?: string;
  claim?: (typeof claimNames)[number];
  auth?: boolean;
  query?: string;
  queryParams?: object[];
  body?: string;
  bodyArray?: boolean;
  success: Success;
  input?: boolean;
  errors?: ErrorStatus[];
};

const appErrorSchema = {
  oneOf: [schemaRef("AppErrorMessage"), schemaRef("AppErrorMessages")],
};

const appErrorOrString = {
  oneOf: [...appErrorSchema.oneOf, { type: "string" }],
};

const routes: Route[] = [
  {
    method: "get",
    path: "/openapi.json",
    tag: "System",
    operationId: "getOpenApiDocument",
    summary: "Get the OpenAPI document",
    success: {
      status: 200,
      description: "The OpenAPI 3.0 document for this API.",
    },
  },
  {
    method: "get",
    path: "/heartbeat",
    tag: "System",
    operationId: "heartbeat",
    summary: "Check API availability",
    success: { status: 204, description: "The API is available." },
  },
  {
    method: "get",
    path: "/auth/init",
    tag: "Auth",
    operationId: "startSteamLogin",
    summary: "Redirect to Steam OpenID",
    description: "Sends the browser to Steam. Steam returns the browser to GET /auth/callback.",
    success: {
      status: 302,
      description: "Redirect to the Steam OpenID login page.",
    },
  },
  {
    method: "get",
    path: "/auth/callback",
    tag: "Auth",
    operationId: "finishSteamLogin",
    summary: "Finish Steam OpenID and return a JWT",
    description:
      "Steam redirects the browser here. Pass the query string through unchanged. Parameters other than the ones listed are forwarded to Steam. A cancelled or invalid login responds with 400.",
    queryParams: [
      openIdParam("openid.mode", "Steam OpenID mode. A completed login uses id_res."),
      openIdParam(
        "openid.claimed_id",
        "Claimed Steam identity, ending in the 17-digit steam64 id.",
      ),
      openIdParam("openid.return_to", "Must match this server's configured callback URL."),
    ],
    success: {
      status: 200,
      description: "JWT and the signed-in user.",
      schema: "AuthResponse",
    },
    errors: [400, 404, 502],
  },
  {
    method: "get",
    path: "/users",
    tag: "Users",
    operationId: "queryUsers",
    summary: "Search users",
    description:
      "A Steam id2, id3, or steam64 id returns that user. Any other string returns users whose Steam name contains it.",
    query: "UserQuery",
    success: { status: 200, description: "Matching users.", arrayOf: "AppUser" },
    input: true,
    errors: [404, 502],
  },
  {
    method: "get",
    path: "/users/me",
    tag: "Users",
    operationId: "getCurrentUser",
    summary: "Get the signed-in user",
    auth: true,
    success: { status: 200, description: "The signed-in user.", schema: "AppUser" },
    errors: [502],
  },
  {
    method: "get",
    path: "/users/{userId}",
    tag: "Users",
    operationId: "getUser",
    summary: "Get a user by id",
    success: { status: 200, description: "The user.", schema: "AppUser" },
    input: true,
    errors: [404, 502],
  },
  {
    method: "post",
    path: "/users/set-role",
    tag: "Users",
    operationId: "setUserRole",
    summary: "Set a user's role",
    claim: "manage users",
    body: "SetUserRole",
    success: { status: 204, description: "Role updated." },
    input: true,
    errors: [403, 404],
  },
  {
    method: "post",
    path: "/users/set-divisions",
    tag: "Users",
    operationId: "setUserDivisions",
    summary: "Set a user's soldier and demoman divisions",
    claim: "manage user divisions",
    body: "SetUserDivisions",
    success: { status: 204, description: "Divisions updated." },
    input: true,
    errors: [400, 404],
  },
  {
    method: "post",
    path: "/users/set-tempus-id",
    tag: "Users",
    operationId: "setTempusId",
    summary: "Verify and save the signed-in user's Tempus id",
    description:
      "Opens an event stream and closes it after one event. Result is TempusIdVerificationResult. Error is an app error object, or the string Something went wrong.",
    auth: true,
    body: "TempusId",
    success: {
      status: 200,
      description: "Event stream. Closes after a Result or Error event.",
      sse: {
        Result: schemaRef("TempusIdVerificationResult"),
        Error: appErrorOrString,
      },
    },
    input: true,
  },
  {
    method: "get",
    path: "/divisions",
    tag: "Divisions",
    operationId: "listDivisions",
    summary: "List divisions",
    success: { status: 200, description: "Soldier and demoman divisions.", schema: "Divisions" },
  },
  {
    method: "get",
    path: "/divisions/user-counts",
    tag: "Divisions",
    operationId: "listDivisionUserCounts",
    summary: "List user counts for divisions",
    success: {
      status: 200,
      description: "User counts grouped by division id.",
      arrayOf: "UserCount",
    },
  },
  {
    method: "get",
    path: "/divisions/{divisionId}/users",
    tag: "Divisions",
    operationId: "listUsersInDivision",
    summary: "List users in a division",
    success: {
      status: 200,
      description: "Users assigned to the division.",
      arrayOf: "SteamUserWithId",
    },
    input: true,
    errors: [404, 502],
  },
  {
    method: "post",
    path: "/divisions",
    tag: "Divisions",
    operationId: "setDivisions",
    summary: "Replace the division lists",
    claim: "manage divisions",
    body: "CreateDivisionsList",
    success: { status: 204, description: "Divisions replaced." },
    input: true,
    errors: [400, 403],
  },
  {
    method: "get",
    path: "/claims",
    tag: "Claims",
    operationId: "listClaims",
    summary: "List claims",
    success: { status: 200, description: "All claims.", arrayOf: "Claim" },
  },
  {
    method: "get",
    path: "/roles",
    tag: "Roles",
    operationId: "listRoles",
    summary: "List roles",
    success: { status: 200, description: "All roles and their claims.", arrayOf: "Role" },
  },
  {
    method: "get",
    path: "/roles/user-counts",
    tag: "Roles",
    operationId: "listRoleUserCounts",
    summary: "List user counts for roles",
    success: {
      status: 200,
      description: "User counts grouped by role id.",
      arrayOf: "UserCount",
    },
  },
  {
    method: "get",
    path: "/roles/{roleId}/users",
    tag: "Roles",
    operationId: "listUsersInRole",
    summary: "List users in a role",
    success: {
      status: 200,
      description: "Users assigned to the role.",
      arrayOf: "SteamUserWithId",
    },
    input: true,
    errors: [404, 502],
  },
  {
    method: "post",
    path: "/roles",
    tag: "Roles",
    operationId: "setRoles",
    summary: "Replace the role list",
    claim: "manage roles",
    body: "CreateRole",
    bodyArray: true,
    success: { status: 204, description: "Roles replaced." },
    input: true,
    errors: [400, 403, 404],
  },
  {
    method: "get",
    path: "/events",
    tag: "Events",
    operationId: "listEvents",
    summary: "List all upcoming and past event previews",
    success: {
      status: 200,
      description: "Event previews with their event type.",
      arrayOf: "EventPreview",
    },
  },
  {
    method: "get",
    path: "/tempus/servers",
    tag: "Tempus",
    operationId: "listTempusServers",
    summary: "List Tempus servers",
    success: {
      status: 200,
      description: "Available Tempus servers.",
      arrayOf: "TempusServer",
    },
    errors: [502],
  },
  {
    method: "get",
    path: "/global-multies/events",
    tag: "Monthlies",
    operationId: "listGlobalMultiEvents",
    summary: "List global multi events",
    success: {
      status: 200,
      description: "Event previews.",
      arrayOf: "GlobalMultiEventPreview",
    },
  },
  {
    method: "get",
    path: "/global-multies/events/{eventId}",
    tag: "Monthlies",
    operationId: "getGlobalMultiEvent",
    summary: "Get a global multi event",
    success: { status: 200, description: "Event details.", schema: "GlobalMultiEventDetails" },
    input: true,
    errors: [404],
  },
  {
    method: "get",
    path: "/global-multies/events/{eventId}/participants",
    tag: "Monthlies",
    operationId: "listGlobalMultiParticipants",
    summary: "List global multi event participants",
    success: { status: 200, description: "Participants.", arrayOf: "GlobalMultiParticipant" },
    input: true,
    errors: [404, 502],
  },
  {
    method: "get",
    path: "/global-multies/events/{eventId}/registration",
    tag: "Monthlies",
    operationId: "getGlobalMultiRegistration",
    summary: "Get the signed-in user's global multi registration",
    auth: true,
    success: { status: 200, description: "Registration state.", schema: "Registration" },
    input: true,
    errors: [404],
  },
  {
    method: "get",
    path: "/global-multies/leaderboard/{mapId}",
    tag: "Monthlies",
    operationId: "streamGlobalMultiLeaderboard",
    summary: "Stream a global multi map leaderboard",
    description:
      "Stays open and sends Items again when the leaderboard changes. Error is an app error object, or the string Something went wrong. The stream ends after an Error event.",
    success: {
      status: 200,
      description: "Event stream of leaderboard items.",
      sse: {
        Items: { type: "array", items: schemaRef("GlobalMultiLeaderboardItem") },
        Error: appErrorOrString,
      },
    },
    input: true,
  },
  {
    method: "post",
    path: "/global-multies/events",
    tag: "Monthlies",
    operationId: "createGlobalMultiEvent",
    summary: "Create a global multi event",
    claim: "manage events",
    body: "CreateGlobalMultiEvent",
    success: { status: 201, description: "Created event.", schema: "GlobalMultiEventDetails" },
    input: true,
    errors: [400, 404],
  },
  {
    method: "put",
    path: "/global-multies/events/{eventId}",
    tag: "Monthlies",
    operationId: "updateGlobalMultiEvent",
    summary: "Update a global multi event",
    claim: "manage events",
    body: "CreateGlobalMultiEvent",
    success: { status: 200, description: "Updated event.", schema: "GlobalMultiEventDetails" },
    input: true,
    errors: [400, 404],
  },
  {
    method: "post",
    path: "/global-multies/events/{eventId}/set-canceled",
    tag: "Monthlies",
    operationId: "setGlobalMultiEventCanceled",
    summary: "Set whether a global multi event is canceled",
    claim: "manage events",
    body: "SetCanceled",
    success: { status: 204, description: "Event canceled state updated." },
    input: true,
    errors: [400, 403, 404],
  },
  {
    method: "delete",
    path: "/global-multies/events/{eventId}",
    tag: "Monthlies",
    operationId: "deleteGlobalMultiEvent",
    summary: "Delete a global multi event",
    claim: "manage events",
    success: { status: 204, description: "Event deleted." },
    input: true,
    errors: [403, 404],
  },
  {
    method: "post",
    path: "/global-multies/events/{eventId}/registration",
    tag: "Monthlies",
    operationId: "registerForGlobalMultiEvent",
    summary: "Register the signed-in user for a global multi event",
    auth: true,
    success: { status: 204, description: "Registered." },
    input: true,
    errors: [403, 404, 409],
  },
  {
    method: "post",
    path: "/global-multies/events/{eventId}/resign",
    tag: "Monthlies",
    operationId: "resignFromGlobalMultiEvent",
    summary: "Resign the signed-in user from a global multi event",
    auth: true,
    success: { status: 204, description: "Resigned, or the registration was removed." },
    input: true,
    errors: [403, 404],
  },
  {
    method: "post",
    path: "/global-multies/events/{eventId}/submit-time",
    tag: "Monthlies",
    operationId: "submitGlobalMultiTime",
    summary: "Submit a global multi map time",
    description:
      "Opens an event stream and closes it after one event. Result is GlobalMultiTimeSubmissionResult. Error is an app error object, or the string Something went wrong.",
    auth: true,
    body: "GlobalMultiTimeSubmissionDetails",
    success: {
      status: 200,
      description: "Event stream. Closes after a Result or Error event.",
      sse: {
        Result: schemaRef("GlobalMultiTimeSubmissionResult"),
        Error: appErrorOrString,
      },
    },
    input: true,
  },
  {
    method: "get",
    path: "/tournaments/events",
    tag: "Tournaments",
    operationId: "listTournamentEvents",
    summary: "List tournament events",
    success: {
      status: 200,
      description: "Event previews.",
      arrayOf: "TournamentEventPreview",
    },
  },
  {
    method: "get",
    path: "/tournaments/events/{eventId}",
    tag: "Tournaments",
    operationId: "getTournamentEvent",
    summary: "Get a tournament event",
    success: {
      status: 200,
      description: "Event details.",
      schema: "TournamentEventDetails",
    },
    input: true,
    errors: [404, 502],
  },
  {
    method: "get",
    path: "/tournaments/events/{eventId}/brackets",
    tag: "Tournaments",
    operationId: "streamTournamentBrackets",
    summary: "Stream tournament brackets",
    description:
      "Opens an event stream. It sends the current brackets once and sends updated Items events whenever matchups or winners change.",
    success: {
      status: 200,
      description: "Event stream. Updates until the connection closes.",
      sse: {
        Items: schemaRef("TournamentBrackets"),
        Error: appErrorOrString,
      },
    },
    input: true,
    errors: [404],
  },
  {
    method: "post",
    path: "/tournaments/events",
    tag: "Tournaments",
    operationId: "createTournamentEvent",
    summary: "Create a tournament event",
    claim: "manage events",
    body: "CreateTournamentEvent",
    success: { status: 201, description: "Created event.", schema: "TournamentEventDetails" },
    input: true,
    errors: [400, 404, 502],
  },
  {
    method: "put",
    path: "/tournaments/events/{eventId}",
    tag: "Tournaments",
    operationId: "updateTournamentEvent",
    summary: "Update a tournament event",
    claim: "manage events",
    body: "CreateTournamentEvent",
    success: { status: 200, description: "Updated event.", schema: "TournamentEventDetails" },
    input: true,
    errors: [400, 404, 502],
  },
  {
    method: "post",
    path: "/tournaments/events/{eventId}/set-brackets",
    tag: "Tournaments",
    operationId: "setTournamentBrackets",
    summary: "Set tournament brackets",
    claim: "manage events",
    body: "SetTournamentMatchups",
    success: { status: 204, description: "Tournament brackets updated." },
    input: true,
    errors: [400, 404],
  },
  {
    method: "post",
    path: "/tournaments/set-matchup-winner",
    tag: "Tournaments",
    operationId: "setTournamentMatchupWinner",
    summary: "Set a tournament matchup winner",
    claim: "manage events",
    body: "SetTournamentMatchupWinner",
    success: { status: 204, description: "Matchup winner updated." },
    input: true,
    errors: [400, 404],
  },
  {
    method: "post",
    path: "/tournaments/set-disqualifications",
    tag: "Tournaments",
    operationId: "setTournamentParticipantDisqualifications",
    summary: "Set tournament participant disqualifications",
    claim: "manage events",
    body: "SetDisqualifications",
    success: { status: 204, description: "Participant disqualifications updated." },
    input: true,
    errors: [400, 404],
  },
  {
    method: "post",
    path: "/tournaments/events/{eventId}/set-canceled",
    tag: "Tournaments",
    operationId: "setTournamentEventCanceled",
    summary: "Set whether a tournament event is canceled",
    claim: "manage events",
    body: "SetCanceled",
    success: { status: 204, description: "Event canceled state updated." },
    input: true,
    errors: [400, 403, 404],
  },
  {
    method: "delete",
    path: "/tournaments/events/{eventId}",
    tag: "Tournaments",
    operationId: "deleteTournamentEvent",
    summary: "Delete a tournament event",
    claim: "manage events",
    success: { status: 204, description: "Event deleted." },
    input: true,
    errors: [403, 404],
  },
  {
    method: "get",
    path: "/lan/events",
    tag: "LAN",
    operationId: "listLanEvents",
    summary: "List LAN events",
    success: { status: 200, description: "Event previews.", arrayOf: "LanEventPreview" },
  },
  {
    method: "get",
    path: "/lan/events/{eventId}",
    tag: "LAN",
    operationId: "getLanEvent",
    summary: "Get a LAN event",
    success: { status: 200, description: "Event details.", schema: "LanEventDetails" },
    input: true,
    errors: [404, 502],
  },
  {
    method: "post",
    path: "/lan/events",
    tag: "LAN",
    operationId: "createLanEvent",
    summary: "Create a LAN event",
    claim: "manage events",
    body: "CreateLanEvent",
    success: { status: 201, description: "Created event.", schema: "LanEventDetails" },
    input: true,
    errors: [400, 404, 502],
  },
  {
    method: "put",
    path: "/lan/events/{eventId}",
    tag: "LAN",
    operationId: "updateLanEvent",
    summary: "Update a LAN event",
    claim: "manage events",
    body: "CreateLanEvent",
    success: { status: 200, description: "Updated event.", schema: "LanEventDetails" },
    input: true,
    errors: [400, 404, 502],
  },
  {
    method: "post",
    path: "/lan/events/{eventId}/set-canceled",
    tag: "LAN",
    operationId: "setLanEventCanceled",
    summary: "Set whether a LAN event is canceled",
    claim: "manage events",
    body: "SetCanceled",
    success: { status: 204, description: "Event canceled state updated." },
    input: true,
    errors: [400, 404],
  },
  {
    method: "post",
    path: "/lan/set-disqualifications",
    tag: "LAN",
    operationId: "setLanParticipantDisqualifications",
    summary: "Set LAN participant disqualifications",
    claim: "manage events",
    body: "SetDisqualifications",
    success: { status: 204, description: "Participant disqualifications updated." },
    input: true,
    errors: [400, 404],
  },
  {
    method: "delete",
    path: "/lan/events/{eventId}",
    tag: "LAN",
    operationId: "deleteLanEvent",
    summary: "Delete a LAN event",
    claim: "manage events",
    success: { status: 204, description: "Event deleted." },
    input: true,
    errors: [403, 404],
  },
  {
    method: "get",
    path: "/all-out/events",
    tag: "All Out",
    operationId: "listAllOutEvents",
    summary: "List All Out events",
    success: { status: 200, description: "Event previews.", arrayOf: "AllOutEventPreview" },
  },
  {
    method: "get",
    path: "/all-out/events/{eventId}",
    tag: "All Out",
    operationId: "getAllOutEvent",
    summary: "Get an All Out event",
    success: { status: 200, description: "Event details.", schema: "AllOutEventDetails" },
    input: true,
    errors: [404],
  },
  {
    method: "get",
    path: "/all-out/events/{eventId}/participants",
    tag: "All Out",
    operationId: "listAllOutParticipants",
    summary: "List All Out event participants",
    success: { status: 200, description: "Participants.", arrayOf: "Participant" },
    input: true,
    errors: [404, 502],
  },
  {
    method: "get",
    path: "/all-out/events/{eventId}/registration",
    tag: "All Out",
    operationId: "getAllOutRegistration",
    summary: "Get the signed-in user's All Out registration",
    auth: true,
    success: { status: 200, description: "Registration state.", schema: "Registration" },
    input: true,
    errors: [404],
  },
  {
    method: "get",
    path: "/all-out/leaderboard/stage-1",
    tag: "All Out",
    operationId: "getAllOutStage1Leaderboard",
    summary: "Get an All Out stage 1 leaderboard page",
    query: "LeaderboardQuery",
    success: { status: 200, description: "Leaderboard page.", arrayOf: "LeaderboardItem" },
    input: true,
    errors: [404, 502],
  },
  {
    method: "get",
    path: "/all-out/leaderboard/stage-2",
    tag: "All Out",
    operationId: "getAllOutStage2Leaderboard",
    summary: "Get an All Out stage 2 leaderboard page",
    query: "LeaderboardQuery",
    success: { status: 200, description: "Leaderboard page.", arrayOf: "LapLeaderboardItem" },
    input: true,
    errors: [404, 502],
  },
  {
    method: "get",
    path: "/all-out/leaderboard/stage-3",
    tag: "All Out",
    operationId: "getAllOutStage3Leaderboard",
    summary: "Get an All Out stage 3 leaderboard page",
    query: "LeaderboardQuery",
    success: { status: 200, description: "Leaderboard page.", arrayOf: "LeaderboardItem" },
    input: true,
    errors: [404, 502],
  },
  {
    method: "post",
    path: "/all-out/events",
    tag: "All Out",
    operationId: "createAllOutEvent",
    summary: "Create an All Out event",
    claim: "manage events",
    body: "CreateAllOutEvent",
    success: { status: 201, description: "Created event.", schema: "AllOutEventDetails" },
    input: true,
    errors: [400, 404],
  },
  {
    method: "put",
    path: "/all-out/events/{eventId}",
    tag: "All Out",
    operationId: "updateAllOutEvent",
    summary: "Update an All Out event",
    claim: "manage events",
    body: "CreateAllOutEvent",
    success: { status: 200, description: "Updated event.", schema: "AllOutEventDetails" },
    input: true,
    errors: [400, 404],
  },
  {
    method: "post",
    path: "/all-out/events/{eventId}/set-canceled",
    tag: "All Out",
    operationId: "setAllOutEventCanceled",
    summary: "Set whether an All Out event is canceled",
    claim: "manage events",
    body: "SetCanceled",
    success: { status: 204, description: "Event canceled state updated." },
    input: true,
    errors: [400, 403, 404],
  },
  {
    method: "delete",
    path: "/all-out/events/{eventId}",
    tag: "All Out",
    operationId: "deleteAllOutEvent",
    summary: "Delete an All Out event",
    claim: "manage events",
    success: { status: 204, description: "Event deleted." },
    input: true,
    errors: [403, 404],
  },
  {
    method: "post",
    path: "/all-out/events/{eventId}/registration",
    tag: "All Out",
    operationId: "registerForAllOutEvent",
    summary: "Register the signed-in user for an All Out event",
    auth: true,
    success: { status: 204, description: "Registered." },
    input: true,
    errors: [403, 404, 409],
  },
  {
    method: "post",
    path: "/all-out/events/{eventId}/resign",
    tag: "All Out",
    operationId: "resignFromAllOutEvent",
    summary: "Resign the signed-in user from an All Out event",
    auth: true,
    success: { status: 204, description: "Resigned, or the registration was removed." },
    input: true,
    errors: [403, 404],
  },
];

export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "jf-db-api",
    version: "0.0.0",
    description: [
      "HTTP API for Jump Fortress front ends.",
      "Authentication is a bearer JWT returned by GET /auth/callback. Protected operations name the required claim. A missing or invalid token is the string Unauthorized. A missing claim is the string Forbidden.",
      "JSON bodies and query objects are validated with Zod. Unknown JSON fields are ignored. Dates in request bodies are parsed with Date.parse. Dates in JSON responses are ISO-8601 strings.",
      "Structural validation failures and some auth failures are plain strings, and Express sends those strings as text/html. Domain failures are JSON objects with errorCode set to the error class name, plus either errorMessage or errorMessages.",
      "Four operations stream server-sent events. Their HTTP status is 200 once the stream starts. Later failures arrive as Error events.",
    ].join("\n\n"),
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "System", description: "API health and documentation." },
    { name: "Auth", description: "Steam login and JWT issuance." },
    { name: "Users", description: "User search and account updates." },
    { name: "Divisions", description: "Soldier and demoman divisions." },
    { name: "Claims", description: "Permission claims assigned to roles." },
    { name: "Roles", description: "Roles and the claims they grant." },
    { name: "Events", description: "Combined event previews from all event types." },
    { name: "Tempus", description: "Tempus server information." },
    { name: "Monthlies", description: "GlobalMulti events, registration, and leaderboards." },
    { name: "LAN", description: "LAN events and participants." },
    { name: "Tournaments", description: "Tournament events, registration, and leaderboards." },
    { name: "All Out", description: "All Out events, registration, and leaderboards." },
  ],
  paths: buildPaths(),
  components: {
    schemas: componentSchemas,
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "JWT from GET /auth/callback. Send it as Authorization: Bearer <token>.",
      },
    },
  },
};

function buildPaths() {
  const operationIds = new Set<string>();
  const paths: Record<string, Record<string, object>> = {};
  for (const route of routes) {
    if (operationIds.has(route.operationId)) {
      throw new Error(`Duplicate OpenAPI operationId ${route.operationId}`);
    }

    operationIds.add(route.operationId);
    const pathItem = paths[route.path] ?? {};
    if (pathItem[route.method]) {
      throw new Error(`Duplicate OpenAPI route ${route.method.toUpperCase()} ${route.path}`);
    }

    pathItem[route.method] = operation(route);
    paths[route.path] = pathItem;
  }

  return paths;
}

function operation(route: Route) {
  const authenticated = route.auth === true || route.claim !== undefined;
  const description = [
    route.description,
    route.claim ? `Requires the "${route.claim}" claim.` : undefined,
  ]
    .filter((part) => part !== undefined)
    .join("\n\n");
  const parameters = [...pathParameters(route.path), ...queryParameters(route)];
  return {
    tags: [route.tag],
    operationId: route.operationId,
    summary: route.summary,
    ...(description ? { description } : {}),
    ...(authenticated ? { security: [{ bearerAuth: [] }] } : {}),
    ...(parameters.length > 0 ? { parameters } : {}),
    ...(route.body ? { requestBody: requestBody(route) } : {}),
    responses: responses(route, authenticated),
  };
}

function pathParameters(path: string) {
  return [...path.matchAll(/\{([^}]+)\}/g)].map((match) => ({
    name: match[1],
    in: "path",
    required: true,
    description: `Integer greater than zero. An invalid value responds with the string Invalid ${match[1]}.`,
    schema: { type: "integer", minimum: 1 },
  }));
}

function queryParameters(route: Route) {
  const fromSchema = route.query ? parametersFromSchema(route.query) : [];
  return [...fromSchema, ...(route.queryParams ?? [])];
}

function parametersFromSchema(name: string) {
  const schema = componentSchemas[name];
  if (!schema || schema.type !== "object" || !schema.properties) {
    throw new Error(`OpenAPI schema "${name}" cannot be used as query parameters`);
  }

  const properties = schema.properties as Record<string, object>;
  const required = new Set((schema.required as string[] | undefined) ?? []);
  return Object.entries(properties).map(([param, paramSchema]) => ({
    name: param,
    in: "query",
    required: required.has(param),
    schema: paramSchema,
  }));
}

function requestBody(route: Route) {
  const schema = route.bodyArray
    ? { type: "array", items: schemaRef(route.body!) }
    : schemaRef(route.body!);
  return {
    required: true,
    content: {
      "application/json": { schema },
    },
  };
}

function responses(route: Route, authenticated: boolean) {
  const result: Record<string, object> = {
    [route.success.status]: successResponse(route.success),
  };
  const statuses = new Set<number>(route.errors ?? []);
  if (route.input) {
    statuses.add(400);
  }

  if (authenticated) {
    statuses.add(401);
  }

  if (route.claim) {
    statuses.add(403);
  }

  statuses.add(500);
  for (const status of [...statuses].sort((a, b) => a - b)) {
    result[status] = errorResponse(status, route);
  }

  return result;
}

function successResponse(success: Success) {
  if ("sse" in success) {
    return {
      description: success.description,
      content: {
        "text/event-stream": {
          schema: {
            type: "string",
            description: "Server-sent events. Names and payloads are in x-sse-events.",
          },
        },
      },
      "x-sse-events": success.sse,
    };
  }

  if ("arrayOf" in success) {
    return jsonResponse(success.description, {
      type: "array",
      items: schemaRef(success.arrayOf),
    });
  }

  if ("schema" in success) {
    return jsonResponse(success.description, schemaRef(success.schema));
  }

  if (success.status === 302) {
    return {
      description: success.description,
      headers: {
        Location: {
          description: "Steam OpenID login URL.",
          schema: { type: "string", format: "uri" },
        },
      },
    };
  }

  return { description: success.description };
}

function errorResponse(status: number, route: Route) {
  const content: Record<string, object> = {};
  if (status === 400 && route.input) {
    content["text/html"] = { schema: { type: "string" } };
  }

  if (status === 401) {
    content["text/html"] = { schema: { type: "string", enum: ["Unauthorized"] } };
  }

  if (status === 403 && route.claim) {
    content["text/html"] = { schema: { type: "string", enum: ["Forbidden"] } };
  }

  if (route.errors?.includes(status as ErrorStatus)) {
    content["application/json"] = { schema: appErrorSchema };
  }

  if (status === 500) {
    content["text/html"] = { schema: { type: "string", enum: ["Something went wrong"] } };
  }

  return {
    description: errorDescription(status, route),
    content,
  };
}

function errorDescription(status: number, route: Route) {
  if (status === 400 && route.input && route.errors?.includes(400)) {
    return "The path, query, or body is malformed (text/html string), or a domain rule failed (JSON).";
  }

  if (status === 400 && route.input) {
    return "The path, query, or body is malformed. The body is a plain string sent as text/html.";
  }

  if (status === 401) {
    return "The Authorization header is missing or is not a valid bearer token.";
  }

  if (status === 403 && route.claim && route.errors?.includes(403)) {
    return `Missing the "${route.claim}" claim (text/html string Forbidden), or a domain rule rejected the operation (JSON).`;
  }

  if (status === 403 && route.claim) {
    return `Missing the "${route.claim}" claim.`;
  }

  if (status === 403) {
    return "The operation is not allowed for this user or in the current state.";
  }

  if (status === 404) {
    return "A referenced record was not found.";
  }

  if (status === 409) {
    return "The request conflicts with the current state.";
  }

  if (status === 502) {
    return "An upstream service failed while loading data for this response.";
  }

  return "An unexpected error occurred.";
}

function jsonResponse(description: string, schema: object) {
  return {
    description,
    content: {
      "application/json": { schema },
    },
  };
}

function schemaRef(name: string) {
  if (!componentSchemas[name]) {
    throw new Error(`OpenAPI schema "${name}" is not registered`);
  }

  return { $ref: `#/components/schemas/${name}` };
}

function openIdParam(name: string, description: string) {
  return {
    name,
    in: "query",
    required: true,
    description,
    schema: { type: "string" },
  };
}
