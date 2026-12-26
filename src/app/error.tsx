"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="a-wrap">
      <div className="a-center">
        <p className="a-eyebrow">Something went wrong</p>
        <h1>We could not load this page.</h1>
        <p className="a-lede">Please try again. If it keeps happening, come back in a few minutes.</p>
        <div role="alert" className="a-alert" style={{ marginBottom: 24 }}>The page did not load.</div>
        <button type="button" className="a-btn" onClick={reset}>Try again</button>
      </div>
    </div>
  );
}
