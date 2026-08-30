import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/money";

export default async function DashboardPage() {
  const [user, clerkUser] = await Promise.all([requireUser(), currentUser()]);

  const [accounts, sums, recentTransactions] = await Promise.all([
    prisma.account.findMany({
      where: { userId: user.id, deletedAt: null },
      select: { id: true, startingBalance: true },
    }),
    prisma.transaction.groupBy({
      by: ["accountId"],
      where: { userId: user.id, deletedAt: null },
      _sum: { amount: true },
    }),
    prisma.transaction.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { date: "desc" },
      take: 5,
      include: { account: { select: { name: true } } },
    }),
  ]);

  const sumByAccount = new Map(
    sums.map((row) => [row.accountId, row._sum.amount]),
  );
  const accountBalances = accounts.map((account) =>
    account.startingBalance.plus(sumByAccount.get(account.id) ?? 0),
  );
  const netWorth =
    accountBalances.length > 0
      ? accountBalances.reduce((total, balance) => total.plus(balance))
      : 0;

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Welcome{clerkUser?.firstName ? `, ${clerkUser.firstName}` : ""}
      </h1>

      <div className="mt-6 rounded-xl border border-black/[.08] p-6 dark:border-white/[.1]">
        <div className="text-sm text-zinc-500">Net worth</div>
        <div className="mt-1 text-3xl font-semibold tabular-nums text-zinc-950 dark:text-zinc-50">
          {formatCurrency(netWorth)}
        </div>
        <div className="mt-1 text-xs text-zinc-500">
          Across {accounts.length} account{accounts.length === 1 ? "" : "s"}
        </div>
      </div>

      <div className="mt-6 flex gap-3">
        <Link
          href="/accounts"
          className="rounded-full border border-black/[.12] px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-black/[.04] dark:border-white/[.15] dark:text-zinc-300 dark:hover:bg-white/[.06]"
        >
          Accounts
        </Link>
        <Link
          href="/transactions"
          className="rounded-full border border-black/[.12] px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-black/[.04] dark:border-white/[.15] dark:text-zinc-300 dark:hover:bg-white/[.06]"
        >
          Transactions
        </Link>
        <Link
          href="/categories"
          className="rounded-full border border-black/[.12] px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-black/[.04] dark:border-white/[.15] dark:text-zinc-300 dark:hover:bg-white/[.06]"
        >
          Categories
        </Link>
      </div>

      <h2 className="mt-10 text-sm font-medium text-zinc-500">
        Recent transactions
      </h2>
      <ul className="mt-3 divide-y divide-black/[.06] dark:divide-white/[.08]">
        {recentTransactions.length === 0 && (
          <li className="py-4 text-sm text-zinc-500">
            No transactions yet.{" "}
            <Link href="/transactions" className="underline">
              Add your first one
            </Link>
            .
          </li>
        )}
        {recentTransactions.map((tx) => (
          <li key={tx.id} className="flex items-center justify-between py-3">
            <div className="text-sm text-zinc-900 dark:text-zinc-100">
              {tx.description}
              <span className="ml-2 text-xs text-zinc-500">
                {tx.account.name}
              </span>
            </div>
            <span className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
              {formatCurrency(tx.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
