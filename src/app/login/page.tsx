import { safeNextPath } from "@/lib/next-path";
import { googleConfig } from "@/server/google-auth";
import { LeafMark } from "../_components/Art";
import { quickLogin } from "./actions";

export const metadata = { title: "Log in" };
export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  unavailable: "Those accounts are not available right now. Please sign in with Google.",
  google_failed: "Google sign-in did not work. Use a Google account with a verified email and try again.",
  google_unavailable: "Google sign-in is not available right now.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next: rawNext } = await searchParams;
  const next = safeNextPath(rawNext);
  const googleOn = googleConfig() !== null;
  return (
    <div className="a-wrap a-page">
      <div className="a-split">
        <div className="a-split-aside">
          <LeafMark size={120} />
          <h1>Log in</h1>
          <p className="a-lede" style={{ marginTop: 16 }}>Sign in with Google to book and manage appointments.</p>
        </div>
        <div>
          {error && ERRORS[error] && <p role="alert" className="a-alert" style={{ marginBottom: 24, maxWidth: "28rem" }}>{ERRORS[error]}</p>}
          {googleOn ? (
            <a href={`/auth/google?next=${encodeURIComponent(next)}`} className="a-btn">Continue with Google</a>
          ) : (
            <div>
              <button type="button" disabled className="a-btn" aria-describedby="google-off">Continue with Google</button>
              <p id="google-off" className="a-hint" style={{ marginTop: 8 }}>Google sign-in is not set up yet.</p>
            </div>
          )}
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
