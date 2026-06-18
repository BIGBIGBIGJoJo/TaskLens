"use client";

import { ApolloProvider } from "@apollo/client/react";
import { SessionProvider } from "next-auth/react";
import { useMemo, type ReactNode } from "react";
import { createApolloClient } from "@/lib/apollo-client";

export function Providers({ children }: { children: ReactNode }) {
  const client = useMemo(() => createApolloClient(), []);

  return (
    <SessionProvider>
      <ApolloProvider client={client}>{children}</ApolloProvider>
    </SessionProvider>
  );
}
