"use client";

import { useMemo, useState } from "react";
import type { CustomField } from "@/lib/types";
import { FIELD_CATEGORIES } from "@/lib/types";
import { Button, TextInput, TextArea, Select } from "./ui";

interface Props {
  fields: CustomField[];
  onChange: (fields: CustomField[]) => void;
}

const NEW_OPTION = "__new__";

/** เลือกหมวดหมู่จากที่มีอยู่ หรือสร้างใหม่ */
function CategoryPicker({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  const [creating, setCreating] = useState(false);

  if (creating) {
    return (
      <div className="flex gap-2">
        <TextInput
          autoFocus
          value={value}
          placeholder="ชื่อหมวดหมู่ใหม่"
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => setCreating(false)}
          className="shrink-0 rounded-xl px-3 text-[0.95rem] font-medium text-brand ring-1 ring-brand/25 hover:bg-brand-soft"
        >
          เสร็จ
        </button>
      </div>
    );
  }

  const list = options.includes(value) ? options : [value, ...options];

  return (
    <Select
      value={value}
      onChange={(e) => {
        if (e.target.value === NEW_OPTION) {
          onChange("");
          setCreating(true);
        } else {
          onChange(e.target.value);
        }
      }}
    >
      {list.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
      <option value={NEW_OPTION}>+ สร้างหมวดหมู่ใหม่…</option>
    </Select>
  );
}

export default function CustomFieldsEditor({ fields, onChange }: Props) {
  const categories = useMemo(() => {
    const set = new Set<string>(FIELD_CATEGORIES);
    for (const f of fields) {
      const c = f.category?.trim();
      if (c) set.add(c);
    }
    return [...set];
  }, [fields]);

  function update(id: string, patch: Partial<CustomField>) {
    onChange(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }
  function remove(id: string) {
    onChange(fields.filter((f) => f.id !== id));
  }
  function add() {
    onChange([
      ...fields,
      {
        id: crypto.randomUUID(),
        label: "",
        category: FIELD_CATEGORIES[0],
        value: "",
        hidden: false,
      },
    ]);
  }

  return (
    <div className="space-y-4">
      {fields.length === 0 && (
        <p className="text-ink-faint">
          ยังไม่มีข้อมูลเพิ่มเติม — กด “เพิ่มข้อมูล” เพื่อสร้างหัวข้อใหม่เอง
        </p>
      )}

      {fields.map((f) => (
        <div key={f.id} className="rounded-xl bg-canvas p-4 ring-1 ring-line">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm text-ink-soft">หัวข้อ</label>
              <TextInput
                value={f.label}
                placeholder="เช่น ประวัติการผ่าตัด"
                onChange={(e) => update(f.id, { label: e.target.value })}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-ink-soft">
                หมวดหมู่
              </label>
              <CategoryPicker
                value={f.category}
                options={categories}
                onChange={(category) => update(f.id, { category })}
              />
            </div>
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-sm text-ink-soft">ข้อมูล</label>
            <TextArea
              rows={2}
              value={f.value}
              onChange={(e) => update(f.id, { value: e.target.value })}
            />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <label className="flex items-center gap-2 text-[0.95rem]">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={f.hidden}
                onChange={(e) => update(f.id, { hidden: e.target.checked })}
              />
              ซ่อนจากบุคคลภายนอก
            </label>
            <button
              type="button"
              onClick={() => remove(f.id)}
              className="text-sm text-ink-faint underline hover:text-danger"
            >
              ลบหัวข้อนี้
            </button>
          </div>
        </div>
      ))}

      <Button type="button" variant="secondary" onClick={add}>
        + เพิ่มข้อมูล
      </Button>
    </div>
  );
}
