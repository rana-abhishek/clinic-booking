import { safeNextPath } from "@/lib/next-path";
import { DEMO_CODE } from "@/server/login";
import { LoginForm } from "./LoginForm";
import { quickLogin } from "./actions";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next: rawNext } = await searchParams;
  const next = safeNextPath(rawNext);
  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="font-heading text-3xl">Log in</h1>
      <p className="mt-4 border-l-4 border-accent bg-tint p-3">
        <strong>Demo: please don&apos;t enter real details.</strong> No code is ever sent. This is a shared-code demo
        login, not a real one.
      </p>
      <LoginForm demoCode={DEMO_CODE} next={next} />
      {error === "nosample" && <p role="alert" className="mt-4 text-danger">Sample accounts are not set up yet.</p>}
      <form action={quickLogin} className="mt-10 border-t border-line pt-6">
        <input type="hidden" name="next" value={next} />
        <h2 className="font-heading text-xl">Or look around straight away</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <button name="as" value="patient" className="btn-secondary">Try as patient</button>
          <button name="as" value="admin" className="btn-secondary">Try as clinic admin</button>
        </div>
      </form>
    </div>
  );
}
