/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";

interface AvatarProps {
  name: string;
  src?: string;
  size?: number;
  shape?: "circle" | "square";
  className?: string;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 1);
  return parts[0].slice(0, 1) + parts[1].slice(0, 1);
}

export default function Avatar({
  name,
  src,
  size = 56,
  shape = "circle",
  className = "",
}: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showImg = src && !failed;
  const radius = shape === "square" ? "rounded-2xl" : "rounded-full";

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${radius} bg-brand-soft font-semibold text-brand-dark ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {showImg ? (
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span aria-hidden>{initials(name)}</span>
      )}
    </span>
  );
}
