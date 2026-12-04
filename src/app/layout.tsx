import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import { Geist } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { db } from "@/data";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "POF",
  description: "Gestion d'activité freelance",
  robots: {
    index: false,
    follow: false,
  },
};

async function AppShellWithNotifications({
  children,
}: {
  children: ReactNode;
}) {
  await connection();
  let showSignOut = false;
  if (env.NEXT_PUBLIC_DATA_SOURCE === "supabase") {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    if (error) throw new Error(error.message);
    if (typeof data?.claims?.sub !== "string") return children;
    showSignOut = true;
  }

  const pendingOccurrences = await db.recurring.listOccurrences("pending");
  return (
    <AppShell
      pendingRecurringCount={pendingOccurrences.length}
      showSignOut={showSignOut}
    >
      {children}
    </AppShell>
  );
}

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="fr" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full">
        <Suspense fallback={<div className="min-h-dvh">{children}</div>}>
          <AppShellWithNotifications>{children}</AppShellWithNotifications>
        </Suspense>
      </body>
    </html>
  );
}
