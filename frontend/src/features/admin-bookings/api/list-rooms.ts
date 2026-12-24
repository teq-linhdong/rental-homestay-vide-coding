import { browserApiClient } from "@/lib/browser-api-client";

export type RoomOption = { slug: string; name: string; code: string };

/** Mọi phòng của một cơ sở, đọc hết các trang. Lỗi thì trả danh sách rỗng. */
export async function listRoomOptions(branchSlug: string): Promise<RoomOption[]> {
  try {
    const rooms: RoomOption[] = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const { data, response } = await browserApiClient.GET("/api/v1/rooms", {
        params: { query: { "co-so": branchSlug, trang: page } },
      });

      if (!response.ok || !data) return [];

      rooms.push(
        ...data.items.map((room) => ({ slug: room.slug, name: room.name, code: room.code })),
      );
      hasMore = data.items.length > 0 && rooms.length < data.total;
      page += 1;
    }

    return rooms;
  } catch {
    return [];
  }
}
