import {
  findByRole,
  fireEvent,
  getByRole,
  queryByRole,
} from "@testing-library/dom";
import van from "vanjs-core";
import { beforeEach, describe, expect, it } from "vitest";

import { Select } from "../src";
import type { SelectOption, SelectOptionInput } from "../src/types";

const localOptions: SelectOptionInput<string>[] = [
  { value: "sprinter", label: "Mercedes Sprinter" },
  { value: "transit", label: "Ford Transit" },
  { value: "ducato", label: "Fiat Ducato" },
];

describe("Select DOM behavior", () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  it("opens, filters, and selects an option in single-select mode", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      placeholder: "Choose a van",
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "Ford" } });

    const option = getByRole(document.body, "option", { name: "Ford Transit" });
    fireEvent.click(option);

    expect(value.val).toEqual({
      value: "transit",
      label: "Ford Transit",
    });
    expect(inputValue.val).toBe("");
    expect(queryByRole(document.body, "listbox")).toBeNull();
  });

  it("clears the value while the menu is closed", () => {
    const value = van.state<SelectOption<string> | null>({
      value: "transit",
      label: "Ford Transit",
    });
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      clearable: true,
    });

    document.body.append(node);

    fireEvent.click(getByRole(node, "button", { name: "Clear selection" }));

    expect(value.val).toBeNull();
    expect(queryByRole(document.body, "listbox")).toBeNull();
  });

  it("selects the first visible option when pressing enter after typing", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "Fo" } });
    fireEvent.keyDown(combobox, { key: "Enter" });

    expect(value.val).toEqual({
      value: "transit",
      label: "Ford Transit",
    });
  });

  it("does not highlight the first option just by opening the menu", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    fireEvent.click(getByRole(node, "combobox"));

    const options = document.body.querySelectorAll<HTMLElement>(
      ".van-select__option",
    );
    expect(options.length).toBeGreaterThan(0);
    for (const option of options) {
      expect(option.dataset.highlighted).toBe("false");
    }
  });

  it("keeps focus while typing multiple characters", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox") as HTMLInputElement;
    combobox.focus();

    fireEvent.input(combobox, { target: { value: "F" } });
    expect(document.activeElement).toBe(combobox);

    fireEvent.input(combobox, { target: { value: "Fo" } });
    expect(inputValue.val).toBe("Fo");
    expect(document.activeElement).toBe(combobox);
  });

  it("removes the last chip with backspace in multi-select mode", () => {
    const value = van.state([
      { value: "sprinter", label: "Mercedes Sprinter" },
      { value: "transit", label: "Ford Transit" },
    ]);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      multiple: true,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.keyDown(combobox, { key: "Backspace" });

    expect(value.val).toEqual([
      { value: "sprinter", label: "Mercedes Sprinter" },
    ]);
  });

  it("renders async loading, error, and empty states", async () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");
    let mode: "success" | "error" | "empty" = "success";

    const node = Select({
      debounceMs: 0,
      options: [],
      value,
      inputValue,
      loadOptions: async (query) => {
        if (mode === "error") {
          throw new Error(`Failed for ${query}`);
        }

        if (mode === "empty") {
          return [];
        }

        return [{ value: query, label: `Remote ${query}` }];
      },
      loadingText: "Fetching vans...",
      errorText: (message) => `Remote failure: ${message}`,
      emptyText: "No vans found",
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");

    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "sprinter" } });

    expect(getByRole(document.body, "status").textContent).toContain(
      "Fetching vans...",
    );

    expect(
      await findByRole(document.body, "option", { name: "Remote sprinter" }),
    ).toBeTruthy();

    mode = "error";
    fireEvent.input(combobox, { target: { value: "broken" } });
    expect((await findByRole(document.body, "alert")).textContent).toContain(
      "Remote failure: Failed for broken",
    );

    mode = "empty";
    fireEvent.input(combobox, { target: { value: "zzz" } });
    expect((await findByRole(document.body, "note")).textContent).toContain(
      "No vans found",
    );
  });

  it("supports a custom no-options message", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: [],
      value,
      inputValue,
      noOptionsText: "Nada encontrado",
    });

    document.body.append(node);

    fireEvent.click(getByRole(node, "combobox"));

    expect(getByRole(document.body, "note").textContent).toContain(
      "Nada encontrado",
    );
  });

  it("collapses extra multi-select values into a summary chip", () => {
    const value = van.state([
      { value: "tech", label: "Tech" },
      { value: "news", label: "News" },
      { value: "sports", label: "Sports" },
      { value: "culture", label: "Culture" },
      { value: "ops", label: "Ops" },
      { value: "design", label: "Design" },
    ]);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      multiple: true,
      maxVisibleSelections: 2,
    });

    document.body.append(node);

    const chips = node.querySelectorAll(".van-select__chip");
    expect(chips).toHaveLength(3);
    expect(chips[0]?.textContent).toContain("Tech");
    expect(chips[1]?.textContent).toContain("News");
    expect(chips[2]?.textContent).toContain("+4");
  });
});
