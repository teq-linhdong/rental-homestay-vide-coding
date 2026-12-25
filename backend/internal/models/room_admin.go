package models

// AdminBranch là cơ sở trong màn quản trị, gồm cả cơ sở đang ẩn.
type AdminBranch struct {
	Slug     string
	Name     string
	District string
	Address  string
	MapURL   *string
	IsActive bool
}

// AdminBranchInput là dữ liệu ghi cơ sở. Slug chỉ dùng khi thêm mới.
type AdminBranchInput struct {
	Slug     string
	Name     string
	District string
	Address  string
	MapURL   *string
	IsActive bool
}

// AdminRoom là phòng trong màn quản trị, gồm cả phòng đang ẩn và giá chung.
// HourFirstPrice và HourNextPrice cùng nil nghĩa là phòng không cho thuê theo giờ.
type AdminRoom struct {
	Slug             string
	BranchSlug       string
	Code             string
	Name             string
	Description      string
	MaxGuests        int
	IncludedGuests   int
	ExtraGuestFeeVND int64
	IsActive         bool
	NightPriceVND    int64
	HourFirstVND     *int64
	HourNextVND      *int64
	ImageCount       int
}

// AdminRoomInput là dữ liệu ghi phòng. BranchSlug chỉ dùng khi thêm mới; Slug là khóa khi thêm mới.
type AdminRoomInput struct {
	Slug             string
	BranchSlug       string
	Code             string
	Name             string
	Description      string
	MaxGuests        int
	IncludedGuests   int
	ExtraGuestFeeVND int64
	IsActive         bool
	NightPriceVND    int64
	HourFirstVND     *int64
	HourNextVND      *int64
}

// RoomImage là một ảnh của phòng trong màn quản trị. Key là đường dẫn trong kho lưu trữ, không phải URL công khai.
type RoomImage struct {
	ID        int64
	Key       string
	URL       string
	Alt       string
	SortOrder int
}
