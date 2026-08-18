import {
  findByRole,
  fireEvent,
  getByRole,
  queryByRole,
} from "@testing-library/dom";
import van from "vanjs-core";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Select } from "../src";
import type { SelectOption, SelectOptionInput } from "../src/types";

const { span } = van.tags;

const localOptions: SelectOptionInput<string>[] = [
  { value: "sprinter", label: "Mercedes Sprinter" },
  { value: "transit", label: "Ford Transit" },
  { value: "ducato", label: "Fiat Ducato" },
];

const makeControlRect = (bottom: number): DOMRect =>
  ({
    bottom,
    height: 44,
    left: 24,
    right: 304,
    top: bottom - 44,
    width: 280,
    x: 24,
    y: bottom - 44,
    toJSON: () => ({}),
  }) as DOMRect;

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

    const combobox = getByRole(node, "combobox") as HTMLInputElement;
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

  it("selects an option on click, not pointer down", () => {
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

    const option = getByRole(document.body, "option", { name: "Ford Transit" });
    fireEvent.pointerDown(option);

    expect(value.val).toBeNull();

    fireEvent.click(option);

    expect(value.val).toEqual({
      value: "transit",
      label: "Ford Transit",
    });
    expect(inputValue.val).toBe("");
  });

  it("disables browser autocomplete by default and allows overrides", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const defaultNode = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(defaultNode);

    expect(
      getByRole(defaultNode, "combobox").getAttribute("autocomplete"),
    ).toBe("off");

    const overriddenNode = Select({
      options: localOptions,
      value,
      inputValue,
      autocomplete: "new-password",
    });

    document.body.append(overriddenNode);

    expect(
      getByRole(overriddenNode, "combobox").getAttribute("autocomplete"),
    ).toBe("new-password");
  });

  it("can open without moving focus to the input", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      focusOnOpen: false,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    const focusSpy = vi.spyOn(combobox, "focus");

    fireEvent.click(node.querySelector(".van-select__control") as Element);

    expect(focusSpy).not.toHaveBeenCalled();
    expect(getByRole(document.body, "listbox")).toBeTruthy();
  });

  it("suppresses input pointer focus only until the menu is open", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      focusOnOpen: false,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    expect(combobox.getAttribute("data-focus-suppressed")).toBe("true");

    fireEvent.click(node.querySelector(".van-select__control") as Element);

    expect(combobox.getAttribute("data-focus-suppressed")).toBe("false");
    expect(getByRole(document.body, "listbox")).toBeTruthy();

    const mouseDown = new MouseEvent("mousedown", {
      bubbles: true,
      cancelable: true,
    });
    combobox.dispatchEvent(mouseDown);

    expect(mouseDown.defaultPrevented).toBe(false);
  });

  it("opens the selected value area on click, not pointer down", () => {
    const value = van.state<SelectOption<string> | null>({
      value: "transit",
      label: "Ford Transit",
    });
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    const selectedValue = node.querySelector<HTMLElement>(
      ".van-select__single-value",
    );
    expect(selectedValue).toBeTruthy();
    if (!selectedValue) {
      return;
    }

    fireEvent.pointerDown(selectedValue);

    expect(queryByRole(document.body, "listbox")).toBeNull();

    fireEvent.click(selectedValue);

    expect(getByRole(document.body, "listbox")).toBeTruthy();
    expect(document.activeElement).toBe(getByRole(node, "combobox"));
  });

  it("adds a class to the listbox for consumer styling", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    fireEvent.click(getByRole(node, "combobox"));

    const listbox = getByRole(document.body, "listbox");
    expect(listbox.classList.contains("van-select__listbox")).toBe(true);
  });

  it("keeps the menu open when the input blurs", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    expect(document.body.querySelector(".van-select__portal")).toBeNull();

    const combobox = getByRole(node, "combobox");
    fireEvent.focus(combobox);

    expect(document.body.querySelector(".van-select__portal")).toBeTruthy();
    expect(getByRole(document.body, "listbox")).toBeTruthy();

    fireEvent.blur(combobox);

    expect(document.body.querySelector(".van-select__portal")).toBeTruthy();
    expect(getByRole(document.body, "listbox")).toBeTruthy();
  });

  it("keeps portal menu text readable when the page text is light", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");
    const originalBodyColor = document.body.style.color;
    const originalGetComputedStyle = window.getComputedStyle;
    document.body.style.color = "rgb(255, 255, 255)";
    const getComputedStyleSpy = vi
      .spyOn(window, "getComputedStyle")
      .mockImplementation((element: Element) => {
        const computedStyle = originalGetComputedStyle.call(window, element);
        if ((element as HTMLElement).classList?.contains("van-select")) {
          return {
            ...computedStyle,
            getPropertyValue: (property: string) =>
              property === "--van-select-text" ? "#111827" : "",
          } as CSSStyleDeclaration;
        }

        return computedStyle;
      });

    try {
      const node = Select({
        options: localOptions,
        value,
        inputValue,
      });

      document.body.append(node);

      fireEvent.click(getByRole(node, "combobox"));

      const menu =
        document.body.querySelector<HTMLElement>(".van-select__menu");
      expect(menu?.style.color).toBe("rgb(17, 24, 39)");
    } finally {
      getComputedStyleSpy.mockRestore();
      document.body.style.color = originalBodyColor;
    }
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

  it("clears a single-select value on escape", () => {
    const value = van.state<SelectOption<string> | null>({
      value: "transit",
      label: "Ford Transit",
    });
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.click(combobox);
    fireEvent.keyDown(combobox, { key: "Escape" });

    expect(value.val).toBeNull();
    expect(queryByRole(document.body, "listbox")).toBeNull();
  });

  it("closes the menu without clearing multi-select values on escape", () => {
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
    fireEvent.click(combobox);
    fireEvent.keyDown(combobox, { key: "Escape" });

    expect(value.val).toEqual([
      { value: "sprinter", label: "Mercedes Sprinter" },
      { value: "transit", label: "Ford Transit" },
    ]);
    expect(queryByRole(document.body, "listbox")).toBeNull();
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

  it("accounts for visual viewport offset and still follows scroll", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    let viewportOffsetTop = 0;
    const viewport = new EventTarget();
    Object.defineProperty(viewport, "offsetLeft", {
      configurable: true,
      get: () => 0,
    });
    Object.defineProperty(viewport, "offsetTop", {
      configurable: true,
      get: () => viewportOffsetTop,
    });

    const originalVisualViewport = window.visualViewport;
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: viewport,
    });

    const rects = [
      {
        bottom: 160,
        left: 24,
        width: 280,
      },
      {
        bottom: 232,
        left: 24,
        width: 280,
      },
    ];
    let rectIndex = 0;

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    const control = node.querySelector<HTMLElement>(".van-select__control");
    expect(control).toBeTruthy();
    if (!control) {
      return;
    }

    control.getBoundingClientRect = () =>
      ({
        bottom: rects[rectIndex]?.bottom ?? rects[rects.length - 1].bottom,
        left: rects[rectIndex]?.left ?? rects[rects.length - 1].left,
        width: rects[rectIndex]?.width ?? rects[rects.length - 1].width,
      }) as DOMRect;

    const combobox = getByRole(node, "combobox") as HTMLInputElement;
    combobox.focus();
    fireEvent.click(combobox);
    expect(document.activeElement).toBe(combobox);

    try {
      const menu =
        document.body.querySelector<HTMLElement>(".van-select__menu");
      expect(menu?.style.top).toBe("170px");

      viewportOffsetTop = 120;
      viewport.dispatchEvent(new Event("resize"));

      expect(menu?.style.top).toBe("290px");

      rectIndex = 1;
      document.dispatchEvent(new Event("scroll"));

      expect(menu?.style.top).toBe("362px");
    } finally {
      Object.defineProperty(window, "visualViewport", {
        configurable: true,
        value: originalVisualViewport,
      });
    }
  });

  it("repositions the menu after multi-select chips change the control height", () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      multiple: true,
    });

    document.body.append(node);

    const control = node.querySelector<HTMLElement>(".van-select__control");
    expect(control).toBeTruthy();
    if (!control) {
      return;
    }

    const rectSpy = vi
      .spyOn(control, "getBoundingClientRect")
      .mockImplementation(() =>
        makeControlRect(
          control.querySelectorAll(".van-select__chip").length > 0 ? 180 : 120,
        ),
      );

    try {
      fireEvent.click(getByRole(node, "combobox"));

      const menu =
        document.body.querySelector<HTMLElement>(".van-select__menu");
      expect(menu?.style.top).toBe("130px");

      fireEvent.click(
        getByRole(document.body, "option", { name: "Ford Transit" }),
      );

      expect(menu?.style.top).toBe("190px");
    } finally {
      rectSpy.mockRestore();
    }
  });

  it("repositions the menu on blur before visual viewport events settle", () => {
    const value = van.state<SelectOption<string> | null>(null);
    const inputValue = van.state("");

    let viewportOffsetTop = 120;
    const viewport = new EventTarget();
    Object.defineProperty(viewport, "offsetLeft", {
      configurable: true,
      get: () => 0,
    });
    Object.defineProperty(viewport, "offsetTop", {
      configurable: true,
      get: () => viewportOffsetTop,
    });

    const originalVisualViewport = window.visualViewport;
    Object.defineProperty(window, "visualViewport", {
      configurable: true,
      value: viewport,
    });

    let pendingFrame: ((time: number) => void) | null = null;
    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback: FrameRequestCallback) => {
        pendingFrame = callback;
        return 1;
      });
    const cancelSpy = vi
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation(() => undefined);

    const node = Select({
      options: localOptions,
      value,
      inputValue,
    });

    document.body.append(node);

    const control = node.querySelector<HTMLElement>(".van-select__control");
    expect(control).toBeTruthy();
    if (!control) {
      rafSpy.mockRestore();
      cancelSpy.mockRestore();
      Object.defineProperty(window, "visualViewport", {
        configurable: true,
        value: originalVisualViewport,
      });
      return;
    }

    const rectSpy = vi
      .spyOn(control, "getBoundingClientRect")
      .mockReturnValue(makeControlRect(160));

    try {
      fireEvent.click(getByRole(node, "combobox"));

      const menu =
        document.body.querySelector<HTMLElement>(".van-select__menu");
      expect(menu?.style.top).toBe("290px");

      viewportOffsetTop = 0;
      fireEvent.blur(getByRole(node, "combobox"));

      expect(menu?.style.top).toBe("290px");
      expect(pendingFrame).toBeTruthy();

      if (pendingFrame !== null) {
        const runPendingFrame = pendingFrame as (time: number) => void;
        runPendingFrame(16);
      }

      expect(menu?.style.top).toBe("170px");
    } finally {
      rectSpy.mockRestore();
      rafSpy.mockRestore();
      cancelSpy.mockRestore();
      Object.defineProperty(window, "visualViewport", {
        configurable: true,
        value: originalVisualViewport,
      });
    }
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

  it("keeps the listbox and option nodes stable when toggling multi-select options", async () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      multiple: true,
    });

    document.body.append(node);

    fireEvent.click(getByRole(node, "combobox"));

    const listbox = getByRole(document.body, "listbox");
    const option = getByRole(document.body, "option", { name: "Ford Transit" });

    fireEvent.click(option);

    expect(getByRole(document.body, "listbox")).toBe(listbox);
    expect(getByRole(document.body, "option", { name: "Ford Transit" })).toBe(
      option,
    );
    await Promise.resolve();
    await Promise.resolve();
    expect(option.getAttribute("aria-selected")).toBe("true");

    fireEvent.click(option);

    expect(getByRole(document.body, "listbox")).toBe(listbox);
    expect(getByRole(document.body, "option", { name: "Ford Transit" })).toBe(
      option,
    );
    await Promise.resolve();
    await Promise.resolve();
    expect(option.getAttribute("aria-selected")).toBe("false");
  });

  it("renders a reactive checkmark from formatOptionLabel in multi-select mode", async () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");

    const node = Select({
      options: localOptions,
      value,
      inputValue,
      multiple: true,
      formatOptionLabel: (option, meta) =>
        span(
          { class: "option-label" },
          span({ class: "option-label__check" }, () =>
            meta.selected.val ? "✓" : "",
          ),
          span({ class: "option-label__text" }, option.label),
        ),
    });

    document.body.append(node);

    fireEvent.click(getByRole(node, "combobox"));

    const option = getByRole(document.body, "option", { name: "Ford Transit" });
    const checkmark = option.querySelector<HTMLElement>(".option-label__check");
    expect(checkmark?.textContent).toBe("");

    fireEvent.click(option);
    await Promise.resolve();
    await Promise.resolve();

    expect(checkmark?.textContent).toBe("✓");

    fireEvent.click(option);
    await Promise.resolve();
    await Promise.resolve();

    expect(checkmark?.textContent).toBe("");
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

  it("offers creation when search has no exact match, including alongside partial matches", async () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");

    const node = Select({
      multiple: true,
      options: localOptions,
      value,
      inputValue,
      onCreateOption: async (query) => ({
        value: query.toLowerCase(),
        label: query,
      }),
      formatCreateOptionLabel: (query) => `Create “${query}”`,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "Transit" } });

    expect(
      getByRole(document.body, "option", { name: "Ford Transit" }),
    ).toBeTruthy();

    const createOption = getByRole(document.body, "option", {
      name: "Create “Transit”",
    });
    fireEvent.click(createOption);

    await vi.waitFor(() => {
      expect(value.val).toEqual([{ value: "transit", label: "Transit" }]);
    });
    expect(inputValue.val).toBe("");
  });

  it("does not offer creation for blank or case-insensitive exact matches", () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");

    const node = Select({
      multiple: true,
      options: localOptions,
      value,
      inputValue,
      onCreateOption: async (query) => ({ value: query, label: query }),
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "   " } });
    expect(queryByRole(document.body, "option", { name: /Create/ })).toBeNull();

    fireEvent.input(combobox, { target: { value: " ford transit " } });
    expect(queryByRole(document.body, "option", { name: /Create/ })).toBeNull();
  });

  it("allows consumers to suppress creation with a visibility predicate", () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");

    const node = Select({
      multiple: true,
      options: [],
      value,
      inputValue,
      onCreateOption: async (query) => ({ value: query, label: query }),
      isCreateOptionVisible: () => false,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "Culture" } });

    expect(queryByRole(document.body, "option", { name: /Create/ })).toBeNull();
    expect(getByRole(document.body, "note").textContent).toContain(
      "No options found",
    );
  });

  it("never offers a blank create action even when a custom predicate allows it", () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");

    const node = Select({
      multiple: true,
      options: [],
      value,
      inputValue,
      onCreateOption: async (query) => ({ value: query, label: query }),
      isCreateOptionVisible: () => true,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "   " } });

    expect(queryByRole(document.body, "option", { name: /Create/ })).toBeNull();
  });

  it("creates the highlighted value with Enter and blocks duplicate submissions", async () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");
    let resolveCreate: ((option: SelectOption<string>) => void) | undefined;
    const onCreateOption = vi.fn(
      () =>
        new Promise<SelectOption<string>>((resolve) => {
          resolveCreate = resolve;
        }),
    );

    const node = Select({
      multiple: true,
      options: [],
      value,
      inputValue,
      onCreateOption,
      creatingText: "Creating tag...",
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox") as HTMLInputElement;
    combobox.focus();
    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "Culture" } });
    fireEvent.keyDown(combobox, { key: "ArrowDown" });
    const createOption = getByRole(document.body, "option", {
      name: "Create “Culture”",
    });
    expect(combobox.getAttribute("aria-activedescendant")).toBe(
      createOption.id,
    );
    fireEvent.keyDown(combobox, { key: "Enter" });
    fireEvent.keyDown(combobox, { key: "Enter" });

    expect(onCreateOption).toHaveBeenCalledTimes(1);
    expect(combobox.disabled).toBe(false);
    expect(document.activeElement).toBe(combobox);
    expect(getByRole(document.body, "status").textContent).toContain(
      "Creating tag...",
    );

    resolveCreate?.({ value: "culture-id", label: "Culture" });
    await vi.waitFor(() => {
      expect(value.val).toEqual([{ value: "culture-id", label: "Culture" }]);
    });
  });

  it("keeps the query open and allows retry after creation fails", async () => {
    const value = van.state<SelectOption<string>[]>([]);
    const inputValue = van.state("");
    const onCreateOption = vi
      .fn<(query: string) => Promise<SelectOption<string>>>()
      .mockRejectedValueOnce(new Error("Tag creation failed"))
      .mockResolvedValueOnce({ value: "culture-id", label: "Culture" });

    const node = Select({
      multiple: true,
      options: [],
      value,
      inputValue,
      onCreateOption,
    });

    document.body.append(node);

    const combobox = getByRole(node, "combobox");
    fireEvent.click(combobox);
    fireEvent.input(combobox, { target: { value: "Culture" } });
    fireEvent.click(
      getByRole(document.body, "option", { name: "Create “Culture”" }),
    );

    expect((await findByRole(document.body, "alert")).textContent).toContain(
      "Tag creation failed",
    );
    expect(inputValue.val).toBe("Culture");
    expect(value.val).toEqual([]);

    fireEvent.click(
      getByRole(document.body, "option", { name: "Create “Culture”" }),
    );

    await vi.waitFor(() => {
      expect(value.val).toEqual([{ value: "culture-id", label: "Culture" }]);
    });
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
