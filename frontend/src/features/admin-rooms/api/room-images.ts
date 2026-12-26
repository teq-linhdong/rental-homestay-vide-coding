import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";
import type { components } from "@/types/api.gen";

export type AdminRoomImage = components["schemas"]["AdminRoomImage"];

/** Ảnh của phòng theo thứ tự hiển thị, ảnh đầu là ảnh bìa. */
export async function listAdminRoomImages(slug: string): Promise<AdminResult<AdminRoomImage[]>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/rooms/{slug}/images", {
      params: { path: { slug } },
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data: data.items };
  } catch {
    return { status: "error" };
  }
}

export async function uploadAdminRoomImage(
  slug: string,
  file: File,
  alt: string,
): Promise<AdminResult<AdminRoomImage>> {
  try {
    const { data, response } = await browserApiClient.POST("/api/v1/admin/rooms/{slug}/images", {
      params: { path: { slug } },
      // Kiểu sinh từ hợp đồng coi file nhị phân là string; body thật là FormData bên dưới.
      body: { file: file.name, alt },
      // Trình duyệt tự đặt Content-Type multipart kèm boundary.
      bodySerializer: () => {
        const form = new FormData();
        form.append("file", file);
        if (alt) form.append("alt", alt);

        return form;
      },
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}

/** `imageIds` phải gồm đúng mọi ảnh của phòng theo thứ tự mới. */
export async function reorderAdminRoomImages(
  slug: string,
  imageIds: number[],
): Promise<AdminResult<AdminRoomImage[]>> {
  try {
    const { data, response } = await browserApiClient.PUT(
      "/api/v1/admin/rooms/{slug}/images/order",
      { params: { path: { slug } }, body: { imageIds } },
    );

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data: data.items };
  } catch {
    return { status: "error" };
  }
}

export async function deleteAdminRoomImage(slug: string, id: number): Promise<AdminResult<null>> {
  try {
    const { response } = await browserApiClient.DELETE("/api/v1/admin/rooms/{slug}/images/{id}", {
      params: { path: { slug, id } },
    });

    if (!response.ok) return toFailure(response.status);

    return { status: "ok", data: null };
  } catch {
    return { status: "error" };
  }
}
