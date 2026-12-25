import type { Metadata } from "next";
import { LoginForm } from "../_components/LoginForm";
import { CourtyardArt } from "../_components/Art";

export const metadata: Metadata = {
  title: { absolute: "Log in · Tulsi Court Clinic" },
  description: "Log in to manage your appointments at Tulsi Court Clinic.",
};

export default function LoginPage() {
  return (
    <div className="a-wrap a-page">
      <div className="a-split">
        <div className="a-split-aside">
          <CourtyardArt />
          <h1>Welcome back</h1>
          <p className="a-lede" style={{ marginTop: 16 }}>Log in to see, change or cancel your appointments.</p>
        </div>
        <LoginForm />
      </div>
    </div>
  );
}
