/** Original line illustration: a courtyard arch with a tulsi sprig. Decorative. */
export function CourtyardArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 300" fill="none" stroke="#1F5C4B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M20 280V120a100 100 0 0 1 200 0v160" />
      <path d="M44 280V124a76 76 0 0 1 152 0v156" />
      <path d="M68 280V128a52 52 0 0 1 104 0v152" strokeOpacity="0.55" />
      <path d="M8 280h224" />
      <path d="M32 296h176" strokeOpacity="0.4" />
      <path d="M120 280V176" />
      <path d="M120 248c-18-2-28-12-30-26 16 0 28 8 30 26Z" />
      <path d="M120 226c18-2 28-12 30-26-16 0-28 8-30 26Z" />
      <path d="M120 204c-14-2-22-10-24-22 13 0 22 7 24 22Z" />
      <path d="M120 188c11-2 18-8 20-18-10 0-18 6-20 18Z" />
      <path d="M120 176c-6-6-6-13 0-20 6 7 6 14 0 20Z" stroke="#A8472E" />
      <path d="M92 280v-14M148 280v-14" strokeOpacity="0.55" />
    </svg>
  );
}

export function LeafMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="#1F5C4B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 29V15a11 11 0 0 1 22 0v14" />
      <path d="M16 29V16" />
      <path d="M16 24c-5 0-7-3-7-6 4 0 7 2 7 6ZM16 20c4 0 6-2 6-5-4 0-6 2-6 5Z" />
    </svg>
  );
}

export function Check() {
  return (
    <svg className="a-check" viewBox="0 0 56 56" fill="none" stroke="#1F5C4B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M8 52V26a20 20 0 0 1 40 0v26" />
      <path d="M19 30l7 7 12-14" />
    </svg>
  );
}
