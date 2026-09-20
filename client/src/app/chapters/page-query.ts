export function normaliseChapterPage(pageParam: string | null): number {
  const page = Number(pageParam);

  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function chapterErrorMessage(status: number | undefined): string {
  if (status === 404) {
    return "No chapters are available for viewing.";
  }

  if (status === undefined) {
    return "We couldn't reach the chapter service. Check your connection and try again.";
  }

  return "The chapter service is temporarily unavailable. Please try again shortly.";
}
