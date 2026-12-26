import { requireAdmin } from "@/server/auth";

export const metadata = { title: "Clinic admin" };

export default async function AdminPage() {
  const user = await requireAdmin();
  return (
    <section>
      <div className="a-pagehead">
        <h1>Clinic admin</h1>
        <p className="a-lede">Signed in as {user.displayName}. The admin screens arrive in a later stage.</p>
      </div>
    </section>
  );
}
