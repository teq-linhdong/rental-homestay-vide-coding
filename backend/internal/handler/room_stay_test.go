package handler

import (
	"errors"
	"testing"
	"time"

	openapi_types "github.com/oapi-codegen/runtime/types"

	"happy-home/backend/internal/api"
	"happy-home/backend/internal/models"
)

func date(day int) *openapi_types.Date {
	return &openapi_types.Date{Time: time.Date(2026, time.December, day, 0, 0, 0, 0, time.UTC)}
}

func TestListStayReadsParameters(t *testing.T) {
	t.Parallel()

	gio := api.ListRoomsParamsKieu("gio")
	overnight := api.ListRoomsParamsKieu("qua-dem")
	hour := 14
	hours := 3

	tests := map[string]struct {
		params  api.ListRoomsParams
		want    *models.QuoteRequest
		wantErr bool
	}{
		"không chọn ngày": {params: api.ListRoomsParams{}, want: nil},
		"theo đêm đủ nhận và trả": {
			params: api.ListRoomsParams{Nhan: date(24), Tra: date(26)},
			want:   &models.QuoteRequest{Kind: models.StayNight, CheckIn: date(24).Time, CheckOut: date(26).Time},
		},
		"theo đêm thiếu trả": {params: api.ListRoomsParams{Nhan: date(24)}, wantErr: true},
		"theo giờ đủ ngày, giờ, số giờ": {
			params: api.ListRoomsParams{Kieu: &gio, Ngay: date(24), Tu: &hour, SoGio: &hours},
			want:   &models.QuoteRequest{Kind: models.StayHour, Date: date(24).Time, StartHour: 14, Hours: 3},
		},
		"theo giờ thiếu số giờ": {
			params:  api.ListRoomsParams{Kieu: &gio, Ngay: date(24), Tu: &hour},
			wantErr: true,
		},
		"theo giờ lẫn nhận phòng": {
			params:  api.ListRoomsParams{Kieu: &gio, Ngay: date(24), Tu: &hour, SoGio: &hours, Nhan: date(24)},
			wantErr: true,
		},
		"combo đêm đủ ngày": {
			params: api.ListRoomsParams{Kieu: &overnight, Ngay: date(24)},
			want:   &models.QuoteRequest{Kind: models.StayOvernight, Date: date(24).Time},
		},
		"combo đêm chưa chọn ngày": {params: api.ListRoomsParams{Kieu: &overnight}},
		"combo giờ chưa chọn ngày": {params: api.ListRoomsParams{Kieu: &gio}},
		"combo đêm chỉ có giờ":     {params: api.ListRoomsParams{Kieu: &overnight, Tu: &hour}, wantErr: true},
		"combo đêm lẫn giờ": {
			params:  api.ListRoomsParams{Kieu: &overnight, Ngay: date(24), Tu: &hour},
			wantErr: true,
		},
		"giờ nhưng không chọn kiểu gio": {
			params:  api.ListRoomsParams{Ngay: date(24), Tu: &hour, SoGio: &hours},
			wantErr: true,
		},
	}

	for name, tc := range tests {
		t.Run(name, func(t *testing.T) {
			t.Parallel()

			got, err := listStay(tc.params)
			if tc.wantErr {
				if !errors.Is(err, models.ErrInvalidInput) {
					t.Fatalf("err = %v, want ErrInvalidInput", err)
				}

				return
			}

			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}

			if (got == nil) != (tc.want == nil) {
				t.Fatalf("got %+v, want %+v", got, tc.want)
			}

			if got != nil && (got.Kind != tc.want.Kind || got.StartHour != tc.want.StartHour ||
				got.Hours != tc.want.Hours || !got.Date.Equal(tc.want.Date) ||
				!got.CheckIn.Equal(tc.want.CheckIn) || !got.CheckOut.Equal(tc.want.CheckOut)) {
				t.Fatalf("got %+v, want %+v", got, tc.want)
			}
		})
	}
}

func TestToListStayMapsNightAndHour(t *testing.T) {
	t.Parallel()

	night, err := toListStay(&models.StayPrice{Kind: models.StayNight, Available: true, Nights: 2, Total: 760000})
	if err != nil {
		t.Fatalf("night: %v", err)
	}

	nightBody, err := night.AsNightStayAvailable()
	if err != nil || nightBody.Nights != 2 || nightBody.TotalPrice != 760000 || !bool(nightBody.IsAvailable) {
		t.Fatalf("night body = %+v, err = %v", nightBody, err)
	}

	hour, err := toListStay(&models.StayPrice{Kind: models.StayHour, Available: true, Hours: 3, Total: 300000})
	if err != nil {
		t.Fatalf("hour: %v", err)
	}

	hourBody, err := hour.AsHourStayAvailable()
	if err != nil || hourBody.Hours != 3 || hourBody.TotalPrice != 300000 {
		t.Fatalf("hour body = %+v, err = %v", hourBody, err)
	}

	bookedNight, err := toListStay(&models.StayPrice{Kind: models.StayNight, Nights: 2, Total: 760000})
	if err != nil {
		t.Fatalf("booked night: %v", err)
	}

	bookedBody, err := bookedNight.AsNightStayBooked()
	if err != nil || bookedBody.Nights != 2 || bool(bookedBody.IsAvailable) {
		t.Fatalf("booked night body = %+v, err = %v; want kín, 2 đêm, không có giá", bookedBody, err)
	}

	none, err := toListStay(nil)
	if err != nil || none != nil {
		t.Fatalf("nil price = %v, err = %v; want nil, nil", none, err)
	}
}
