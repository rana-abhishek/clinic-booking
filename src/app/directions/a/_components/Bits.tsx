import type { ReactNode } from "react";

export function Avatar({ initials, size = 56 }: { initials: string; size?: number }) {
  return (
    <span className="a-avatar" style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">
      {initials}
    </span>
  );
}

export function Status({ value }: { value: string }) {
  return <span className={`a-status a-status-${value}`}>{value}</span>;
}

export function PageHead({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="a-pagehead">
      {eyebrow ? <p className="a-eyebrow">{eyebrow}</p> : null}
      <h1>{title}</h1>
      {children ? <p className="a-lede">{children}</p> : null}
    </div>
  );
}
