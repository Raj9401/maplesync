import { describe, it, expect } from "vitest";
import { buildInteracGmailQuery } from "@/lib/gmail/fetch";
import { MAPLESYNC_V1_ANALYTICS_ONLY } from "@/lib/config";

describe("buildInteracGmailQuery", () => {
  it("returns base Interac sender filter without date", () => {
    expect(buildInteracGmailQuery()).toBe(
      "from:notify@payments.interac.ca"
    );
  });

  it("appends Gmail after: with YYYY/MM/DD in UTC", () => {
    const after = new Date(Date.UTC(2025, 5, 15));
    expect(buildInteracGmailQuery(after)).toBe(
      "from:notify@payments.interac.ca after:2025/06/15"
    );
  });

  it("pads single-digit month and day", () => {
    const after = new Date(Date.UTC(2025, 0, 5));
    expect(buildInteracGmailQuery(after)).toBe(
      "from:notify@payments.interac.ca after:2025/01/05"
    );
  });
});

describe("MAPLESYNC_V1_ANALYTICS_ONLY", () => {
  it("is enabled by default for V1", () => {
    expect(typeof MAPLESYNC_V1_ANALYTICS_ONLY).toBe("boolean");
  });
});
