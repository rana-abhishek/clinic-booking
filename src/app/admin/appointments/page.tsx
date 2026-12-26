import { requireAdmin } from "@/server/auth";

export const metadata = { title: "Appointments" };

export default async function Page() {
  await requireAdmin();
  return (
    <section className="a-pagehead">
      <h1>Appointments</h1>
      <p className="a-lede">This screen is coming next.</p>
    </section>
  );
}
