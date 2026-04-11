# Option Label Metadata Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let `formatOptionLabel` render reactive dropdown item adornments such as multi-select checkmarks.

**Architecture:** Extend the existing option label formatter so it receives a small reactive context object for the current option. Keep the dropdown item template unchanged except for wiring the new metadata into the formatter and updating the rendered option state when selection or highlight changes.

**Tech Stack:** TypeScript, VanJS, Vitest, Bun

---

### Task 1: Add reactive option metadata to the public types

**Files:**
- Modify: `src/types.ts`
- Modify: `src/index.ts`

- [ ] **Step 1: Write the failing test**

```ts
import type { SelectOptionRenderContext } from "../src";

// compile-time expectation: formatter receives metadata
const formatter = (
  option: { value: string; label: string },
  meta: SelectOptionRenderContext<string>,
) => meta.selected.val ? option.label : option.label;
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run typecheck`
Expected: Type error because `SelectOptionRenderContext` does not exist yet.

- [ ] **Step 3: Write minimal implementation**

```ts
export type SelectOptionRenderContext<TValue> = {
  selected: State<boolean>;
  highlighted: State<boolean>;
  multiple: boolean;
};

export type SelectFormatLabel<TValue> = (
  option: SelectOption<TValue>,
  context: SelectOptionRenderContext<TValue>,
) => Node | string;
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run typecheck`
Expected: PASS

### Task 2: Wire reactive metadata through dropdown option rendering

**Files:**
- Modify: `src/ui/select.ts`
- Test: `tests/select-dom.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
it("renders a reactive checkmark from formatOptionLabel in multi-select mode", () => {
  const value = van.state<SelectOption<string>[]>([]);
  const inputValue = van.state("");

  const node = Select({
    multiple: true,
    options: localOptions,
    value,
    inputValue,
    formatOptionLabel: (option, meta) =>
      span(
        { class: "option-label" },
        span({ class: "option-label__check" }, () =>
          meta.selected.val ? "✓" : "",
        ),
        span(option.label),
      ),
  });

  document.body.append(node);

  fireEvent.click(getByRole(node, "combobox"));

  const option = getByRole(document.body, "option", { name: "Ford Transit" });
  expect(option.querySelector(".option-label__check")?.textContent).toBe("");

  fireEvent.click(option);

  expect(option.querySelector(".option-label__check")?.textContent).toBe("✓");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/select-dom.test.ts -t "reactive checkmark"`
Expected: FAIL because the formatter still only receives the option.

- [ ] **Step 3: Write minimal implementation**

```ts
const selected = van.state(isSelected(selectionState.val, item.option));
const highlighted = van.state(highlightIndex.val === index);

const optionNode = normalizeChild(
  props.formatOptionLabel
    ? props.formatOptionLabel(item.option, {
        selected,
        highlighted,
        multiple,
      })
    : item.option.label,
);
```

Update the existing `renderedOptionEntries` bookkeeping so `syncRenderedOptions()` keeps `selected.val` and `highlighted.val` in sync with the current selection and hover state.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test tests/select-dom.test.ts`
Expected: PASS

### Task 3: Update docs and demo usage

**Files:**
- Modify: `README.md`
- Modify: `demo/src/main.ts`

- [ ] **Step 1: Write the failing test**

```ts
// Manual validation only: the README example and demo scenario should show
// a reactive multi-select checkmark rendered via formatOptionLabel.
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun run build`
Expected: Demo and docs still describe the old formatter shape.

- [ ] **Step 3: Write minimal implementation**

Add a README example that uses `meta.selected.val` inside `formatOptionLabel`, and add a demo scenario that shows the checkmark toggling in multi-select mode.

- [ ] **Step 4: Run test to verify it passes**

Run: `bun run check`
Expected: PASS

### Task 4: Full verification

**Files:**
- None

- [ ] **Step 1: Run the relevant checks**

Run: `bun run test`
Run: `bun run typecheck`
Run: `bun run build`
Run: `bun run lint`

- [ ] **Step 2: Confirm the public API and docs match**

Verify the README example uses the new formatter metadata and the exported type is available from `van-select`.
