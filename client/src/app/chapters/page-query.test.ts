import { describe, expect, it } from "vitest";

import { chapterErrorMessage, normaliseChapterPage } from "./page-query";

describe("normaliseChapterPage", () => {
  it("uses the requested positive whole-number page without router state", () => {
    expect(normaliseChapterPage("2")).toBe(2);
  });

  it("falls back to the first page for missing or invalid query values", () => {
    expect(normaliseChapterPage(null)).toBe(1);
    expect(normaliseChapterPage("0")).toBe(1);
    expect(normaliseChapterPage("-1")).toBe(1);
    expect(normaliseChapterPage("1.5")).toBe(1);
    expect(normaliseChapterPage("not-a-page")).toBe(1);
  });
});

describe("chapterErrorMessage", () => {
  it("explains when the chapter API cannot be reached", () => {
    expect(chapterErrorMessage(undefined)).toContain("reach");
  });

  it("explains when the chapter API is unavailable", () => {
    expect(chapterErrorMessage(503)).toContain("temporarily unavailable");
  });

  it("keeps not-found responses distinct from transport failures", () => {
    expect(chapterErrorMessage(404)).toContain("No chapters");
  });
});
