const DEFAULT_INBOUND_DOMAIN = "inbound.postmarkapp.com";

/**
 * Returns the full Postmark inbound address for a client token.
 * Dev default uses Postmark's shared inbound domain; production sets POSTMARK_INBOUND_DOMAIN.
 */
export function getInboundEmailAddress(inboundToken: string): string {
  const domain =
    process.env.POSTMARK_INBOUND_DOMAIN?.trim() || DEFAULT_INBOUND_DOMAIN;
  return `${inboundToken}@${domain}`;
}

export function getInboundDomain(): string {
  return process.env.POSTMARK_INBOUND_DOMAIN?.trim() || DEFAULT_INBOUND_DOMAIN;
}
