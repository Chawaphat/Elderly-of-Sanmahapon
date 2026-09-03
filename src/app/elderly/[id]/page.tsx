import type { Metadata } from "next";
import Link from "next/link";
import PublicProfile from "@/components/PublicProfile";
import { getElderlyPublic } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const person = await getElderlyPublic(id);
  return {
    title: person
      ? `${person.fullName} · ข้อมูลผู้สูงอายุ`
      : "ไม่พบข้อมูลผู้สูงอายุ",
  };
}

export default async function ElderlyPublicPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const person = await getElderlyPublic(id);

  if (!person) {
    return (
      <main className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="text-2xl font-bold">ไม่พบข้อมูลผู้สูงอายุ</h1>
        <p className="mt-2 text-ink-soft">
          QR Code อาจไม่ถูกต้อง หรือข้อมูลถูกลบไปแล้ว
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-brand px-5 py-3 font-medium text-white"
        >
          กลับหน้าแรก
        </Link>
      </main>
    );
  }

  // แถบเครื่องมือ — แสดงเฉพาะผู้ดูแลที่ล็อกอินแล้วเท่านั้น
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <>
      {user && (
        <div className="border-b border-line bg-brand-soft">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-5 py-2.5 text-[0.95rem]">
            <Link href="/admin" className="font-medium text-brand-dark hover:underline">
              ← หน้ารายชื่อ
            </Link>
            <Link
              href={`/admin/${person.id}/edit`}
              className="rounded-lg bg-brand px-3 py-1.5 font-medium text-white hover:bg-brand-dark"
            >
              แก้ไขข้อมูลนี้
            </Link>
          </div>
        </div>
      )}
      <PublicProfile person={person} />
    </>
  );
}
