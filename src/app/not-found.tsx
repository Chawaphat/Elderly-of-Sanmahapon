import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 text-center">
      <h1 className="text-2xl font-bold">ไม่พบหน้าที่ต้องการ</h1>
      <p className="mt-2 text-ink-soft">ลิงก์อาจไม่ถูกต้อง หรือหน้านี้ถูกย้ายไปแล้ว</p>
      <Link
        href="/"
        className="mx-auto mt-6 inline-block rounded-xl bg-brand px-5 py-3 font-medium text-white hover:bg-brand-dark"
      >
        กลับหน้าแรก
      </Link>
    </main>
  );
}
