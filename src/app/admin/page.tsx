import ElderlyTable from "@/components/ElderlyTable";
import { listElderly } from "@/lib/data";
import { ButtonLink } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const elderly = await listElderly();

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">รายชื่อผู้สูงอายุ</h1>
          <p className="mt-1 text-ink-soft">ทั้งหมด {elderly.length} คน</p>
        </div>
        <ButtonLink href="/admin/new">+ เพิ่มผู้สูงอายุ</ButtonLink>
      </div>

      <div className="mt-7">
        <ElderlyTable elderly={elderly} />
      </div>
    </div>
  );
}
