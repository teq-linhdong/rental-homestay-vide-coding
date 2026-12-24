/**
 * Nhãn và khoảng giá trị của từng cấu hình. Chỉ để hiển thị và kiểm tra sớm; API kiểm tra lại và là nguồn sự thật.
 * Khóa lạ (không có trong bảng này) không hiện ra trong danh sách.
 */
export type SettingRule = { label: string; min: number; max: number; unit: string };

const RULES: Record<string, SettingRule> = {
  hourly_open_hour: { label: "Giờ mở cửa thuê theo giờ", min: 0, max: 23, unit: "giờ" },
  hourly_close_hour: { label: "Giờ đóng cửa thuê theo giờ", min: 0, max: 24, unit: "giờ" },
  hourly_min_hours: { label: "Số giờ thuê tối thiểu", min: 1, max: 24, unit: "giờ" },
  check_in_hour: { label: "Giờ nhận phòng (đơn đêm)", min: 0, max: 23, unit: "giờ" },
  check_out_hour: { label: "Giờ trả phòng (đơn đêm)", min: 0, max: 23, unit: "giờ" },
  hold_hours: { label: "Thời gian giữ chỗ", min: 1, max: 72, unit: "giờ" },
};

export function settingRuleOf(key: string): SettingRule | undefined {
  return RULES[key];
}

/** Kiểm tra số nguyên trong khoảng; trả thông báo lỗi tiếng Việt, hoặc null nếu hợp lệ. */
export function validateSettingValue(rule: SettingRule, raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return "Nhập số nguyên.";

  const value = Number(trimmed);
  if (value < rule.min || value > rule.max) {
    return `Nhập từ ${rule.min} đến ${rule.max}.`;
  }

  return null;
}
