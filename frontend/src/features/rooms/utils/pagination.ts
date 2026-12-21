/** Mục trên thanh phân trang: số trang, hoặc dấu "..." thay cho các trang bị ẩn. */
export type PageItem = number | "gap";

/**
 * Các mục của thanh phân trang: luôn có trang đầu, trang cuối và các trang kề trang hiện tại;
 * chỗ hở từ hai trang trở lên thành dấu "...", hở đúng một trang thì hiện luôn trang đó.
 */
export function pageItems(current: number, lastPage: number): PageItem[] {
  const wanted = new Set([1, lastPage, current - 1, current, current + 1]);
  const pages = [...wanted].filter((page) => page >= 1 && page <= lastPage).sort((a, b) => a - b);

  const items: PageItem[] = [];
  let previous = 0;
  for (const page of pages) {
    if (page - previous === 2) items.push(previous + 1);
    else if (page - previous > 2) items.push("gap");
    items.push(page);
    previous = page;
  }
  return items;
}
