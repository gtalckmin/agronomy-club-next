export function chapterListParams(
  page: number,
  pageSize: number,
): { page: number; page_size: number } {
  return {
    page,
    page_size: pageSize,
  };
}
