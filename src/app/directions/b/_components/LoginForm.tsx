"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOGIN_CODE } from "../../_shared/data";
import { BASE } from "./lib";

export function LoginForm() {
  const router = useRouter();
  const [who, setWho] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="stack">
      <form
        className="stack"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!sent) {
            if (!who.trim()) { setError("Enter your mobile number or email."); return; }
            setError("");
            setSent(true);
            return;
          }
          if (code.trim() !== LOGIN_CODE) { setError("That code is not right. Check it and try again."); return; }
          router.push(`${BASE}/appointments`);
        }}
      >
        <div>
          <label htmlFor="l-who">Mobile number or email</label>
          <input id="l-who" className="field" name="who" autoComplete="username" inputMode="email" value={who} onChange={(e) => setWho(e.target.value)} readOnly={sent} />
        </div>
        {sent ? (
          <div>
            <label htmlFor="l-code">One-time code</label>
            <input id="l-code" className="field mono" name="code" autoComplete="one-time-code" inputMode="numeric" autoFocus value={code} onChange={(e) => setCode(e.target.value)} aria-describedby="l-hint" />
            <p id="l-hint" className="hint">Enter the code {LOGIN_CODE}</p>
          </div>
        ) : null}
        {error ? <p role="alert" className="error">{error}</p> : null}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="submit" className="btn">{sent ? "Log in" : "Send code"}</button>
          {sent ? <button type="button" className="btn secondary" onClick={() => { setSent(false); setCode(""); setError(""); }}>Change number</button> : null}
        </div>
      </form>
      <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "24px 0 0" }} />
      <div>
        <p className="label" style={{ marginTop: 16 }}>Quick access</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link href={`${BASE}/appointments`} className="btn secondary">Continue as patient</Link>
          <Link href={`${BASE}/admin`} className="btn secondary">Continue as front desk</Link>
        </div>
      </div>
    </div>
  );
}
