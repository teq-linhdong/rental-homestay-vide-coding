"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Spinner } from "@/components/ui/spinner";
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
    <div className="flex flex-row items-center gap-3 text-sm md:flex-col md:items-stretch md:gap-1">
      {me?.status === "ok" ? (
        <p className="truncate opacity-80 max-md:hidden">{me.data.email}</p>
      ) : null}
      <button
        type="button"
        className="flex items-center gap-2 self-start rounded-md px-2 py-1 font-semibold hover:bg-white/10 disabled:opacity-50"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        {logout.isPending ? <Spinner className="size-4" /> : null}
        Đăng xuất
      </button>
      {message ? (
        <p role="alert" className="text-white">
          {message}
        </p>
      ) : null}
    </div>
  );
}
