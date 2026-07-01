/**
 * MapleSync V1 feature flags.
 * When analytics-only mode is on, QBO/matching background jobs are skipped.
 */
export const MAPLESYNC_V1_ANALYTICS_ONLY =
  process.env.MAPLESYNC_V1_ANALYTICS_ONLY !== "false";
