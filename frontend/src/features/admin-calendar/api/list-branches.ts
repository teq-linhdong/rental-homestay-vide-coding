import { browserApiClient } from "@/lib/browser-api-client";

export type BranchOption = { slug: string; name: string };

/** Danh sách cơ sở đang hoạt động, để chọn cơ sở xem lịch. Lỗi thì trả danh sách rỗng. */
export async function listBranchOptions(): Promise<BranchOption[]> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/branches");
    if (!response.ok || !data) return [];

    return data.map((branch) => ({ slug: branch.slug, name: branch.name }));
  } catch {
    return [];
  }
}
