"use server";

import { redirect } from "next/navigation";
import {
  clearLoginAttempts,
  endSession,
  registerLoginAttempt,
  startSession,
} from "@/lib/auth/session";
import { passwordMatches, safeNextPath } from "@/lib/auth/token";
import { env } from "@/lib/env";

export type LoginState = { error: string } | null;

export async function login(_previous: LoginState, form: FormData): Promise<LoginState> {
  const password = form.get("password");
  if (typeof password !== "string" || !password) return { error: "Enter your password." };

  let allowed: boolean;
  try {
    allowed = await registerLoginAttempt();
  } catch (error) {
    console.error(error);
    return { error: "Login is not available right now. Try again in a few minutes." };
  }
  if (!allowed) return { error: "Too many attempts. Wait 15 minutes and try again." };
  if (!passwordMatches(password, env.adminPassword)) {
    return { error: "That password is not correct." };
  }

  await clearLoginAttempts();
  await startSession();
  redirect(safeNextPath(form.get("next")));
}

export async function logout(): Promise<void> {
  await endSession();
  redirect("/admin/login");
}
