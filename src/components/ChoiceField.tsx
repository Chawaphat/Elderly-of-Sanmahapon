"use client";

import { useState } from "react";
import { Select, TextInput } from "./ui";

const CUSTOM_OPTION = "__custom__";

interface ChoiceFieldProps {
  id?: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  otherLabel?: string;
  required?: boolean;
}

/** dropdown เลือกจากตัวเลือก หรือกด "อื่น ๆ" เพื่อพิมพ์คำตอบเอง */
export default function ChoiceField({
  id,
  value,
  options,
  onChange,
  otherLabel = "อื่น ๆ (ระบุเอง)",
  required,
}: ChoiceFieldProps) {
  const isCustomValue = value !== "" && !options.includes(value);
  const [editingCustom, setEditingCustom] = useState(isCustomValue);

  if (editingCustom) {
    return (
      <div>
        <TextInput
          id={id}
          autoFocus
          required={required}
          value={value}
          placeholder="พิมพ์คำตอบ (อื่น ๆ โปรดระบุ)"
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          onClick={() => {
            setEditingCustom(false);
            onChange("");
          }}
          className="mt-1 text-[0.82rem] text-ink-faint underline hover:text-ink"
        >
          ← เลือกจากรายการแทน
        </button>
      </div>
    );
  }

  return (
    <Select
      id={id}
      required={required}
      value={value}
      onChange={(e) => {
        if (e.target.value === CUSTOM_OPTION) {
          setEditingCustom(true);
          onChange("");
        } else {
          onChange(e.target.value);
        }
      }}
    >
      <option value="" disabled>
        เลือก…
      </option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
      <option value={CUSTOM_OPTION}>{otherLabel}</option>
    </Select>
  );
}
