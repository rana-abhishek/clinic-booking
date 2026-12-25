"use client";

// Headless radio: native input (keyboard arrows, Tab, Space) with a styled box.
// `box` styles the visible element; use peer-checked: / peer-disabled: / peer-focus-visible: in it.
export function Radio({
  name,
  value,
  checked,
  disabled,
  onChange,
  box,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (v: string) => void;
  box: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(value)}
        className="peer sr-only"
      />
      <span className={`block cursor-pointer peer-disabled:cursor-not-allowed peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus)] ${box}`}>
        {children}
      </span>
    </label>
  );
}
