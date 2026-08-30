import { auth, currentUser } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";

/**
 * Resolves the signed-in Clerk user to our own User row, creating it on
 * first visit. Every other table's userId FK points at this id, not at
 * Clerk's id directly (see schema walkthrough).
 */
export async function requireUser() {
  await auth.protect();
  const clerkUser = await currentUser();
  if (!clerkUser) {
    throw new Error("auth.protect() passed but currentUser() returned null");
  }

  return prisma.user.upsert({
    where: { clerkId: clerkUser.id },
    update: {},
    create: { clerkId: clerkUser.id },
  });
}
