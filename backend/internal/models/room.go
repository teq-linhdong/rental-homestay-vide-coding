package models

import (
	"time"

	"github.com/google/uuid"
)

// Coordinates là toạ độ để ghim cơ sở lên bản đồ.
type Coordinates struct {
	Lat float64
	Lng float64
}

// Branch là cơ sở: một địa chỉ có nhiều phòng.
type Branch struct {
	Slug     string
	Name     string
	District string
	Address  string
	MapURL   *string
	Location *Coordinates
	// Combos là mã các gói mà phòng đang hiện của cơ sở có bán: mã combo theo giờ hoặc "overnight".
	Combos []string
}

// Amenity là một tiện nghi. Highlight đánh dấu tiện nghi nổi bật hiện trên thẻ phòng.
type Amenity struct {
	Slug      string
	Label     string
	Highlight bool
}

// RoomBranch là phần thông tin cơ sở đi kèm mỗi phòng.
type RoomBranch struct {
	Slug     string
	Name     string
	District string
}

// Image là một ảnh của phòng.
type Image struct {
	URL string
	Alt string
}

// PriceTier là một dòng giá hiển thị trên trang chi tiết.
type PriceTier struct {
	Label string
	Price int64
}

// Loại phòng, khớp ràng buộc rooms_room_type_check.
const (
	RoomStandard       = "standard"
	RoomDeluxe         = "deluxe"
	RoomPremium        = "premium"
	RoomFamilySkyVilla = "family-sky-villa"
)

// RoomSummary là thông tin phòng đủ để hiển thị trên thẻ và danh sách.
type RoomSummary struct {
	Slug             string
	Code             string
	RoomType         string
	Branch           RoomBranch
	Name             string
	MaxGuests        int
	AreaM2           *int
	Amenities        []Amenity
	NightlyPriceFrom int64
	// HourlyPriceFrom là giá gói theo giờ ngắn nhất, HourlyFromHours là số giờ của gói đó; 0 khi không có.
	HourlyPriceFrom int64
	HourlyFromHours int
	CoverImage      *Image
	// Booked là phòng đã kín trong khoảng khách chọn. Chỉ có trong danh sách phòng khi khách chọn ngày.
	Booked bool
}

// RoomFilter là bộ lọc danh sách phòng. Giá đã đổi sang khoảng số ở tầng service;
// PriceMax là giới hạn trên không gồm, nil nghĩa là không giới hạn.
type RoomFilter struct {
	BranchSlug   string
	MinGuests    int
	AmenitySlugs []string
	// RoomTypes giữ phòng thuộc một trong các loại này; rỗng là mọi loại.
	RoomTypes []string
	PriceMin  *int64
	PriceMax  *int64
	Sort      string
	// FreeFrom và FreeTo là khoảng [FreeFrom, FreeTo) mà phòng phải còn trống; nil nghĩa là không lọc theo lịch.
	FreeFrom *time.Time
	FreeTo   *time.Time
	// NeedsHourly và NeedsOvernight chỉ giữ phòng có bán combo theo giờ hoặc combo đêm.
	NeedsHourly    bool
	NeedsOvernight bool
}

// RoomPage là một trang danh sách phòng.
type RoomPage struct {
	Items    []RoomListItem
	Page     int
	PageSize int
	// Total là mọi phòng khớp bộ lọc, kể cả phòng kín trong khoảng khách chọn.
	Total int
	// AvailableTotal là số phòng còn trống trong khoảng khách chọn, mọi trang; nil khi chưa chọn ngày.
	AvailableTotal *int
}

// RoomListItem là một phòng trong danh sách. Stay là giá của khoảng khách chọn; nil khi chưa chọn ngày hoặc giờ.
type RoomListItem struct {
	RoomSummary
	Stay *StayPrice
}

// StayPrice là giá của một đơn theo đêm (Nights) hoặc theo giờ (Hours) trong danh sách phòng.
type StayPrice struct {
	Kind      string
	Available bool
	Nights    int
	Hours     int
	Total     int64
}

