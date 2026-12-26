export function Avatar({ initials, size = 56 }: { initials: string; size?: number }) {
  return (
    <span className="a-avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {initials}
    </span>
  );
}
