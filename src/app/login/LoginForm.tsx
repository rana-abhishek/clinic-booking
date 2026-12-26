"use client";
import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm({ demoCode, next }: { demoCode: string; next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="a-form" noValidate>
      <input type="hidden" name="next" value={next} />
      <div className="a-field">
        <label htmlFor="identifier">Mobile number or email</label>
        <input id="identifier" name="identifier" autoComplete="off" inputMode="email" className="a-input" required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined} />
      </div>
      <div className="a-field">
        <label htmlFor="code">Code</label>
        <input id="code" name="code" autoComplete="off" inputMode="numeric" className="a-input" required aria-describedby="code-hint" />
        <p id="code-hint" className="a-hint">Enter the code <strong>{demoCode}</strong> to continue.</p>
      </div>
      {state.error && <p id="login-error" role="alert" className="a-alert">{state.error}</p>}
      <button type="submit" disabled={pending} className="a-btn">{pending ? "Logging in…" : "Log in"}</button>
    </form>
  );
}