// RoomDetail là trang chi tiết phòng. BookedNights và BookedHours là lịch của khoảng ban đầu.
type RoomDetail struct {
	ID                  uuid.UUID
	Slug                string
	Code                string
	RoomType            string
	Branch              RoomDetailBranch
	Name                string
	MaxGuests           int
	AreaM2              *int
	Amenities           []Amenity
	NightlyPriceFrom    int64
	HourlyPriceFrom     int64
	HourlyFromHours     int
	CoverImage          *Image
	Floor               int
	Description         string
	Images              []Image
	Features            []string
	CheckInTime         string
	CheckOutTime        string
	PriceTiers          []PriceTier
	Rules               []string
	CancellationSummary string
	Hourly              HourlyRule
	Combos              ComboPrices
	BookedNights        []string
	BookedHours         map[string][]int
}

// RoomDetailBranch là cơ sở trên trang chi tiết phòng.
type RoomDetailBranch struct {
	Slug     string
	Name     string
	District string
	Address  string
	MapURL   *string
	Location *Coordinates
}

// HourlyRule là khung giờ cho thuê combo theo giờ.
type HourlyRule struct {
	OpenHour  int
	CloseHour int
	MinHours  int
}

// RoomQuery là tham số lọc và phân trang của danh sách phòng, đúng như khách gửi lên.
// Giá và sắp xếp còn ở dạng chữ; tầng service đổi và kiểm tra.
type RoomQuery struct {
	BranchSlug   string
	MinGuests    int
	AmenitySlugs []string
	// RoomTypes giữ phòng thuộc một trong các loại này; rỗng là mọi loại.
	RoomTypes  []string
	PriceRange string
	Sort       string
	Page       int
	// Stay là khoảng khách chọn để lọc phòng còn trống. nil nghĩa là không chọn ngày.
	Stay *QuoteRequest
	// Kind là kiểu đặt khách tìm (StayHour, StayOvernight) kể cả khi chưa chọn ngày; rỗng là theo ngày.
	Kind string
}

// Occupancy là một khoảng chiếm lịch của phòng, [Start, End). Đơn đêm có Start là giờ nhận phòng
// và End là giờ trả phòng; đơn giờ nằm trong một ngày.
type Occupancy struct {
	Start time.Time
	End   time.Time
}

// Calendar là lịch kín trong một khoảng ngày: các đêm (YYYY-MM-DD) và giờ 0 đến 23 theo ngày.
type Calendar struct {
	BookedNights []string
	BookedHours  map[string][]int
}

// PriceRule là một quy tắc giá đã đọc từ price_rules. Weekdays nil nghĩa là mọi ngày, theo ISO (thứ 2 là 1).
// DateFrom và DateTo nil nghĩa là không giới hạn ngày.
type PriceRule struct {
	RoomSpecific bool
	Kind         string
	Weekdays     []int
	DateFrom     *time.Time
	DateTo       *time.Time
	NightVND     int64
	Priority     int
}

// Mã combo theo giờ. ComboDay là giá chạm trần bằng một ngày, không phải combo khách chọn được.
const (
	Combo2h  = "2h"
	Combo3h  = "3h"
	Combo4h  = "4h"
	Combo6h  = "6h"
	Combo7h  = "7h"
	ComboDay = "day"
)

// ComboPrices là giá combo của một phòng; 0 nghĩa là phòng không bán gói đó.
type ComboPrices struct {
	TwoHours   int64
	ThreeHours int64
	FourHours  int64
	SixHours   int64
	SevenHours int64
	Overnight  int64
	ExtraHour  int64
}

// QuoteRequest là đơn khách muốn báo giá. Kind là "night", "hour" hoặc "overnight".
type QuoteRequest struct {
	Kind      string
	CheckIn   time.Time
	CheckOut  time.Time
	Date      time.Time
	StartHour int
	Hours     int
	// Combo là combo khách chọn cho đơn theo giờ; rỗng nghĩa là không chọn. Không làm đổi giá.
	Combo string
}

// QuoteLine là giá một đêm trong đơn theo đêm.
type QuoteLine struct {
	StayDate time.Time
	Amount   int64
}

// Quote là giá của một đơn. Đơn theo đêm và combo đêm có Lines; đơn theo giờ có Date, StartHour và Hours.
type Quote struct {
	Kind      string
	CheckIn   time.Time
	CheckOut  time.Time
	Date      time.Time
	StartHour int
	Hours     int
	Lines     []QuoteLine
	Total     int64
	// AppliedCombo, ExtraHours và ChosenPrice chỉ có ở đơn theo giờ.
	AppliedCombo string
	ExtraHours   int
	ChosenPrice  *int64
}
