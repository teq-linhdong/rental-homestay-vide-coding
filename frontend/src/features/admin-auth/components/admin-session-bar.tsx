"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";
import { getCurrentAdmin, logoutAdmin } from "@/features/admin-auth/api/admin-session";

const LOGOUT_ERROR = "Không đăng xuất được. Thử lại sau.";

/** Email admin đang đăng nhập và nút đăng xuất, nằm ở chân khung quản trị. */
export function AdminSessionBar() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);

  const meQuery = useQuery({
    queryKey: ["admin-me"],
    queryFn: getCurrentAdmin,
  });

  const isUnauthorized = meQuery.data?.status === "unauthorized";

  // Chuyển sang trang đăng nhập là đồng bộ với router, nên dùng effect ở đây.
  useEffect(() => {
    if (isUnauthorized) router.replace(paths.adminLogin);
  }, [isUnauthorized, router]);

  const logout = useMutation({
    mutationFn: logoutAdmin,
    onSuccess: (result) => {
      if (result.status === "ok" || result.status === "unauthorized") {
        // Xóa dữ liệu đã tải để admin sau không thấy đơn của admin trước.
        queryClient.clear();
        router.replace(paths.adminLogin);
        return;
      }
      setMessage(LOGOUT_ERROR);
    },
    onError: () => setMessage(LOGOUT_ERROR),
  });

  const me = meQuery.data;

  return (
    <div className="flex flex-col gap-2 text-sm">
      {me?.status === "ok" ? (
        <p className="truncate text-muted-foreground">{me.data.email}</p>
      ) : null}
      <Button
        type="button"
        variant="ghost"
        className="justify-start"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        Đăng xuất
      </Button>
      {message ? (
        <p role="alert" className="text-destructive">
          {message}
        </p>
      ) : null}
    </div>
  );
}
