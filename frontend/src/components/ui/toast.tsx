"use client";

import { Toast as ToastPrimitive } from "radix-ui";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn } from "@/utils/cn";

type ToastTone = "success" | "error";

type ToastInput = { tone: ToastTone; title: string };

type ToastItem = ToastInput & { id: number };

type ToastContextValue = { notify: (input: ToastInput) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

/** Khung hiện thông báo ngắn ở góc dưới phải. Đặt một lần trong khung trang có cần thông báo. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const notify = useCallback((input: ToastInput) => {
    nextId.current += 1;
    const id = nextId.current;
    setItems((current) => [...current, { ...input, id }]);
  }, []);

  const remove = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      <ToastPrimitive.Provider swipeDirection="right" duration={5000}>
        {children}
        {items.map((item) => (
          <ToastPrimitive.Root
            key={item.id}
            open
            onOpenChange={(open) => {
              if (!open) remove(item.id);
            }}
            className={cn(
              "flex items-start gap-3 rounded-xl border bg-card px-4 py-3 text-sm text-foreground shadow-md",
              item.tone === "success" ? "border-primary" : "border-destructive",
            )}
          >
            <ToastPrimitive.Title className="font-medium">{item.title}</ToastPrimitive.Title>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed right-4 bottom-4 z-[100] flex w-[min(360px,calc(100vw-2rem))] flex-col gap-2 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

/** Trả hàm notify để hiện thông báo thành công hoặc lỗi. Dùng trong khung có ToastProvider. */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast cần nằm trong ToastProvider");

  return context;
}
