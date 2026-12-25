"use client";
import { useEffect, useRef, useState } from "react";

/** A trigger button with a small menu that closes on outside click or Escape. */
export function Popover({
  trigger,
  children,
  align = "left",
  up = false,
  width = "w-64",
  label,
  active = false,
  disabled = false,
  title,
}: {
  trigger: React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: "left" | "right";
  up?: boolean;
  width?: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        title={title}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
          active ? "text-paper" : "text-muted hover:text-paper"
        } ${open ? "bg-surface-2 text-paper" : "hover:bg-surface-2"}`}
      >
        {trigger}
      </button>
      {open && (
        <div className={`menu fade-up absolute z-40 p-3 ${width} ${align === "right" ? "right-0" : "left-0"} ${up ? "bottom-full mb-2" : "top-full mt-2"}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
