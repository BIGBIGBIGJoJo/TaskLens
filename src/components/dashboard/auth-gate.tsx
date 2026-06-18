"use client";

import { useState } from "react";
import { ChevronRight, CircleDot, Loader2, ShieldCheck } from "lucide-react";
import { signIn } from "next-auth/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function AuthGate() {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const demoEmail = process.env.NEXT_PUBLIC_DEMO_USER_EMAIL ?? "alex.rivera@tasklens.dev";

  async function handleDemoSignIn() {
    setIsSigningIn(true);
    await signIn("demo", { email: demoEmail, redirect: false });
    window.location.reload();
  }

  return (
    <main className="min-h-screen bg-[#f7f6f1] px-6 py-8 text-stone-950">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-[0.95fr_1.05fr]">
        <section className="space-y-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-emerald-800 text-white">
              <CircleDot className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-semibold">TaskLens</p>
              <p className="text-sm text-stone-600">Northstar Product workspace</p>
            </div>
          </div>
          <div className="max-w-xl space-y-4">
            <h1 className="text-5xl font-semibold leading-tight tracking-normal text-stone-950">
              Team task operations, measured from the GraphQL API up.
            </h1>
            <p className="text-base leading-7 text-stone-600">
              Sign in to view the seeded portfolio workspace with RBAC, project tasks,
              comments, activity, and database-backed analytics.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button onClick={handleDemoSignIn} disabled={isSigningIn}>
              {isSigningIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              Demo sign in
            </Button>
            <Button variant="secondary" onClick={() => signIn("github")}>
              GitHub OAuth
            </Button>
          </div>
        </section>
        <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Apollo Launch</p>
              <p className="text-xs text-stone-500">Operational Canvas preview</p>
            </div>
            <Badge variant="green">Live seed</Badge>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {[
              ["Completion", "33.3%", "4 of 12 tasks done"],
              ["Overdue", "1", "Needs owner review"],
              ["Open", "8", "Across 5 assignees"],
              ["Cycle", "9.5d", "Average done flow"],
            ].map(([label, value, hint]) => (
              <div key={label} className="rounded-lg border border-stone-200 p-4">
                <p className="text-xs font-medium text-stone-500">{label}</p>
                <p className="mt-2 text-3xl font-semibold text-stone-950">{value}</p>
                <p className="mt-1 text-xs text-stone-500">{hint}</p>
              </div>
            ))}
          </div>
          <div className="mt-5 divide-y divide-stone-200 rounded-lg border border-stone-200">
            {[
              "Ship RBAC-aware task mutations",
              "Finalize GitHub OAuth copy",
              "Build comments activity stream",
            ].map((task, index) => (
              <div key={task} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-stone-900">{task}</p>
                  <p className="text-xs text-stone-500">APL-{index + 101}</p>
                </div>
                <ChevronRight className="h-4 w-4 text-stone-400" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
