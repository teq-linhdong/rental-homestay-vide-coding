import { type AdminResult, toFailure } from "@/lib/admin-result";
import { browserApiClient } from "@/lib/browser-api-client";
import type { components } from "@/types/api.gen";

export type AdminBranch = components["schemas"]["AdminBranch"];
export type AdminBranchCreate = components["schemas"]["AdminBranchCreate"];
export type AdminBranchUpdate = components["schemas"]["AdminBranchUpdate"];
export type AdminRoom = components["schemas"]["AdminRoom"];
export type AdminRoomCreate = components["schemas"]["AdminRoomCreate"];
export type AdminRoomUpdate = components["schemas"]["AdminRoomUpdate"];

/** Mọi cơ sở, kể cả đang ẩn. */
export async function listAdminBranches(): Promise<AdminResult<AdminBranch[]>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/branches");

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data: data.items };
  } catch {
    return { status: "error" };
  }
}

export async function createAdminBranch(
  body: AdminBranchCreate,
): Promise<AdminResult<AdminBranch>> {
  try {
    const { data, response } = await browserApiClient.POST("/api/v1/admin/branches", { body });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}

export async function updateAdminBranch(
  slug: string,
  body: AdminBranchUpdate,
): Promise<AdminResult<AdminBranch>> {
  try {
    const { data, response } = await browserApiClient.PUT("/api/v1/admin/branches/{slug}", {
      params: { path: { slug } },
      body,
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}

/** Mọi phòng, kể cả đang ẩn, kèm giá chung. */
export async function listAdminRooms(): Promise<AdminResult<AdminRoom[]>> {
  try {
    const { data, response } = await browserApiClient.GET("/api/v1/admin/rooms");

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data: data.items };
  } catch {
    return { status: "error" };
  }
}

export async function createAdminRoom(body: AdminRoomCreate): Promise<AdminResult<AdminRoom>> {
  try {
    const { data, response } = await browserApiClient.POST("/api/v1/admin/rooms", { body });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}

export async function updateAdminRoom(
  slug: string,
  body: AdminRoomUpdate,
): Promise<AdminResult<AdminRoom>> {
  try {
    const { data, response } = await browserApiClient.PUT("/api/v1/admin/rooms/{slug}", {
      params: { path: { slug } },
      body,
    });

    if (!response.ok || !data) return toFailure(response.status);

    return { status: "ok", data };
  } catch {
    return { status: "error" };
  }
}
