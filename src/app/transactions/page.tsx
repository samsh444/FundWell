import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/money";
import { TransactionType } from "@/generated/prisma/enums";
import { createTransaction, deleteTransaction } from "./actions";

const TYPE_LABELS: Record<TransactionType, string> = {
  INCOME: "Income",
  EXPENSE: "Expense",
  TRANSFER: "Transfer",
};

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default async function TransactionsPage() {
  const user = await requireUser();

  const [accounts, categories, transactions] = await Promise.all([
    prisma.account.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true },
    }),
    prisma.category.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.transaction.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { date: "desc" },
      take: 100,
      include: {
        account: { select: { name: true } },
        category: { select: { name: true, color: true } },
      },
    }),
  ]);

  const canCreate = accounts.length > 0;

  return (
    <div className="mx-auto w-full max-w-4xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Transactions
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Most recent 100 transactions across all accounts.
      </p>

      {!canCreate ? (
        <p className="mt-8 rounded-xl border border-black/[.08] p-4 text-sm text-zinc-600 dark:border-white/[.1] dark:text-zinc-400">
          You need an account before you can log a transaction.{" "}
          <Link href="/accounts" className="underline">
            Add an account
          </Link>
          .
        </p>
      ) : (
        <form
          action={createTransaction}
          className="mt-8 flex flex-wrap items-end gap-3 rounded-xl border border-black/[.08] p-4 dark:border-white/[.1]"
        >
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Account</span>
            <select
              name="accountId"
              required
              className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
            >
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Category
            </span>
            <select
              name="categoryId"
              defaultValue=""
              className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
            >
              <option value="">Uncategorized</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Type</span>
            <select
              name="type"
              defaultValue={TransactionType.EXPENSE}
              className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
            >
              <option value={TransactionType.EXPENSE}>Expense</option>
              <option value={TransactionType.INCOME}>Income</option>
              <option value={TransactionType.TRANSFER}>Transfer</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Amount
            </span>
            <input
              name="amount"
              type="number"
              step="0.01"
              required
              placeholder="-42.50"
              className="w-28 rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Description
            </span>
            <input
              name="description"
              required
              placeholder="Whole Foods"
              className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">Date</span>
            <input
              name="date"
              type="date"
              required
              defaultValue={todayIsoDate()}
              className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
            />
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm text-zinc-600 dark:text-zinc-400">
            <input type="checkbox" name="pending" />
            Pending
          </label>
          <button
            type="submit"
            className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
          >
            Add transaction
          </button>
          <p className="w-full text-xs text-zinc-500">
            Amount is signed: negative for money out, positive for money in.
          </p>
        </form>
      )}

      <ul className="mt-8 divide-y divide-black/[.06] dark:divide-white/[.08]">
        {transactions.length === 0 && (
          <li className="py-6 text-sm text-zinc-500">
            No transactions yet.
          </li>
        )}
        {transactions.map((tx) => {
          const isNegative = tx.amount.isNegative();
          return (
            <li key={tx.id} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: tx.category?.color ?? "#a1a1aa",
                  }}
                />
                <div>
                  <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {tx.description}
                    {tx.pending && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                        Pending
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-zinc-500">
                    {tx.date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    · {tx.account.name} ·{" "}
                    {tx.category?.name ?? "Uncategorized"} ·{" "}
                    {TYPE_LABELS[tx.type]}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span
                  className={`text-sm font-medium tabular-nums ${
                    isNegative
                      ? "text-zinc-900 dark:text-zinc-100"
                      : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {formatCurrency(tx.amount)}
                </span>
                <form action={deleteTransaction}>
                  <input type="hidden" name="id" value={tx.id} />
                  <button
                    type="submit"
                    className="text-xs font-medium text-zinc-500 hover:text-red-600"
                  >
                    Delete
                  </button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
