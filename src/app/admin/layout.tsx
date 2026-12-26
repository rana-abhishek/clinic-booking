import { notFound } from "next/navigation";
import { ForbiddenError, requireAdmin } from "@/server/auth";
import { AdminNav } from "./AdminNav";
import { ResetDemo } from "./ResetDemo";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  try {
    await requireAdmin(); // guard; every admin page and server action must also call it
  } catch (e) {
    if (e instanceof ForbiddenError) notFound();
    throw e;
  }
  return (
    <div className="a-wrap a-page a-adm">
      <AdminNav />
      {children}
      <ResetDemo />
    </div>
  );
}
