import Link from "next/link";
import { signOutAction } from "@/lib/actions";

export default function AdminHeader({ email }: { email?: string }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-canvas/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
        <Link href="/admin" className="flex items-baseline gap-2.5">
          <span className="text-lg font-bold">ผู้สูงอายุ ต.สันมหาพน</span>
          <span className="hidden text-sm text-ink-faint sm:inline">
            หน้าผู้ดูแล
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {email && (
            <span className="hidden text-sm text-ink-soft sm:inline">{email}</span>
          )}
          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-lg px-3 py-1.5 text-[0.95rem] text-ink-soft ring-1 ring-line-strong transition-colors hover:bg-surface hover:text-ink"
            >
              ออกจากระบบ
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
