import type { Metadata } from "next";
import { DEFAULT_SITE_NAME } from "@/lib/site-defaults";
import { LoginForm } from "./login-form";

export const instant = false;
export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next } = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center bg-ink px-4">
      <div className="w-full max-w-sm rounded-xl bg-card p-6">
        <h1 className="text-2xl font-extrabold tracking-tight">{DEFAULT_SITE_NAME}</h1>
        <p className="mt-1 text-muted-foreground">Log in to manage your site.</p>
        <LoginForm next={typeof next === "string" ? next : ""} />
      </div>
    </main>
  );
}
