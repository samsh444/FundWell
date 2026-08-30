import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatCurrency } from "@/lib/money";
import { AccountType } from "@/generated/prisma/enums";
import { createAccount, deleteAccount } from "./actions";

const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  CHECKING: "Checking",
  SAVINGS: "Savings",
  CREDIT_CARD: "Credit card",
  CASH: "Cash",
  INVESTMENT: "Investment",
  LOAN: "Loan",
  OTHER: "Other",
};

export default async function AccountsPage() {
  const user = await requireUser();

  const [accounts, sums] = await Promise.all([
    prisma.account.findMany({
      where: { userId: user.id, deletedAt: null },
      orderBy: { createdAt: "asc" },
    }),
    prisma.transaction.groupBy({
      by: ["accountId"],
      where: { userId: user.id, deletedAt: null },
      _sum: { amount: true },
    }),
  ]);

  const sumByAccount = new Map(
    sums.map((row) => [row.accountId, row._sum.amount]),
  );

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Accounts
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Balances are your starting balance plus every transaction recorded
        since.
      </p>

      <form
        action={createAccount}
        className="mt-8 flex flex-wrap items-end gap-3 rounded-xl border border-black/[.08] p-4 dark:border-white/[.1]"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Name</span>
          <input
            name="name"
            required
            placeholder="Chase Checking"
            className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Type</span>
          <select
            name="type"
            defaultValue={AccountType.CHECKING}
            className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
          >
            {Object.entries(ACCOUNT_TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">
            Starting balance
          </span>
          <input
            name="startingBalance"
            type="number"
            step="0.01"
            defaultValue="0"
            className="w-32 rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
          />
        </label>
        <button
          type="submit"
          className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
        >
          Add account
        </button>
      </form>

      <ul className="mt-8 divide-y divide-black/[.06] dark:divide-white/[.08]">
        {accounts.length === 0 && (
          <li className="py-6 text-sm text-zinc-500">
            No accounts yet — add one above.
          </li>
        )}
        {accounts.map((account) => {
          const balance = account.startingBalance.plus(
            sumByAccount.get(account.id) ?? 0,
          );
          return (
            <li
              key={account.id}
              className="flex items-center justify-between py-4"
            >
              <div>
                <div className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {account.name}
                </div>
                <div className="text-xs text-zinc-500">
                  {ACCOUNT_TYPE_LABELS[account.type]}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                  {formatCurrency(balance)}
                </span>
                <form action={deleteAccount}>
                  <input type="hidden" name="id" value={account.id} />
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
