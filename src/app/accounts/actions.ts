"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AccountType } from "@/generated/prisma/enums";

const ACCOUNT_TYPES = Object.values(AccountType);

function isAccountType(value: string): value is AccountType {
  return ACCOUNT_TYPES.includes(value as AccountType);
}

export async function createAccount(formData: FormData) {
  const user = await requireUser();

  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "");
  const startingBalance = String(formData.get("startingBalance") ?? "0");

  if (!name) throw new Error("Account name is required");
  if (!isAccountType(type)) {
    throw new Error("Invalid account type");
  }
  if (Number.isNaN(Number(startingBalance))) {
    throw new Error("Starting balance must be a number");
  }

  await prisma.account.create({
    data: {
      userId: user.id,
      name,
      type,
      startingBalance,
    },
  });

  revalidatePath("/accounts");
  revalidatePath("/transactions");
}

export async function deleteAccount(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");

  await prisma.account.updateMany({
    where: { id, userId: user.id },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/accounts");
  revalidatePath("/transactions");
}
