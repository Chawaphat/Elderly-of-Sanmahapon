import Link from "next/link";
import { notFound } from "next/navigation";
import ElderlyForm from "@/components/ElderlyForm";
import { getElderly } from "@/lib/data";
import { toInput } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function EditElderlyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const person = await getElderly(id);
  if (!person) notFound();

  return (
    <div>
      <Link href="/admin" className="text-ink-soft hover:text-ink">
        ← กลับรายชื่อ
      </Link>
      <h1 className="mt-3 text-3xl font-bold">แก้ไขข้อมูล</h1>
      <p className="mt-1 text-ink-soft">
        {person.fullName} · รหัส {person.code}
      </p>

      <div className="mt-6">
        <ElderlyForm mode="edit" id={person.id} initial={toInput(person)} />
      </div>
    </div>
  );
}
