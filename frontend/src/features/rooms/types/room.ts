// Kiểu sinh từ backend/openapi.yaml; không viết tay. Đổi hợp đồng thì sửa openapi.yaml rồi `make generate`.
import type { components } from "@/types/api.gen";

type Schemas = components["schemas"];

export type RoomImage = Schemas["RoomImage"];
export type Branch = Schemas["Branch"];
export type RoomBranch = Schemas["RoomBranch"];
export type Amenity = Schemas["Amenity"];
export type RoomSummary = Schemas["RoomSummary"];
export type RoomStay = Schemas["RoomStay"];
export type RoomListItem = Schemas["RoomListItem"];
export type RoomListPage = Schemas["RoomListPage"];
export type PriceTier = Schemas["PriceTier"];
export type HourlyRule = Schemas["HourlyRule"];
export type RoomDetail = Schemas["RoomDetail"];
export type RoomAvailability = Schemas["RoomAvailability"];
export type RoomQuote = Schemas["RoomQuote"];
export type ComboPrices = Schemas["ComboPrices"];
