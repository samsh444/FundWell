import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CategoryType } from "@/generated/prisma/enums";
import { createCategory, deleteCategory } from "./actions";

export default async function CategoriesPage() {
  const user = await requireUser();

  const categories = await prisma.category.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: { name: "asc" },
  });

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        Categories
      </h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Categories organize your transactions and hold the budgets you set
        per month.
      </p>

      <form
        action={createCategory}
        className="mt-8 flex flex-wrap items-end gap-3 rounded-xl border border-black/[.08] p-4 dark:border-white/[.1]"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Name</span>
          <input
            name="name"
            required
            placeholder="Groceries"
            className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">Type</span>
          <select
            name="type"
            defaultValue={CategoryType.EXPENSE}
            className="rounded-md border border-black/[.12] bg-transparent px-3 py-2 text-sm dark:border-white/[.15]"
          >
            <option value={CategoryType.EXPENSE}>Expense</option>
            <option value={CategoryType.INCOME}>Income</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">
            Color (optional)
          </span>
          <input
            type="color"
            name="color"
            defaultValue="#6366f1"
            className="h-[38px] w-14 rounded-md border border-black/[.12] bg-transparent p-1 dark:border-white/[.15]"
          />
        </label>
        <button
          type="submit"
          className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-colors hover:bg-[#383838] dark:hover:bg-[#ccc]"
        >
          Add category
        </button>
      </form>

      <ul className="mt-8 divide-y divide-black/[.06] dark:divide-white/[.08]">
        {categories.length === 0 && (
          <li className="py-6 text-sm text-zinc-500">
            No categories yet — add one above.
          </li>
        )}
        {categories.map((category) => (
          <li
            key={category.id}
            className="flex items-center justify-between py-3"
          >
            <div className="flex items-center gap-3">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: category.color ?? "#a1a1aa" }}
              />
              <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                {category.name}
              </span>
              <span className="text-xs text-zinc-500">
                {category.type === CategoryType.INCOME ? "Income" : "Expense"}
              </span>
            </div>
            <form action={deleteCategory}>
              <input type="hidden" name="id" value={category.id} />
              <button
                type="submit"
                className="text-xs font-medium text-zinc-500 hover:text-red-600"
              >
                Delete
              </button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
