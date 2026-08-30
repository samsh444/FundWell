"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TransactionType } from "@/generated/prisma/enums";

const TRANSACTION_TYPES = Object.values(TransactionType);

function isTransactionType(value: string): value is TransactionType {
  return TRANSACTION_TYPES.includes(value as TransactionType);
}

export async function createTransaction(formData: FormData) {
  const user = await requireUser();

  const accountId = String(formData.get("accountId") ?? "");
  const categoryId = String(formData.get("categoryId") ?? "");
  const type = String(formData.get("type") ?? "");
  const amount = String(formData.get("amount") ?? "");
  const description = String(formData.get("description") ?? "").trim();
  const date = String(formData.get("date") ?? "");
  const pending = formData.get("pending") === "on";

  if (!description) throw new Error("Description is required");
  if (!isTransactionType(type)) {
    throw new Error("Invalid transaction type");
  }
  if (amount === "" || Number.isNaN(Number(amount))) {
    throw new Error("Amount must be a number");
  }
  if (!date) throw new Error("Date is required");

  // Ownership check: accountId/categoryId are form values a client controls,
  // so confirm they actually belong to this user before writing the FK.
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId: user.id, deletedAt: null },
    select: { id: true },
  });
  if (!account) throw new Error("Account not found");

  let verifiedCategoryId: string | null = null;
  if (categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, userId: user.id, deletedAt: null },
      select: { id: true },
    });
    if (!category) throw new Error("Category not found");
    verifiedCategoryId = category.id;
  }

  await prisma.transaction.create({
    data: {
      userId: user.id,
      accountId: account.id,
      categoryId: verifiedCategoryId,
      type,
      amount,
      description,
      date: new Date(date),
      pending,
    },
  });

  revalidatePath("/transactions");
  revalidatePath("/accounts");
}

export async function deleteTransaction(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");

  await prisma.transaction.updateMany({
    where: { id, userId: user.id },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/transactions");
  revalidatePath("/accounts");
}
