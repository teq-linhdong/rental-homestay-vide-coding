"use client";

import { CheckCircle2, XCircle } from "lucide-react";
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
              "flex w-full items-center gap-3 rounded-xl border-2 px-5 py-4 text-base font-semibold shadow-xl",
              item.tone === "success"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-destructive bg-destructive text-white",
            )}
          >
            {item.tone === "success" ? (
              <CheckCircle2 aria-hidden="true" className="size-6 shrink-0" />
            ) : (
              <XCircle aria-hidden="true" className="size-6 shrink-0" />
            )}
            <ToastPrimitive.Title className="leading-snug">{item.title}</ToastPrimitive.Title>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed inset-x-4 top-4 z-[100] flex flex-col gap-3 outline-none sm:inset-x-auto sm:top-6 sm:right-6 sm:w-[420px]" />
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
