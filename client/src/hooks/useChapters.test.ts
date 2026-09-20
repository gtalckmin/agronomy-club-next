import { describe, expect, it } from "vitest";

import { chapterListParams } from "./chapter-query";

describe("chapterListParams", () => {
  it("uses the pagination parameter name expected by Django REST Framework", () => {
    expect(chapterListParams(2, 15)).toEqual({
      page: 2,
      page_size: 15,
    });
  });
});
