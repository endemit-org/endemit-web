import { isProduction } from "@/lib/util/env";

/**
 * Picks a cron schedule per environment. Every scheduled run and each of its
 * steps counts towards the Inngest execution quota, which all environments
 * share, so anything that isn't production should tick rarely.
 */
export const cronByEnvironment = (schedules: {
  production: string;
  other: string;
}) => (isProduction() ? schedules.production : schedules.other);
