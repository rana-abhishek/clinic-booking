import { safeNextPath } from "@/lib/next-path";
import { googleConfig } from "@/server/google-auth";
import { LeafMark } from "../_components/Art";
import { googleLogin, quickLogin } from "./actions";

export const metadata = { title: "Log in" };

const ERRORS: Record<string, string> = {
  unavailable: "Sign-in is not available right now. Please try again, or use one of the options below.",
  cancelled: "Google sign-in was cancelled. You can try again.",
  unverified: "Your Google email address is not verified, so we could not sign you in.",
  admin: "That account cannot sign in with Google. Front desk accounts use the front desk option below.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next: rawNext } = await searchParams;
  const next = safeNextPath(rawNext);
  const message = error && Object.hasOwn(ERRORS, error) ? ERRORS[error] : undefined;
  const googleReady = googleConfig() !== null;
  return (
    <div className="a-wrap a-page">
      <div className="a-split">
        <div className="a-split-aside">
          <LeafMark size={120} />
          <h1>Log in</h1>
          <p className="a-lede" style={{ marginTop: 16 }}>Sign in with Google to book and manage appointments.</p>
        </div>
        <div>
          {message && <p role="alert" className="a-alert" style={{ marginBottom: 24, maxWidth: "28rem" }}>{message}</p>}
          <form action={googleLogin} className="a-form">
            <input type="hidden" name="next" value={next} />
            <button type="submit" disabled={!googleReady} aria-describedby={googleReady ? undefined : "google-note"} className="a-btn">Continue with Google</button>
            {!googleReady && <p id="google-note" className="a-hint">Google sign-in is not set up here. Use one of the options below.</p>}
          </form>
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
