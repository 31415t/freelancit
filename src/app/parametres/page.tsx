import { connection } from "next/server";

import { db } from "@/data";
import { ProfileSettings } from "@/features/settings/components/profile-settings";
import { env } from "@/lib/env";

export default async function SettingsPage() {
  await connection();
  const [profile, payments, expenses] = await Promise.all([
    db.auth.getCurrentUser(),
    db.payments.list(),
    db.expenses.list(),
  ]);
  const canChangeBaseCurrency = payments.length === 0 && expenses.length === 0;
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Paramètres</h1>
      <section className="mt-6">
        <h2 className="mb-4 text-lg font-medium">Profil</h2>
        <ProfileSettings
          profile={profile}
          canChangeBaseCurrency={canChangeBaseCurrency}
          isDemo={env.NEXT_PUBLIC_DATA_SOURCE === "mock"}
        />
      </section>
    </main>
  );
}
