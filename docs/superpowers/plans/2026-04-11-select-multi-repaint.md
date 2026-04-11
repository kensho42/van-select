# Multi-Select Menu Repaint Reduction Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stop multi-select option toggles from rebuilding the entire option list so long menus keep their scroll position.

**Architecture:** Keep the listbox DOM mounted while the menu is open, and make each option node responsible for its own `selected`/`highlighted` attribute updates. The menu should only be reconstructed when the visible option set changes, not when selection toggles.

**Tech Stack:** TypeScript, VanJS, Vitest, Testing Library DOM

---

### Task 1: Preserve option nodes across selection toggles

**Files:**
- Modify: `src/ui/select.ts`

- [ ] **Step 1: Update the listbox rendering to build a stable option tree**

```ts
const optionSelectedState = van.state(isSelected(selectionState.val, item.option));
const optionHighlightedState = van.state(highlightIndex.val === index);

van.derive(() => {
  optionSelectedState.val = isSelected(selectionState.val, item.option);
  optionHighlightedState.val = highlightIndex.val === index;
});
```

- [ ] **Step 2: Stop `renderMenu()` from depending on selection state directly**

```ts
const option = div(
  {
    "aria-selected": optionSelectedState,
    class: "van-select__option",
    "data-disabled": String(Boolean(item.option.disabled)),
    "data-highlighted": optionHighlightedState,
    "data-selected": optionSelectedState,
    onclick: () => selectOption(item.option),
    onpointerdown: (event: PointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
    },
    role: "option",
  },
  formatOptionNode(item.option, props.formatOptionLabel),
);
```

- [ ] **Step 3: Keep the menu rebuild limited to visible-option changes**

```ts
van.derive(() => {
  visibleOptions.val;
  asyncState.val;
  asyncError.val;
  isOpen.val;
  syncDom();
});
```

### Task 2: Add a regression test for stable menu updates

**Files:**
- Modify: `tests/select-dom.test.ts`

- [ ] **Step 1: Add a multi-select test that checks the listbox stays mounted after toggling selection**

```ts
it("keeps the listbox mounted when toggling multi-select options", () => {
  const value = van.state<SelectOption<string>[]>([]);
  const inputValue = van.state("");

  const node = Select({
    multiple: true,
    options: localOptions,
    value,
    inputValue,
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
});
```

- [ ] **Step 2: Run the targeted DOM test**

Run: `bun test tests/select-dom.test.ts`
Expected: PASS

### Task 3: Verify the package still passes the focused library checks

**Files:**
- Modify: `src/ui/select.ts`
- Modify: `tests/select-dom.test.ts`

- [ ] **Step 1: Run the library test suite**

Run: `bun run test`
Expected: PASS

- [ ] **Step 2: Run typecheck and build**

Run: `bun run typecheck && bun run build`
Expected: PASS
