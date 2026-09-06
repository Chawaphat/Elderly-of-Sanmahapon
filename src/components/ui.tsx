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
  danger: "bg-surface text-danger ring-1 ring-danger/30 hover:bg-danger-soft",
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

export function Field({
  label,
  htmlFor,
  hint,
  action,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  /** แสดงมุมขวาของบรรทัดหัวข้อ (เช่น ปุ่มติ๊กซ่อน) */
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-start justify-between gap-3">
        <label htmlFor={htmlFor} className="block font-medium">
          {label}
        </label>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {children}
      {hint && <p className="mt-1 text-sm text-ink-faint">{hint}</p>}
    </div>
  );
}

export function TextInput(props: ComponentProps<"input">) {
  return (
    <input {...props} className={`field-control ${props.className ?? ""}`} />
  );
}

export function TextArea(props: ComponentProps<"textarea">) {
  return (
    <textarea {...props} className={`field-control ${props.className ?? ""}`} />
  );
}

export function Select(props: ComponentProps<"select">) {
  return (
    <select {...props} className={`field-control ${props.className ?? ""}`}>
      {props.children}
    </select>
  );
}
