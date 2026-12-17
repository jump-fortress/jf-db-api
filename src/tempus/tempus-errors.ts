import { BadGatewayError } from "#/errors";

export class TempusIsDownError extends BadGatewayError {
  constructor() {
    super();
    this.name = "TempusIsDownError";
    this.message = "Tempus API is down";
  }
}
