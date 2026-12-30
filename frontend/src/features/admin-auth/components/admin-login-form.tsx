"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { paths } from "@/config/paths";
import { login, type LoginResult } from "@/features/admin-auth/api/login";
import { loginSchema, type LoginValues } from "@/features/admin-auth/utils/login-schema";

const MESSAGES: Record<Exclude<LoginResult["status"], "ok">, string> = {
  invalid: "Email hoặc mật khẩu không đúng.",
  locked: "Tài khoản đang tạm khóa do đăng nhập sai nhiều lần. Thử lại sau 15 phút.",
  unavailable: "Không kết nối được máy chủ. Thử lại sau.",
};

export function AdminLoginForm() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const submitValid = form.handleSubmit(async (values) => {
    setErrorMessage(null);

    const result = await login(values);

    if (result.status === "ok") {
      form.reset({ email: "", password: "" });
      // Cache có thể còn kết quả 401 từ lúc chưa có phiên (vừa đăng xuất, hết hạn phiên);
      // giữ lại thì khung quản trị đá ngược về trang này.
      queryClient.clear();
      router.replace(paths.adminBookings);

      return;
    }

    setErrorMessage(MESSAGES[result.status]);
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    void submitValid(event);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex w-full flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="admin-email">Email</Label>
        <Input
          id="admin-email"
          type="email"
          autoComplete="username"
          aria-invalid={form.formState.errors.email ? true : undefined}
          {...form.register("email")}
        />
        {form.formState.errors.email ? (
          <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="admin-password">Mật khẩu</Label>
        <Input
          id="admin-password"
          type="password"
          autoComplete="current-password"
          aria-invalid={form.formState.errors.password ? true : undefined}
          {...form.register("password")}
        />
        {form.formState.errors.password ? (
          <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
        ) : null}
      </div>

      {errorMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? <Spinner /> : null}
        {form.formState.isSubmitting ? "Đang đăng nhập…" : "Đăng nhập"}
      </Button>
    </form>
  );
}
