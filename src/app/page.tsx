import { ButtonLink } from "@/components/ui";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-brand">
        ตำบลสันมหาพน · อำเภอแม่แตง · เชียงใหม่
      </p>
      <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">
        ระบบข้อมูล
        <br />
        ผู้สูงอายุ
      </h1>
      <p className="mt-5 text-lg text-ink-soft">
        จัดเก็บข้อมูลสุขภาพและการติดต่อของผู้สูงอายุรายบุคคล
        แต่ละคนมี QR Code ประจำตัว สแกนแล้วเปิดดูข้อมูลได้ทันที
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/login">เข้าสู่ระบบผู้ดูแล</ButtonLink>
        <ButtonLink href="/elderly/001" variant="secondary">
          ดูตัวอย่างหน้าข้อมูล
        </ButtonLink>
      </div>
    </main>
  );
}
