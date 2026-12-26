// @vitest-environment node
// Môi trường node dùng File và FormData của chính fetch, nên đọc được body multipart thật.
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { mockServer } from "@/testing/mock-server";

const IMAGES = "http://localhost:3000/api/v1/admin/rooms/:slug/images";

describe("uploadAdminRoomImage", () => {
  it("gửi file và mô tả dạng multipart", async () => {
    vi.stubGlobal("location", { origin: "http://localhost:3000" });
    const { uploadAdminRoomImage } = await import("./room-images");
    let form: FormData | null = null;
    mockServer.use(
      http.post(IMAGES, async ({ request }) => {
        form = await request.formData();
        return HttpResponse.json({ id: 1, url: "", alt: "Cửa sổ", sortOrder: 0 }, { status: 201 });
      }),
    );

    const result = await uploadAdminRoomImage(
      "phong-ban-cong",
      new File(["noi-dung"], "phong.jpg", { type: "image/jpeg" }),
      "Cửa sổ",
    );

    expect(result.status).toBe("ok");
    const sent = form as FormData | null;
    expect(sent?.get("alt")).toBe("Cửa sổ");
    expect(await (sent?.get("file") as File).text()).toBe("noi-dung");
    vi.unstubAllGlobals();
  });
});
