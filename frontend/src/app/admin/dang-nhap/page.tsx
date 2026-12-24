import type { Metadata } from "next";

import { AdminLoginForm } from "@/features/admin-auth/components/admin-login-form";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Đăng nhập quản trị</h1>
      <AdminLoginForm />
    </main>
  );
}
