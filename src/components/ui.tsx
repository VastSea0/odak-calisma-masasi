import { BookOpen, Code2, BookText, Pencil, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import type { Profile } from "@/types";
export const icons = {
  book: BookOpen,
  code: Code2,
  read: BookText,
  pen: Pencil,
};
export function ProfileIcon({ p, size = 18 }: { p: Profile; size?: number }) {
  const Icon = icons[p.icon];
  return <Icon size={size} style={{ color: p.color }} />;
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="dialogTop">
        <h2>{title}</h2>
        <button aria-label="Kapat" onClick={close}>
          <X size={18} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
