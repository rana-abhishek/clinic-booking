"use client";
import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm({ demoCode, next }: { demoCode: string; next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="mt-6 space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="identifier" className="block font-medium">Mobile number or email</label>
        <input id="identifier" name="identifier" autoComplete="off" inputMode="email" className="field" required
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? "login-error" : undefined} />
      </div>
      <div>
        <label htmlFor="code" className="block font-medium">Code</label>
        <p id="code-hint" className="text-secondary">Demo only. Use code <strong>{demoCode}</strong>.</p>
        <input id="code" name="code" autoComplete="off" inputMode="numeric" className="field" required aria-describedby="code-hint" />
      </div>
      {state.error && <p id="login-error" role="alert" className="text-danger">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn-primary">{pending ? "Logging in…" : "Log in"}</button>
    </form>
  );
}
