import { createRateLimitedApi } from "#/rate-limited-api";

import { TempusIsDownError } from "./tempus-errors";

const tempusApi = createRateLimitedApi({
  baseUrl: "https://tempus2asd.xyz/api/v0",
  defaultTimeoutSeconds: 1.1,
  badGatewayError: new TempusIsDownError(),
});

export function fetchTempusApiAsync(endpoint: string): Promise<Response> {
  return tempusApi(endpoint);
}
