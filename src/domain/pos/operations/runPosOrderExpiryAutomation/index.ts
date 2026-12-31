import "server-only";

import { inngest } from "@/lib/services/inngest";
import { cronByEnvironment } from "@/lib/services/inngest/cron";
import { prisma } from "@/lib/services/prisma";
import { broadcastToChannel } from "@/lib/services/supabase/broadcast";
import { bustOnPosOrderCreated } from "@/lib/services/cache";

/**
 * Scheduled function that expires pending POS orders that have passed their expiry time.
 * Housekeeping only, so hourly (daily outside production) is enough: register
 * queues filter out expired orders and payment rejects them on their own.
 */
export const runPosOrderExpiryAutomation = inngest.createFunction(
  {
    id: "pos-order-expiry",
    retries: 3,
    triggers: [
      {
        cron: cronByEnvironment({
          production: "0 * * * *", // Hourly
          other: "30 5 * * *", // Daily
        }),
      },
    ],
  },
  async ({ step }) => {
    // One step for both queries: an idle sweep then costs two executions
    const { expiredOrders, autoCompleted } = await step.run(
      "sweep",
      async () => {
        // Forgotten "to serve" orders auto-complete after 6h so the boards
        // never clog — runs every sweep regardless of expirations
        const completed = await prisma.posOrder.updateMany({
          where: {
            fulfillmentStatus: "OPEN",
            paidAt: { lt: new Date(Date.now() - 6 * 60 * 60 * 1000) },
          },
          data: {
            fulfillmentStatus: "COMPLETED",
            fulfilledAt: new Date(),
          },
        });

        const expired = await prisma.posOrder.findMany({
          where: {
            status: "PENDING",
            expiresAt: {
              lt: new Date(),
            },
          },
          select: {
            id: true,
            shortCode: true,
            registerId: true,
            customerId: true,
          },
        });

        return { expiredOrders: expired, autoCompleted: completed.count };
      }
    );

    if (expiredOrders.length === 0) {
      return { expired: 0, autoCompleted };
    }

    await step.run("expire-orders", async () => {
      await prisma.posOrder.updateMany({
        where: {
          id: { in: expiredOrders.map(o => o.id) },
        },
        data: {
          status: "CANCELLED",
          cancelledAt: new Date(),
          cancelReason: "expired",
        },
      });
    });

    await step.run("broadcast-expirations", async () => {
      for (const order of expiredOrders) {
        // Notify register
        await broadcastToChannel(
          `pos:register:${order.registerId}`,
          "pos_order_cancelled",
          {
            orderId: order.id,
            shortCode: order.shortCode,
            reason: "expired",
          }
        );

        // Notify customer if they had scanned
        if (order.customerId) {
          await broadcastToChannel(
            `pos:order:${order.id}`,
            "pos_order_cancelled",
            {
              orderId: order.id,
              shortCode: order.shortCode,
              reason: "expired",
            }
          );
        }
      }
    });

    await step.run("bust-cache", async () => {
      await bustOnPosOrderCreated();
    });

    return { expired: expiredOrders.length, autoCompleted };
  }
);
