"use client";

import { Loader2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { AuthGate } from "@/components/dashboard/auth-gate";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export function TaskLensApp() {
  const { status } = useSession();

  if (status === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-50 text-stone-700">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading session
      </main>
    );
  }

  if (status === "unauthenticated") {
    return <AuthGate />;
  }

  return <DashboardShell />;
}
