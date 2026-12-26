import { requireAdmin } from "@/server/auth";

export const metadata = { title: "Doctors and hours" };

export default async function Page() {
  await requireAdmin();
  return (
    <section className="a-pagehead">
      <h1>Doctors and hours</h1>
      <p className="a-lede">This screen is coming next.</p>
    </section>
  );
}
