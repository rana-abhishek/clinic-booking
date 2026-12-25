import { requireAdmin } from "@/server/auth";

export const metadata = { title: "Clinic admin" };

export default async function AdminPage() {
  const user = await requireAdmin();
  return (
    <section>
      <h1 className="font-heading text-3xl">Clinic admin</h1>
      <p className="mt-3 text-secondary">Signed in as {user.displayName}. The admin screens arrive in a later stage.</p>
    </section>
  );
}
