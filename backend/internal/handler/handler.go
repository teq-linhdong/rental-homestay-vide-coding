// Package handler đổi request thành lời gọi service, và đổi kết quả thành response theo hợp đồng API.
package handler

// Handlers gộp handler của mọi module để khớp với api.StrictServerInterface. Module mới được nhúng thêm vào đây.
type Handlers struct {
	*HealthHandler
	*RoomHandler
	*BookingHandler
	*AdminHandler
	*RoomImageHandler
}
