import { listClients } from "@/features/clients/queries";
import { ClientList } from "@/features/clients/components/client-list";

export default async function ClientsPage() {
  const clients = await listClients(true);
  return (
    <main className="mx-auto w-full max-w-screen-xl px-4 py-6 lg:px-8">
      <h1 className="text-2xl font-semibold">Clients</h1>
      <div className="mt-6">
        <ClientList initialClients={clients} />
      </div>
    </main>
  );
}
