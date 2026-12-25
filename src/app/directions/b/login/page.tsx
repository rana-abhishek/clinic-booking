import type { Metadata } from "next";
import { LoginForm } from "../_components/LoginForm";

export const metadata: Metadata = { title: { absolute: "Log in · Tulsi Court Clinic" } };

export default function LoginPage() {
  return (
    <div className="wrap page">
      <div style={{ maxWidth: 440 }}>
        <h1>Log in</h1>
        <p className="muted" style={{ margin: "4px 0 24px" }}>See and manage your appointments. We will send a one-time code to confirm it is you.</p>
        <div className="panel"><div className="panel-body"><LoginForm /></div></div>
      </div>
    </div>
  );
}
