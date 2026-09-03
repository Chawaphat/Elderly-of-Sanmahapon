import Link from "next/link";
import type { ComponentProps } from "react";

/* ---------- ปุ่ม ---------- */

type Variant = "primary" | "secondary" | "ghost" | "danger";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[1.05rem] font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary:
    "bg-surface text-ink ring-1 ring-line-strong hover:bg-canvas hover:ring-ink-faint",
  ghost: "text-ink-soft hover:bg-canvas hover:text-ink",
  danger:
    "bg-surface text-danger ring-1 ring-danger/30 hover:bg-danger-soft",
};

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button className={`${base} ${variants[variant]} ${className}`} {...props} />
  );
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return (
    <Link className={`${base} ${variants[variant]} ${className}`} {...props} />
  );
}

/* ---------- ฟิลด์ ---------- */

const control =
  "w-full rounded-xl bg-surface px-4 py-3 text-[1.05rem] text-ink ring-1 ring-line-strong outline-none transition-shadow placeholder:text-ink-faint focus:ring-2 focus:ring-brand";

export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block font-medium">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-sm text-ink-faint">{hint}</p>}
    </div>
  );
}

export function TextInput(props: ComponentProps<"input">) {
  return <input {...props} className={`${control} ${props.className ?? ""}`} />;
}

export function TextArea(props: ComponentProps<"textarea">) {
  return (
    <textarea {...props} className={`${control} ${props.className ?? ""}`} />
  );
}

export function Select(props: ComponentProps<"select">) {
  return (
    <select {...props} className={`${control} ${props.className ?? ""}`}>
      {props.children}
    </select>
  );
}
