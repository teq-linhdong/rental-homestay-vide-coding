"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { paths } from "@/config/paths";
import { toRoomListQuery, type RoomListSearch } from "@/features/rooms/utils/room-search";

/**
 * Đổi bộ lọc của danh sách phòng bằng cách đổi URL, giữ nguyên vị trí cuộn. Đổi bộ lọc thì về
 * trang đầu, vì trang cũ có thể không còn tồn tại với kết quả mới.
 */
export function useRoomListNavigation() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function navigate(search: RoomListSearch) {
    const query = toRoomListQuery({ ...search, page: undefined });
    startTransition(() => {
      router.push(query ? `${paths.rooms}?${query}` : paths.rooms, { scroll: false });
    });
  }

  return { navigate, isPending };
}
