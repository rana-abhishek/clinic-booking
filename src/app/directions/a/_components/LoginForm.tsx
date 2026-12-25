"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOGIN_CODE } from "../../_shared/data";

export function LoginForm() {
  const router = useRouter();
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function send(e: React.FormEvent) {
    e.preventDefault();
    if (!contact.trim()) { setError("Enter your mobile number or email."); return; }
    setError("");
    setSent(true);
  }
  function verify(e: React.FormEvent) {
    e.preventDefault();
    if (code.trim() !== LOGIN_CODE) { setError("That code is not right. Check it and try again."); return; }
    setError("");
    router.push("/directions/a/appointments");
  }

  return (
    <div>
      <form className="a-form" onSubmit={sent ? verify : send} noValidate>
        <div className="a-field">
          <label htmlFor="contact">Mobile number or email</label>
          <input id="contact" className="a-input" name="contact" autoComplete="username" value={contact} readOnly={sent} onChange={(e) => setContact(e.target.value)} aria-describedby="contact-hint" />
          <p id="contact-hint" className="a-hint">We will send a one-time code to this number or address.</p>
        </div>
        {sent ? (
          <div className="a-field">
            <label htmlFor="otp">One-time code</label>
            <input id="otp" className="a-input" name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} aria-describedby="otp-hint" />
            <p id="otp-hint" className="a-hint">Enter the code {LOGIN_CODE}</p>
          </div>
        ) : null}
        {error ? <p role="alert" className="a-alert" style={{ marginBottom: 24 }}>{error}</p> : null}
        <button type="submit" className="a-btn">{sent ? "Log in" : "Send code"}</button>
        {sent ? (
          <button type="button" className="a-btn a-btn-ghost" style={{ marginLeft: 12 }} onClick={() => { setSent(false); setCode(""); setError(""); }}>Change number</button>
        ) : null}
      </form>
      <div className="a-quick">
        <p>Or continue straight away:</p>
        <div className="a-row">
          <Link href="/directions/a/appointments" className="a-btn a-btn-ghost">Continue as patient</Link>
          <Link href="/directions/a/admin" className="a-btn a-btn-ghost">Continue as front desk</Link>
        </div>
      </div>
    </div>
  );
}
