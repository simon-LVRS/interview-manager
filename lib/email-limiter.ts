import { prisma } from "./prisma";

/**
 * Returns the number of emails sent today (UTC day).
 */
export async function emailsSentToday(): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  return prisma.emailLog.count({
    where: { sentAt: { gte: startOfDay } },
  });
}

/**
 * Returns the configured daily email limit from settings.
 */
export async function getDailyLimit(): Promise<number> {
  const settings = await prisma.settings.findUnique({ where: { id: "singleton" } });
  return settings?.emailsPerDay ?? 10;
}

/**
 * Returns true if sending another email is allowed today.
 */
export async function canSendEmail(): Promise<{ allowed: boolean; sent: number; limit: number }> {
  const [sent, limit] = await Promise.all([emailsSentToday(), getDailyLimit()]);
  return { allowed: sent < limit, sent, limit };
}
