import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/services/auth";
import { prisma } from "@/lib/services/prisma";
import Link from "next/link";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { formatTokensFromCents } from "@/lib/util/currency";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pos");
  return {
    title: t("register.metaTitle"),
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function PosPage() {
  const t = await getTranslations("pos");
  const user = await getCurrentUser();

  if (!user) {
    redirect("/signin?callbackUrl=/pos");
  }

  const assignments = await prisma.posRegisterSeller.findMany({
    where: { userId: user.id },
    include: {
      register: {
        include: {
          items: {
            where: { item: { status: "ACTIVE" } },
          },
          _count: {
            select: {
              orders: {
                where: { status: "PENDING", expiresAt: { gt: new Date() } },
              },
            },
          },
          orders: {
            where: { status: "PAID" },
            select: {
              paymentMethod: true,
              items: {
                select: {
                  total: true,
                  item: {
                    select: {
                      direction: true,
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  // Recorded cash pickups per register — "to collect" and tips show what's
  // currently outstanding, not the all-time totals.
  const cashPickups = await prisma.posPayout.groupBy({
    by: ["registerId"],
    _sum: { amount: true },
    where: {
      type: "CASH",
      registerId: { in: assignments.map(a => a.registerId) },
    },
  });
  const cashPickupMap = new Map(
    cashPickups.map(p => [p.registerId, p._sum.amount ?? 0])
  );

  const registers = assignments
    .map(a => {
      const paidOrders = a.register.orders;
      let salesRevenue = 0;
      let cashIn = 0;

      for (const order of paidOrders) {
        for (const item of order.items) {
          if (item.item.direction === "DEBIT") {
            salesRevenue += item.total;
          }
          // Drawer: everything paid in physical cash (sales + top-ups)
          if (order.paymentMethod === "CASH") {
            cashIn += item.total;
          }
        }
      }

      return {
        ...a.register,
        stats: {
          salesRevenue,
          topUpsProcessed: cashIn - (cashPickupMap.get(a.registerId) ?? 0),
          tips: a.register.tipPool,
          sales: paidOrders.length,
        },
      };
    })
    .filter(r => r.status === "ACTIVE");

  // If only one register, redirect directly to it
  if (registers.length === 1) {
    redirect(`/pos/${registers[0].id}`);
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <h1 className="text-xl font-semibold text-gray-900">
            {t("register.selectRegister")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("register.chooseToStart")}
          </p>
        </div>

        {registers.length === 0 ? (
          <div className="p-12 text-center">
            <svg
              className="mx-auto h-12 w-12 text-gray-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9.75 9.75l4.5 4.5m0-4.5l-4.5 4.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <h3 className="mt-4 text-sm font-medium text-gray-900">
              {t("register.noRegistersAssigned")}
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              {t("register.contactAdmin")}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-200">
            {registers.map(register => (
              <li key={register.id}>
                <Link
                  href={`/pos/${register.id}`}
                  className="block hover:bg-gray-50 transition-colors"
                >
                  <div className="px-6 py-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-lg font-medium text-gray-900">
                          {register.name}
                        </h2>
                        {register.description && (
                          <p className="mt-1 text-sm text-gray-500">
                            {register.description}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-4 text-sm text-gray-500">
                          <span>
                            {t("register.itemCount", {
                              count: register.items.length,
                            })}
                          </span>
                          {register.canTopUp && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                              {t("register.topUpEnabled")}
                            </span>
                          )}
                        </div>
                        {register.stats.sales > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                            <span className="text-gray-500">
                              {t("register.saleCount", {
                                count: register.stats.sales,
                              })}
                            </span>
                            {register.stats.salesRevenue > 0 && (
                              <span className="text-gray-900 font-medium">
                                {t("register.revenue", {
                                  amount: formatTokensFromCents(
                                    register.stats.salesRevenue
                                  ),
                                })}
                              </span>
                            )}
                            {register.stats.tips > 0 && (
                              <span className="text-amber-600 font-medium">
                                {t("register.tips", {
                                  amount: formatTokensFromCents(
                                    register.stats.tips
                                  ),
                                })}
                              </span>
                            )}
                            {register.stats.topUpsProcessed > 0 && (
                              <span className="text-red-600 font-medium">
                                {t("register.toCollect", {
                                  amount: formatTokensFromCents(
                                    register.stats.topUpsProcessed
                                  ),
                                })}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-4">
                        {register._count.orders > 0 && (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            {t("register.pending", {
                              count: register._count.orders,
                            })}
                          </span>
                        )}
                        <svg
                          className="h-5 w-5 text-gray-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
