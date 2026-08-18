# VanSelect

`VanSelect` is a VanJS select component with a controlled `van.state` API, built in TypeScript and styled with CSS variables.

## Install

`van-select` depends on `vanjs-core` as a peer dependency, so install both packages in your app.

Using Bun:

```bash
bun add van-select vanjs-core
```

Using npm:

```bash
npm install van-select vanjs-core
```

## Development

```bash
bun run dev
```

This starts the demo app in `demo`, which imports the library from local source.

## Verification

```bash
bun run check
```

Useful commands:

```bash
bun run lint
bun run typecheck
bun run test
bun run build
bun run format
```

## Library

The public package is `van-select`. It exports a single `Select` component and the supporting types:

- `SelectOption`
- `SelectOptionGroup`
- `SelectOptionInput`
- `SelectOptionFormatLabel`
- `SelectOptionLabelContext`
- `SelectProps`

### Example

```ts
import van from "vanjs-core";
import { Select } from "van-select";
import type { SelectOption } from "van-select";
import "van-select/styles.css";

const options: SelectOption<string>[] = [
  { value: "sprinter", label: "Mercedes Sprinter" },
  { value: "transit", label: "Ford Transit" },
  { value: "ducato", label: "Fiat Ducato" },
];

const value = van.state<SelectOption<string> | null>(null);
const inputValue = van.state("");

van.add(
  Select({
    options,
    value,
    inputValue,
    clearable: true,
    placeholder: "Choose a van",
  }),
);
```

### Multi Select

```ts
const value = van.state<SelectOption<string>[]>([]);
const inputValue = van.state("");

van.add(
  Select({
    multiple: true,
    options,
    value,
    inputValue,
    maxVisibleSelections: 2,
    placeholder: "Add vans",
  }),
);
```

### Async lookup

Pass `loadOptions(query)` for remote search.

```ts
Select({
  options: [],
  value,
  inputValue,
  debounceMs: 180,
  loadOptions: async (query) => fetch(`/api/vans?q=${encodeURIComponent(query)}`).then((r) => r.json()),
  loadingText: "Searching remote inventory...",
  noOptionsText: "No matches found",
  errorText: (message) => `Search failed: ${message}`,
  });
```

### Reactive option labels

`formatOptionLabel` receives reactive metadata for each dropdown item. Use it for checkmarks, badges, or other stateful adornments.

```ts
const { span } = van.tags;

Select({
  multiple: true,
  options,
  value,
  inputValue,
  formatOptionLabel: (option, meta) =>
    span(
      { class: "van-option" },
      span({ class: "van-option__check" }, () =>
        meta.selected.val ? "✓" : "",
      ),
      span(option.label),
    ),
});
```

### Create missing options

Pass `onCreateOption(query)` to offer a keyboard-accessible create action
whenever the trimmed query has no case-insensitive exact label match. The
resolved option is selected automatically; rejected promises use the normal
error state and preserve the query for retry.

```ts
Select({
  multiple: true,
  options,
  value,
  inputValue,
  onCreateOption: async (query) => {
    const created = await createTag(query);
    return { value: created.id, label: created.name };
  },
  formatCreateOptionLabel: (query) => `Create “${query}”`,
  creatingText: "Creating tag...",
});
```

Use `isCreateOptionVisible(query, visibleOptions)` to override the default
exact-match rule, or omit `onCreateOption` when creation is not permitted.

### Props

- `options`
- `value`
- `inputValue?`
- `multiple?`
- `clearable?`
- `disabled?`
- `autocomplete?`
- `placeholder?`
- `themeClass?`
- `debounceMs?`
- `loadOptions?`
- `onCreateOption?`
- `formatCreateOptionLabel?`
- `isCreateOptionVisible?`
- `creatingText?`
- `loadingText?`
- `emptyText?`
- `noOptionsText?`
- `maxVisibleSelections?`
- `focusOnOpen?`
- `errorText?`
- `onOpenChange?`
- `onSearch?`
- `formatOptionLabel?`
- `formatValueLabel?`

Set `focusOnOpen: false` to open the menu without focusing the input. This avoids opening the virtual keyboard on the first tap; after the menu is open, tapping the input still focuses it for search.

`formatOptionLabel(option, meta)` receives reactive `selected` and `highlighted` states for each dropdown item.

### Theming

Import the default styles with `import "van-select/styles.css";`. The stylesheet is also exposed at [src/ui/styles.css](/Users/kren/Documents/van-select/src/ui/styles.css) in the source tree. Override CSS variables or add a `themeClass`.

## Demo

The demo in [demo](/Users/kren/Documents/van-select/demo) includes scenarios for:

- local single select
- local multi select
- grouped options
- disabled state
- clearable state
- async search
- creatable options
- loading, empty, and error states
- custom theming

## Testing

Library tests live in [tests](/Users/kren/Documents/van-select/tests).
