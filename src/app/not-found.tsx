import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="a-wrap">
      <div className="a-center">
        <p className="a-eyebrow">404</p>
        <h1>We cannot find that page.</h1>
        <p className="a-lede">The link may be old, or the appointment may not be yours.</p>
        <Link href="/" className="a-btn">Back to home</Link>
      </div>
    </div>
  );
}
