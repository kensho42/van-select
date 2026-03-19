import { describe, expect, it, vi } from "vitest";

import {
  applyOptionSelection,
  createAsyncRequestManager,
  filterLocalOptions,
  flattenOptions,
  getNextHighlightIndex,
  removeLastValue,
} from "../src/state/utils";
import type { SelectOption, SelectOptionInput } from "../src/types";

const groupedOptions: SelectOptionInput<string>[] = [
  {
    label: "Popular",
    options: [
      { value: "sprinter", label: "Mercedes Sprinter" },
      { value: "transit", label: "Ford Transit" },
    ],
  },
  { value: "ducato", label: "Fiat Ducato" },
];

describe("flattenOptions", () => {
  it("preserves group metadata while flattening nested options", () => {
    expect(flattenOptions(groupedOptions)).toEqual([
      {
        option: { value: "sprinter", label: "Mercedes Sprinter" },
        groupLabel: "Popular",
      },
      {
        option: { value: "transit", label: "Ford Transit" },
        groupLabel: "Popular",
      },
      {
        option: { value: "ducato", label: "Fiat Ducato" },
        groupLabel: null,
      },
    ]);
  });
});

describe("filterLocalOptions", () => {
  it("matches labels case-insensitively and retains group labels", () => {
    expect(filterLocalOptions(groupedOptions, "ford")).toEqual([
      {
        option: { value: "transit", label: "Ford Transit" },
        groupLabel: "Popular",
      },
    ]);
  });
});

describe("applyOptionSelection", () => {
  it("replaces the current single-select value", () => {
    const current = { value: "sprinter", label: "Mercedes Sprinter" };
    const next = { value: "transit", label: "Ford Transit" };

    expect(applyOptionSelection(current, next, false)).toEqual(next);
  });

  it("toggles values in multi-select mode", () => {
    const sprinter = { value: "sprinter", label: "Mercedes Sprinter" };
    const transit = { value: "transit", label: "Ford Transit" };

    expect(applyOptionSelection([sprinter], transit, true)).toEqual([
      sprinter,
      transit,
    ]);
    expect(applyOptionSelection([sprinter, transit], sprinter, true)).toEqual([
      transit,
    ]);
  });
});

describe("removeLastValue", () => {
  it("removes the trailing chip in multi-select mode", () => {
    const values: SelectOption<string>[] = [
      { value: "sprinter", label: "Mercedes Sprinter" },
      { value: "transit", label: "Ford Transit" },
    ];

    expect(removeLastValue(values)).toEqual([
      { value: "sprinter", label: "Mercedes Sprinter" },
    ]);
  });
});

describe("getNextHighlightIndex", () => {
  it("skips disabled options while moving down", () => {
    const flat = flattenOptions([
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
      { value: "c", label: "C" },
    ]);

    expect(getNextHighlightIndex(flat, -1, 1)).toBe(0);
    expect(getNextHighlightIndex(flat, 0, 1)).toBe(2);
  });
});

describe("createAsyncRequestManager", () => {
  it("ignores stale async responses and reports loading state", async () => {
    vi.useFakeTimers();

    const manager = createAsyncRequestManager<string>({
      debounceMs: 150,
      loadOptions: (query) =>
        new Promise((resolve) => {
          setTimeout(() => resolve([query]), query === "van" ? 50 : 10);
        }),
    });

    const vanPromise = manager.request("van");
    await vi.advanceTimersByTimeAsync(150);

    const vanlifePromise = manager.request("vanlife");
    await vi.advanceTimersByTimeAsync(150);

    expect(manager.status()).toBe("loading");

    await vi.advanceTimersByTimeAsync(10);
    await expect(vanlifePromise).resolves.toEqual({
      accepted: true,
      options: ["vanlife"],
    });

    await vi.advanceTimersByTimeAsync(40);
    await expect(vanPromise).resolves.toEqual({
      accepted: false,
      options: ["van"],
    });
    expect(manager.status()).toBe("success");

    vi.useRealTimers();
  });
});
