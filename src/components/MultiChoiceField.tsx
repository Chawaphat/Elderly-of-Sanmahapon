"use client";

import { useState } from "react";
import { Button, TextInput } from "./ui";

interface MultiChoiceFieldProps {
  value: string[];
  options: readonly string[];
  onChange: (value: string[]) => void;
}

/** checkbox หลายตัวเลือก + เพิ่มตัวเลือกเองได้ไม่จำกัด (แสดงเป็น chip) */
export default function MultiChoiceField({
  value,
  options,
  onChange,
}: MultiChoiceFieldProps) {
  const [draft, setDraft] = useState("");
  const extra = value.filter((v) => !options.includes(v));

  function toggle(opt: string, checked: boolean) {
    onChange(checked ? [...value, opt] : value.filter((v) => v !== opt));
  }

  function addCustom() {
    const v = draft.trim();
    if (!v || value.includes(v)) return;
    onChange([...value, v]);
    setDraft("");
  }

  function removeExtra(v: string) {
    onChange(value.filter((x) => x !== v));
  }

  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((opt) => (
          <label
            key={opt}
            className="flex items-start gap-2.5 rounded-lg px-2 py-1.5 text-[0.98rem]"
          >
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 shrink-0"
              checked={value.includes(opt)}
              onChange={(e) => toggle(opt, e.target.checked)}
            />
            <span>{opt}</span>
          </label>
        ))}
      </div>

      {extra.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {extra.map((v) => (
            <span
              key={v}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-sm text-brand-dark"
            >
              {v}
              <button
                type="button"
                onClick={() => removeExtra(v)}
                aria-label={`ลบ ${v}`}
                className="text-brand-dark/60 hover:text-danger"
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <TextInput
          value={draft}
          placeholder="พิมพ์ตัวเลือกเพิ่มเติม แล้วกด “เพิ่ม”"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
        />
        <Button type="button" variant="secondary" onClick={addCustom}>
          เพิ่ม
        </Button>
      </div>
    </div>
  );
}
