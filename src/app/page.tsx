import { ButtonLink } from "@/components/ui";

const features = [
  { icon: "🔖", title: "QR ประจำตัว", desc: "สแกนแล้วเปิดข้อมูลได้ทันที" },
  { icon: "🩺", title: "ข้อมูลสุขภาพ", desc: "โรคประจำตัว ยา ผู้ติดต่อฉุกเฉิน" },
  { icon: "⚠️", title: "แจ้งแพ้ยาเด่นชัด", desc: "เห็นทันทีเมื่อเปิดหน้า" },
];

export default function HomePage() {
  return (
    <main className="relative min-h-dvh overflow-hidden">
      {/* องค์ประกอบตกแต่งพื้นหลัง */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand/10 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-brand/5 blur-3xl"
      />

      <div className="relative mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6 py-16">
        <p className="inline-flex items-center gap-2 text-sm font-medium tracking-wide text-brand">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
          ตำบลสันมหาพน · อำเภอแม่แตง · เชียงใหม่
        </p>

        <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
          ระบบข้อมูล
          <br />
          ผู้สูงอายุ
        </h1>

        <p className="mt-5 text-lg text-ink-soft">
          จัดเก็บข้อมูลสุขภาพและการติดต่อของผู้สูงอายุรายบุคคล
          แต่ละคนมี QR Code ประจำตัว สแกนแล้วเปิดดูข้อมูลได้ทันที
        </p>

        <div className="mt-8">
          <ButtonLink href="/login">เข้าสู่ระบบผู้ดูแล</ButtonLink>
        </div>

        <ul className="mt-12 space-y-3 border-t border-line pt-8">
          {features.map((f) => (
            <li key={f.title} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-lg">
                {f.icon}
              </span>
              <span>
                <span className="block font-semibold">{f.title}</span>
                <span className="block text-ink-soft">{f.desc}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
