import { adminTitle, requireAdmin } from "@/server/auth";

export const generateMetadata = () => adminTitle("Reminder log");

export default async function Page() {
  await requireAdmin();
  return (
    <section className="a-pagehead">
      <h1>Reminder log</h1>
      <p className="a-lede">This screen is coming next.</p>
    </section>
  );
}
