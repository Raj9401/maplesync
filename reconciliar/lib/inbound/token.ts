import { randomBytes } from "crypto";

/** URL-safe token used in Postmark inbound addresses (e.g. abc123@inbound.domain). */
export function generateInboundToken(): string {
  return randomBytes(16).toString("hex");
}
