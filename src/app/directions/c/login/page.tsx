import type { Metadata } from "next";
import { LoginArt } from "../_components/Art";
import { LoginForm } from "../_components/LoginForm";

export const metadata: Metadata = { title: { absolute: "Log in · Tulsi Court Clinic" }, description: "Log in to Tulsi Court Clinic to manage your appointments." };

export default function LoginPage() {
  return (
    <div className="c-login">
      <div className="c-dark" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "2rem" }}>
        <h1 className="c-h1" style={{ fontSize: "clamp(3rem, 8vw, 5.5rem)" }}>Welcome back.</h1>
        <LoginArt />
      </div>
      <div>
        <LoginForm />
      </div>
    </div>
  );
}
