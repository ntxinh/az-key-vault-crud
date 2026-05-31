"use client";
import * as Toast from "@radix-ui/react-toast";
import { create } from "zustand";

type ToastItem = { id: number; title: string; kind: "info" | "error" };
type ToastState = {
  items: ToastItem[];
  nextId: number;
  push: (title: string, kind?: "info" | "error") => void;
  dismiss: (id: number) => void;
};

export const useToasts = create<ToastState>((set) => ({
  items: [],
  nextId: 1,
  push: (title, kind = "info") =>
    set((s) => ({ items: [...s.items, { id: s.nextId, title, kind }], nextId: s.nextId + 1 })),
  dismiss: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}));

export function Toasts() {
  const { items, dismiss } = useToasts();
  return (
    <>
      {items.map((t) => (
        <Toast.Root
          key={t.id}
          duration={4000}
          onOpenChange={(open) => !open && dismiss(t.id)}
          className="rounded-lg border border-hairline-dark bg-surface-elevated-dark p-4 text-sm text-body"
        >
          <Toast.Title className={t.kind === "error" ? "text-trading-down" : "text-info"}>
            {t.kind === "error" ? "Error" : "Done"}
          </Toast.Title>
          <Toast.Description className="mt-1 text-body">{t.title}</Toast.Description>
        </Toast.Root>
      ))}
    </>
  );
}
