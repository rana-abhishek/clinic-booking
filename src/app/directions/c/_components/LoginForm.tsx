"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOGIN_CODE } from "../../_shared/data";

const B = "/directions/c";

export function LoginForm() {
  const router = useRouter();
  const [stage, setStage] = useState<"id" | "code">("id");
  const [id, setId] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (id.trim().length < 5) { setError("Enter your mobile number or email address."); return; }
    setError(""); setStage("code");
  };
  const verify = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim() !== LOGIN_CODE) { setError("That code is not right. Check it and try again."); return; }
    router.push(`${B}/appointments`);
  };

  return (
    <div style={{ maxWidth: "30rem" }}>
      <h2 className="c-display" style={{ fontSize: "2.2rem" }}>{stage === "id" ? "Log in" : "Enter your code"}</h2>
      {stage === "id" ? (
        <form onSubmit={send} noValidate>
          <label className="c-field">
            <span>Mobile number or email</span>
            <input className="c-input" name="identifier" autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} aria-describedby={error ? "c-err" : undefined} />
          </label>
          {error && <p id="c-err" role="alert" className="c-error">{error}</p>}
          <button type="submit" className="c-btn" style={{ marginTop: "1.4rem", width: "100%" }}>Send code</button>
        </form>
      ) : (
        <form onSubmit={verify} noValidate>
          <p className="c-muted" style={{ marginTop: "0.6rem" }}>We have sent a code to {id}.</p>
          <label className="c-field">
            <span>One-time code</span>
            <input className="c-input" name="code" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} aria-describedby={error ? "c-err" : "c-hint"} />
          </label>
          <p id="c-hint" className="c-hint c-muted">Enter the code {LOGIN_CODE}</p>
          {error && <p id="c-err" role="alert" className="c-error">{error}</p>}
          <button type="submit" className="c-btn" style={{ marginTop: "1.4rem", width: "100%" }}>Log in</button>
          <button type="button" className="c-btn c-btn-line" style={{ marginTop: "0.8rem", width: "100%" }} onClick={() => { setStage("id"); setCode(""); setError(""); }}>Use a different number</button>
        </form>
      )}
      <hr style={{ border: 0, borderTop: "3px solid #12261F", margin: "2.2rem 0 0" }} />
      <div className="c-stack">
        <Link href={`${B}/appointments`} className="c-btn c-btn-ink">Continue as patient</Link>
        <Link href={`${B}/admin`} className="c-btn c-btn-line">Continue as front desk</Link>
      </div>
    </div>
  );
}
