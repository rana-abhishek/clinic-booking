import { safeNextPath } from "@/lib/next-path";
import { DEMO_CODE } from "@/server/login";
import { LeafMark } from "../_components/Art";
import { LoginForm } from "./LoginForm";
import { quickLogin } from "./actions";

export const metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next: rawNext } = await searchParams;
  const next = safeNextPath(rawNext);
  return (
    <div className="a-wrap a-page">
      <div className="a-split">
        <div className="a-split-aside">
          <LeafMark size={120} />
          <h1>Log in</h1>
          <p className="a-lede" style={{ marginTop: 16 }}>Use your mobile number or email to book and manage appointments.</p>
        </div>
        <div>
          <LoginForm demoCode={DEMO_CODE} next={next} />
          {error === "unavailable" && <p role="alert" className="a-alert" style={{ marginTop: 24, maxWidth: "28rem" }}>Those accounts are not available right now. Please log in with your mobile number or email.</p>}
          <form action={quickLogin} className="a-quick">
            <input type="hidden" name="next" value={next} />
            <p>Or continue straight away.</p>
            <div className="a-row">
              <button name="as" value="patient" className="a-btn a-btn-ghost">Continue as patient</button>
              <button name="as" value="admin" className="a-btn a-btn-ghost">Continue as front desk</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
