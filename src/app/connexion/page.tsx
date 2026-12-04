import { AuthForms } from "@/app/auth-forms";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = typeof params.next === "string" ? params.next : "/";

  return (
    <>
      {params.error === "callback" ? (
        <p
          role="alert"
          className="mx-auto mt-6 max-w-xl px-4 text-sm text-danger"
        >
          Le lien de confirmation est invalide ou expiré. Réessayez de vous
          connecter.
        </p>
      ) : null}
      <AuthForms nextPath={nextPath} />
    </>
  );
}
