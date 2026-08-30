"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CategoryType } from "@/generated/prisma/enums";

export async function createCategory(formData: FormData) {
  const user = await requireUser();

  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "");
  const color = String(formData.get("color") ?? "").trim();

  if (!name) throw new Error("Category name is required");
  if (type !== CategoryType.INCOME && type !== CategoryType.EXPENSE) {
    throw new Error("Invalid category type");
  }

  await prisma.category.create({
    data: {
      userId: user.id,
      name,
      type,
      color: color || null,
    },
  });

  revalidatePath("/categories");
  revalidatePath("/transactions");
}

export async function deleteCategory(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id") ?? "");

  await prisma.category.updateMany({
    where: { id, userId: user.id },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/categories");
  revalidatePath("/transactions");
}
