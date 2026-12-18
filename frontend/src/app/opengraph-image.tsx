import { ImageResponse } from "next/og";

export const alt = "Happy Home";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Chỉ dùng chữ không dấu: phông mặc định của ImageResponse không có đủ chữ tiếng Việt.
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#1f5c4a",
        color: "#ffffff",
        fontSize: 120,
        fontWeight: 700,
      }}
    >
      Happy Home
    </div>,
    size,
  );
}
