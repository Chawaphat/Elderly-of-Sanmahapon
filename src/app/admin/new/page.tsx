import Link from "next/link";
import ElderlyForm from "@/components/ElderlyForm";
import { EMPTY_ELDERLY_INPUT } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function NewElderlyPage() {
  return (
    <div>
      <Link href="/admin" className="text-ink-soft hover:text-ink">
        ← กลับรายชื่อ
      </Link>
      <h1 className="mt-3 text-3xl font-bold">เพิ่มผู้สูงอายุ</h1>
      <p className="mt-1 text-ink-soft">
        ระบบจะสร้างรหัสประจำตัวให้อัตโนมัติเมื่อบันทึก
      </p>

      <div className="mt-6">
        <ElderlyForm mode="create" initial={EMPTY_ELDERLY_INPUT} />
      </div>
    </div>
  );
}
