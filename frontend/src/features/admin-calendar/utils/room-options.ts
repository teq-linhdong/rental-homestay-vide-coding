/** Một phòng trong danh sách chọn của form khóa, kèm cơ sở đang chứa phòng. */
export type RoomOption = {
  slug: string;
  name: string;
  branchSlug: string;
};

/** Phòng của một cơ sở; cơ sở bỏ trống thì lấy phòng của mọi cơ sở. */
export function roomOptionsFor(options: RoomOption[], branchSlug: string): RoomOption[] {
  return branchSlug ? options.filter((option) => option.branchSlug === branchSlug) : options;
}
