package service

import (
	"context"
	"encoding/json"
	"fmt"
	"strconv"
	"strings"

	"happy-home/backend/internal/models"
)

// settingRule là khoảng giá trị hợp lệ của một cấu hình. Chỉ các khóa có trong bảng này được sửa.
type settingRule struct {
	min, max int
}

// settingRuleOf trả khoảng hợp lệ của một cấu hình; khóa không có trong danh sách trả false.
func settingRuleOf(key string) (settingRule, bool) {
	switch key {
	case "hourly_open_hour":
		return settingRule{min: 0, max: 23}, true
	case "hourly_close_hour":
		return settingRule{min: 0, max: 24}, true
	case "hourly_min_hours":
		return settingRule{min: 1, max: 24}, true
	case "check_in_hour", "check_out_hour":
		return settingRule{min: 0, max: 23}, true
	case "hold_hours":
		return settingRule{min: 1, max: 72}, true
	default:
		return settingRule{}, false
	}
}

// isHourlySettingKey cho biết khóa có ảnh hưởng tới đơn theo giờ không.
func isHourlySettingKey(key string) bool {
	switch key {
	case "hourly_open_hour", "hourly_close_hour", "hourly_min_hours":
		return true
	default:
		return false
	}
}

func (s *bookingService) ListSettings(ctx context.Context) ([]models.Setting, error) {
	return s.bookings.ListSettings(ctx)
}

// UpdateSetting đổi một cấu hình trong một giao dịch có nhật ký. Thay đổi chỉ áp dụng cho đơn mới;
// đơn theo giờ đang giữ lịch nằm ngoài khung mới chỉ được liệt kê để cảnh báo, không chặn.
func (s *bookingService) UpdateSetting(
	ctx context.Context, actor models.Admin, key, value string,
) (models.Setting, []models.AffectedBooking, error) {
	rule, ok := settingRuleOf(key)
	if !ok {
		return models.Setting{}, nil, fmt.Errorf("cấu hình %s: %w", key, models.ErrNotFound)
	}

	number, err := strconv.Atoi(strings.TrimSpace(value))
	if err != nil || number < rule.min || number > rule.max {
		return models.Setting{}, nil, fmt.Errorf("giá trị %s phải từ %d đến %d: %w", key, rule.min, rule.max, models.ErrInvalidInput)
	}

	var (
		updated  models.Setting
		affected []models.AffectedBooking
	)

	err = s.bookings.Transact(ctx, func(txCtx context.Context) error {
		current, err := s.bookings.ListSettings(txCtx)
		if err != nil {
			return err
		}

		before, err := findSetting(current, key)
		if err != nil {
			return err
		}

		values := settingValues(current)
		values[key] = strconv.Itoa(number)

		if isHourlySettingKey(key) {
			if err := checkHourlyWindow(values); err != nil {
				return err
			}
		}

		updated, err = s.bookings.UpdateSetting(txCtx, key, strconv.Itoa(number))
		if err != nil {
			return err
		}

		if err := s.recordSettingAudit(txCtx, actor, key, before.Value, updated.Value); err != nil {
			return err
		}

		if !isHourlySettingKey(key) {
			return nil
		}

		open, _ := strconv.Atoi(values["hourly_open_hour"])
		closeHour, _ := strconv.Atoi(values["hourly_close_hour"])
		minHours, _ := strconv.Atoi(values["hourly_min_hours"])

		affected, err = s.bookings.ListAffectedHourBookings(txCtx, open, closeHour, minHours)

		return err
	})
	if err != nil {
		return models.Setting{}, nil, err
	}

	return updated, affected, nil
}

// checkHourlyWindow kiểm tra khung giờ thuê theo giờ: giờ đóng cửa sau giờ mở cửa, và khung đủ cho số giờ tối thiểu.
func checkHourlyWindow(values map[string]string) error {
	open, _ := strconv.Atoi(values["hourly_open_hour"])
	closeHour, _ := strconv.Atoi(values["hourly_close_hour"])
	minHours, _ := strconv.Atoi(values["hourly_min_hours"])

	if closeHour <= open {
		return fmt.Errorf("giờ đóng cửa phải sau giờ mở cửa: %w", models.ErrInvalidInput)
	}

	if closeHour-open < minHours {
		return fmt.Errorf("khung giờ %d giờ không đủ cho số giờ tối thiểu %d: %w", closeHour-open, minHours, models.ErrInvalidInput)
	}

	return nil
}

func findSetting(settings []models.Setting, key string) (models.Setting, error) {
	for _, setting := range settings {
		if setting.Key == key {
			return setting, nil
		}
	}

	return models.Setting{}, fmt.Errorf("cấu hình %s: %w", key, models.ErrNotFound)
}

func settingValues(settings []models.Setting) map[string]string {
	values := make(map[string]string, len(settings))
	for _, setting := range settings {
		values[setting.Key] = setting.Value
	}

	return values
}

func (s *bookingService) recordSettingAudit(ctx context.Context, actor models.Admin, key, before, after string) error {
	beforeJSON, err := json.Marshal(map[string]string{"value": before})
	if err != nil {
		return fmt.Errorf("encode audit: %w", err)
	}

	afterJSON, err := json.Marshal(map[string]string{"value": after})
	if err != nil {
		return fmt.Errorf("encode audit: %w", err)
	}

	return s.bookings.InsertAuditEvent(ctx, models.AuditEvent{
		AdminID:  actor.ID,
		Entity:   "setting",
		EntityID: key,
		Action:   "update",
		Before:   beforeJSON,
		After:    afterJSON,
		At:       s.clock.Now(),
	})
}
