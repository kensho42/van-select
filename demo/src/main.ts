import type { SelectOption, SelectOptionInput, SelectProps } from "van-select";
import { Select } from "van-select";
import type { State } from "vanjs-core";
import van from "vanjs-core";

import "./styles.css";

const {
  a,
  article,
  button,
  div,
  h1,
  h2,
  h3,
  header,
  nav,
  p,
  pre,
  section,
  span,
} = van.tags;

type ThemePreference = "system" | "light" | "dark";

type DemoSection = {
  description: string;
  eyebrow: string;
  id: string;
  items: Node[];
  title: string;
};

type ScenarioOutput = {
  label: string;
  value: () => unknown;
};

type ScenarioCardConfig = {
  eyebrow: string;
  title: string;
  description: string;
  snippet: string;
  live: Node;
  output: ScenarioOutput[];
  accent?: string;
};

type DemoSingleSelectProps<TValue> = Omit<
  SelectProps<TValue>,
  "multiple" | "value"
> & {
  multiple?: false;
  value: State<SelectOption<TValue> | null>;
};

type DemoMultiSelectProps<TValue> = Omit<SelectProps<TValue>, "value"> & {
  multiple: true;
  value: State<SelectOption<TValue>[]>;
};

const option = <TValue>(
  value: TValue,
  label: string,
  extras?: Partial<SelectOption<TValue>>,
): SelectOption<TValue> => ({
  value,
  label,
  ...extras,
});

const formatJson = (value: unknown) => JSON.stringify(value, null, 2);

const themeStorageKey = "van-select-demo-theme";
const themeLabels: Record<ThemePreference, string> = {
  dark: "Dark",
  light: "Light",
  system: "System",
};

const loadThemePreference = (): ThemePreference => {
  try {
    const stored = localStorage.getItem(themeStorageKey);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // Ignore storage access failures and fall back to system theme.
  }

  return "system";
};

const themePreference = van.state<ThemePreference>(loadThemePreference());

const syncThemePreference = () => {
  const theme = themePreference.val;

  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch {
    // Ignore storage write failures.
  }

  if (theme === "system") {
    document.documentElement.removeAttribute("data-theme");
    return;
  }

  document.documentElement.dataset.theme = theme;
};

syncThemePreference();

van.derive(() => {
  themePreference.val;
  syncThemePreference();
});

const attachScenario = (
  _title: string,
  _description: string,
  selectNode: HTMLDivElement,
  mount?: (root: HTMLDivElement) => void,
) => {
  const root = div({ class: "scenario__live" }, selectNode);
  mount?.(root);
  return root;
};

const createOutput = (items: ScenarioOutput[]) =>
  div(
    { class: "scenario__output" },
    items.map((item) =>
      section(
        { class: "scenario__output-row" },
        h3({ class: "scenario__output-label" }, item.label),
        pre({ class: "scenario__output-value" }, () =>
          formatJson(item.value()),
        ),
      ),
    ),
  );

const createThemeSwitcher = () =>
  div(
    { class: "theme-switch", role: "group", "aria-label": "Theme mode" },
    (["system", "light", "dark"] as const).map((mode) =>
      button(
        {
          class: "theme-switch__button",
          "aria-pressed": () => String(themePreference.val === mode),
          onclick: () => {
            themePreference.val = mode;
          },
          type: "button",
        },
        themeLabels[mode],
      ),
    ),
  );

const createScenarioCard = ({
  eyebrow,
  title,
  description,
  snippet,
  live,
  output,
  accent,
}: ScenarioCardConfig) =>
  article(
    {
      class: ["scenario-card", accent ? accent : ""].filter(Boolean).join(" "),
    },
    div(
      { class: "scenario-card__heading" },
      span({ class: "scenario-card__eyebrow" }, eyebrow),
      h2({ class: "scenario-card__title" }, title),
      p({ class: "scenario-card__description" }, description),
    ),
    div(
      { class: "scenario-card__body" },
      div({ class: "scenario-card__demo" }, live),
      div(
        { class: "scenario-card__meta" },
        div(
          { class: "scenario-card__block" },
          span({ class: "scenario-card__label" }, "Usage snippet"),
          pre({ class: "scenario-card__snippet" }, snippet),
        ),
        div(
          { class: "scenario-card__block" },
          span({ class: "scenario-card__label" }, "Current state"),
          createOutput(output),
        ),
      ),
    ),
  );

const createSection = ({
  description,
  eyebrow,
  id,
  items,
  title,
}: DemoSection) =>
  section(
    { class: "demo-section", id },
    div(
      { class: "demo-section__header" },
      span({ class: "demo-section__eyebrow" }, eyebrow),
      h2({ class: "demo-section__title" }, title),
      p({ class: "demo-section__description" }, description),
    ),
    div({ class: "demo-section__grid" }, items),
  );

const makeSelect = <TValue>(
  props: DemoSingleSelectProps<TValue> | DemoMultiSelectProps<TValue>,
): HTMLDivElement => Select(props as SelectProps<TValue>);

const localVehicleOptions: SelectOptionInput<string>[] = [
  option("sprinter", "Mercedes Sprinter"),
  option("transit", "Ford Transit"),
  option("ducato", "Fiat Ducato"),
  option("crafter", "Volkswagen Crafter"),
  option("proace", "Toyota Proace"),
];

const fleetGroups: SelectOptionInput<string>[] = [
  {
    label: "Cargo",
    options: [
      option("sprinter-cargo", "Sprinter Cargo"),
      option("transit-cargo", "Transit Cargo"),
      option("ducato-cargo", "Ducato Cargo", { disabled: true }),
    ],
  },
  {
    label: "Passenger",
    options: [
      option("sprinter-tourer", "Sprinter Tourer"),
      option("transit-custom", "Transit Custom"),
      option("proace-van", "Proace Van"),
    ],
  },
  {
    label: "Electric",
    options: [
      option("e-transit", "E-Transit"),
      option("e-sprinter", "eSprinter"),
    ],
  },
];

const remoteOptions = [
  option("atlas", "Atlas"),
  option("aurora", "Aurora"),
  option("delta", "Delta"),
  option("ember", "Ember"),
  option("harbor", "Harbor"),
  option("signal", "Signal"),
  option("solstice", "Solstice"),
  option("voyager", "Voyager"),
];

const createFocusOnMount = (root: HTMLDivElement) => {
  queueMicrotask(() => {
    root.querySelector<HTMLInputElement>("input.van-select__input")?.focus();
  });
};

const createAsyncLoadOptions = (mode: "loading" | "empty" | "error") => {
  return async (query: string) => {
    await new Promise((resolve) => setTimeout(resolve, 900));

    if (mode === "error") {
      throw new Error(`Remote directory unavailable for "${query}"`);
    }

    if (mode === "empty") {
      return [];
    }

    const normalizedQuery = query.trim().toLowerCase();

    return remoteOptions.filter((item) =>
      item.label.toLowerCase().includes(normalizedQuery),
    );
  };
};

const topbar = header(
  { class: "demo-topbar" },
  div(
    { class: "demo-brand" },
    span({ class: "demo-brand__eyebrow" }, "VanSelect"),
    span({ class: "demo-brand__title" }, "Demo workspace"),
  ),
  createThemeSwitcher(),
);

const hero = section(
  { class: "hero" },
  div(
    { class: "hero__copy" },
    span({ class: "hero__eyebrow" }, "Component showcase"),
    h1(
      { class: "hero__title" },
      "A select system that stays readable in every state.",
    ),
    p(
      { class: "hero__lede" },
      "This workspace shows the component under real conditions: single and multi selection, async search, grouped options, disabled and clearable states, and a custom theme override.",
    ),
    div(
      { class: "hero__notes" },
      span({ class: "hero__note" }, "System theme by default"),
      span({ class: "hero__note" }, "Light and dark supported"),
      span({ class: "hero__note" }, "Live component states"),
    ),
  ),
  div(
    { class: "hero__surface" },
    div(
      { class: "hero__surface-header" },
      span({ class: "hero__surface-label" }, "Theme control"),
      span({ class: "hero__surface-caption" }, "Switch the demo shell"),
    ),
    div(
      { class: "hero__surface-grid" },
      div(
        { class: "hero__surface-block" },
        span({ class: "hero__surface-kicker" }, "Default mode"),
        span({ class: "hero__surface-value" }, "System"),
      ),
      div(
        { class: "hero__surface-block" },
        span({ class: "hero__surface-kicker" }, "Palette"),
        span({ class: "hero__surface-value" }, "Light / Dark"),
      ),
      div(
        { class: "hero__surface-block" },
        span({ class: "hero__surface-kicker" }, "Motion"),
        span({ class: "hero__surface-value" }, "Soft reveal"),
      ),
    ),
    div(
      { class: "hero__surface-track" },
      div({ class: "hero__surface-track-fill" }),
    ),
  ),
);

const singleValue = van.state<SelectOption<string> | null>(
  option("transit", "Ford Transit"),
);
const singleInput = van.state("");
const singleSelect = makeSelect({
  options: localVehicleOptions,
  value: singleValue,
  inputValue: singleInput,
  placeholder: "Choose a van",
  clearable: true,
});

const multiValue = van.state<SelectOption<string>[]>([
  option("sprinter", "Mercedes Sprinter"),
  option("proace", "Toyota Proace"),
  option("transit", "Ford Transit"),
  option("ducato", "Fiat Ducato"),
  option("crafter", "Volkswagen Crafter"),
  option("e-sprinter", "eSprinter"),
]);
const multiInput = van.state("");
const multiSelect = makeSelect({
  multiple: true,
  options: localVehicleOptions,
  value: multiValue,
  inputValue: multiInput,
  placeholder: "Add fleet vehicles",
  clearable: true,
  maxVisibleSelections: 2,
  formatOptionLabel: (item: SelectOption<string>, meta) =>
    span(
      { class: "option-label" },
      span({ class: "option-label__check" }, () =>
        meta.selected.val ? "✓" : "",
      ),
      span({ class: "option-label__text" }, item.label),
    ),
  formatValueLabel: (selected: SelectOption<string>) =>
    selected.label.toUpperCase(),
});

const groupedValue = van.state<SelectOption<string> | null>(null);
const groupedInput = van.state("");
const groupedSelect = makeSelect({
  options: fleetGroups,
  value: groupedValue,
  inputValue: groupedInput,
  placeholder: "Browse grouped inventory",
});

const disabledValue = van.state<SelectOption<string> | null>(
  option("ducato", "Fiat Ducato"),
);
const disabledInput = van.state("");
const disabledSelect = makeSelect({
  options: localVehicleOptions,
  value: disabledValue,
  inputValue: disabledInput,
  disabled: true,
  placeholder: "Disabled select",
});

const clearableValue = van.state<SelectOption<string> | null>(
  option("crafter", "Volkswagen Crafter"),
);
const clearableInput = van.state("");
const clearableSelect = makeSelect({
  options: localVehicleOptions,
  value: clearableValue,
  inputValue: clearableInput,
  clearable: true,
  placeholder: "Clearable select",
});

const asyncValue = van.state<SelectOption<string> | null>(null);
const asyncInput = van.state("");
const asyncSelect = makeSelect({
  debounceMs: 180,
  options: [],
  value: asyncValue,
  inputValue: asyncInput,
  loadOptions: async (query: string) =>
    remoteOptions.filter((item) =>
      item.label.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  loadingText: "Searching remote inventory...",
  emptyText: "No remote matches",
  errorText: (message: string) => `Search failed: ${message}`,
  placeholder: "Search remote catalog",
});

const asyncMultiValue = van.state<SelectOption<string>[]>([
  option("atlas", "Atlas"),
  option("solstice", "Solstice"),
]);
const asyncMultiInput = van.state("");
const asyncMultiSelect = makeSelect({
  multiple: true,
  debounceMs: 180,
  options: [],
  value: asyncMultiValue,
  inputValue: asyncMultiInput,
  loadOptions: async (query: string) =>
    new Promise<SelectOption<string>[]>((resolve) => {
      setTimeout(() => {
        const normalizedQuery = query.trim().toLowerCase();
        resolve(
          remoteOptions.filter((item) =>
            item.label.toLowerCase().includes(normalizedQuery),
          ),
        );
      }, 700);
    }),
  loadingText: "Searching remote inventory...",
  noOptionsText: "No remote matches",
  placeholder: "Search and select remote items",
  maxVisibleSelections: 2,
  formatValueLabel: (item: SelectOption<string>) =>
    span(
      { class: "theme-aurora__value" },
      span({ class: "theme-aurora__swatch" }, item.label[0]),
      span({ class: "theme-aurora__text" }, item.label),
    ),
});

const creatableValue = van.state<SelectOption<string>[]>([]);
const creatableInput = van.state("");
const creatableSelect = makeSelect({
  multiple: true,
  options: localVehicleOptions,
  value: creatableValue,
  inputValue: creatableInput,
  onCreateOption: async (query: string) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    return option(`custom-${query.toLowerCase().replaceAll(" ", "-")}`, query);
  },
  formatCreateOptionLabel: (query: string) => `Create “${query}”`,
  creatingText: "Creating vehicle...",
  placeholder: "Select or create a vehicle",
});

const loadingValue = van.state<SelectOption<string> | null>(null);
const loadingInput = van.state("a");
const loadingSelect = makeSelect({
  options: [],
  value: loadingValue,
  inputValue: loadingInput,
  loadOptions: createAsyncLoadOptions("loading"),
  loadingText: "Fetching catalog...",
  emptyText: "No results while loading demo",
  placeholder: "Focus to see loading",
});
createFocusOnMount(loadingSelect);

const emptyValue = van.state<SelectOption<string> | null>(null);
const emptyInput = van.state("zzz");
const emptySelect = makeSelect({
  options: [],
  value: emptyValue,
  inputValue: emptyInput,
  loadOptions: createAsyncLoadOptions("empty"),
  loadingText: "Verifying inventory...",
  noOptionsText: "No matches returned",
  placeholder: "Focus to see empty state",
});
createFocusOnMount(emptySelect);

const errorValue = van.state<SelectOption<string> | null>(null);
const errorInput = van.state("broken");
const errorSelect = makeSelect({
  options: [],
  value: errorValue,
  inputValue: errorInput,
  loadOptions: createAsyncLoadOptions("error"),
  loadingText: "Fetching error state...",
  errorText: (message: string) => `Remote search failed: ${message}`,
  placeholder: "Focus to see error state",
});
createFocusOnMount(errorSelect);

const defaultThemeCard = createScenarioCard({
  eyebrow: "Scenario 1",
  title: "Local single select",
  description:
    "A baseline, default-theme single select with a controlled value and clear button. This is the simplest validation path and the main docs example.",
  snippet: `const value = van.state<SelectOption<string> | null>(
  { value: "transit", label: "Ford Transit" },
);
const inputValue = van.state("");

Select({
  options: localVehicleOptions,
  value,
  inputValue,
  clearable: true,
  placeholder: "Choose a van",
});`,
  live: attachScenario("Local single select", "Default theme", singleSelect),
  output: [
    { label: "selection", value: () => singleValue.val },
    { label: "query", value: () => singleInput.val },
  ],
});

const multiCard = createScenarioCard({
  eyebrow: "Scenario 2",
  title: "Local multi select",
  description:
    "Multiple mode shows chip rendering, removal, a formatter for selected values, and reactive checkmarks in the dropdown list.",
  snippet: `const value = van.state<SelectOption<string>[]>([
  { value: "sprinter", label: "Mercedes Sprinter" },
  { value: "proace", label: "Toyota Proace" },
]);
const inputValue = van.state("");

Select({
  multiple: true,
  options: localVehicleOptions,
  value,
  inputValue,
  clearable: true,
  maxVisibleSelections: 2,
  formatOptionLabel: (item, meta) => (
    <span>
      <span>{meta.selected.val ? "✓" : ""}</span>
      <span>{item.label}</span>
    </span>
  ),
  formatValueLabel: (option) => option.label.toUpperCase(),
});`,
  live: attachScenario("Local multi select", "Multiple chips", multiSelect),
  output: [
    { label: "selection", value: () => multiValue.val },
    { label: "query", value: () => multiInput.val },
  ],
});

const groupedCard = createScenarioCard({
  eyebrow: "Scenario 3",
  title: "Grouped options",
  description:
    "Groups should flatten into a single menu while preserving visible section labels.",
  snippet: `const value = van.state<SelectOption<string> | null>(null);
const inputValue = van.state("");

Select({
  options: fleetGroups,
  value,
  inputValue,
  placeholder: "Browse grouped inventory",
});`,
  live: attachScenario("Grouped options", "Sectioned menu", groupedSelect),
  output: [
    { label: "selection", value: () => groupedValue.val },
    { label: "query", value: () => groupedInput.val },
  ],
});

const disabledCard = createScenarioCard({
  eyebrow: "Scenario 4",
  title: "Disabled variant",
  description:
    "Disabled state should block focus, selection, and the clear control while preserving the value for display.",
  snippet: `const value = van.state<SelectOption<string> | null>(
  { value: "ducato", label: "Fiat Ducato" },
);
const inputValue = van.state("");

Select({
  options: localVehicleOptions,
  value,
  inputValue,
  disabled: true,
  placeholder: "Disabled select",
});`,
  live: attachScenario("Disabled variant", "Locked control", disabledSelect),
  output: [
    { label: "selection", value: () => disabledValue.val },
    { label: "query", value: () => disabledInput.val },
  ],
});

const clearableCard = createScenarioCard({
  eyebrow: "Scenario 5",
  title: "Clearable variant",
  description:
    "The clear action is a separate state change and should remove the current value without disturbing the search input.",
  snippet: `const value = van.state<SelectOption<string> | null>(
  { value: "crafter", label: "Volkswagen Crafter" },
);
const inputValue = van.state("");

Select({
  options: localVehicleOptions,
  value,
  inputValue,
  clearable: true,
  placeholder: "Clearable select",
});`,
  live: attachScenario("Clearable variant", "Clear control", clearableSelect),
  output: [
    { label: "selection", value: () => clearableValue.val },
    { label: "query", value: () => clearableInput.val },
  ],
});

const asyncCard = createScenarioCard({
  eyebrow: "Scenario 6",
  title: "Async search",
  description:
    "A remote search harness validates debouncing and async option loading with a live query state alongside the component.",
  snippet: `const value = van.state<SelectOption<string> | null>(null);
const inputValue = van.state("");

Select({
  debounceMs: 180,
  options: [],
  value,
  inputValue,
  loadOptions: async (query) => fetchRemoteOptions(query),
  loadingText: "Searching remote inventory...",
  emptyText: "No remote matches",
  errorText: (message) => \`Search failed: \${message}\`,
});`,
  live: attachScenario("Async search", "Remote dataset", asyncSelect),
  output: [
    { label: "selection", value: () => asyncValue.val },
    { label: "query", value: () => asyncInput.val },
  ],
});

const asyncMultiCard = createScenarioCard({
  eyebrow: "Scenario 7",
  title: "Async multi select",
  description:
    "Remote search in multi-select mode should keep the search fluid while selected items stay visible as chips, including the summary chip when the selection grows.",
  snippet: `const value = van.state<SelectOption<string>[]>([
  { value: "atlas", label: "Atlas" },
  { value: "solstice", label: "Solstice" },
]);
const inputValue = van.state("");

Select({
  multiple: true,
  options: [],
  value,
  inputValue,
  debounceMs: 180,
  loadOptions: async (query) => fetchRemoteOptions(query),
  loadingText: "Searching remote inventory...",
  noOptionsText: "No remote matches",
  maxVisibleSelections: 2,
});`,
  live: attachScenario("Async multi select", "Remote chips", asyncMultiSelect),
  output: [
    { label: "selection", value: () => asyncMultiValue.val },
    { label: "query", value: () => asyncMultiInput.val },
  ],
});

const creatableCard = createScenarioCard({
  eyebrow: "Scenario 8",
  title: "Create missing options",
  description:
    "A missing exact match becomes a keyboard-accessible create action. The resolved option joins the controlled multi-select value.",
  snippet: `const value = van.state<SelectOption<string>[]>([]);
const inputValue = van.state("");

Select({
  multiple: true,
  options: localVehicleOptions,
  value,
  inputValue,
  onCreateOption: async (query) => createVehicleOption(query),
  formatCreateOptionLabel: (query) => \`Create “\${query}”\`,
  creatingText: "Creating vehicle...",
});`,
  live: attachScenario(
    "Create missing options",
    "Local creation",
    creatableSelect,
  ),
  output: [
    { label: "selection", value: () => creatableValue.val },
    { label: "query", value: () => creatableInput.val },
  ],
});

const loadingCard = createScenarioCard({
  eyebrow: "Scenario 9",
  title: "Loading state",
  description:
    "A delayed request keeps the loading message visible long enough to validate the in-flight state.",
  snippet: `const value = van.state<SelectOption<string> | null>(null);
const inputValue = van.state("a");

Select({
  options: [],
  value,
  inputValue,
  loadOptions: async (query) => {
    await wait(900);
    return fetchRemoteOptions(query);
  },
  loadingText: "Fetching catalog...",
});`,
  live: attachScenario("Loading state", "Async spinner text", loadingSelect),
  output: [
    { label: "selection", value: () => loadingValue.val },
    { label: "query", value: () => loadingInput.val },
  ],
});

const emptyCard = createScenarioCard({
  eyebrow: "Scenario 10",
  title: "Empty state",
  description:
    "Returning an empty result set should render the configured localized copy and leave the value untouched.",
  snippet: `const value = van.state<SelectOption<string> | null>(null);
const inputValue = van.state("zzz");

Select({
  options: [],
  value,
  inputValue,
  loadOptions: async () => [],
  loadingText: "Verifying inventory...",
  noOptionsText: "No matches returned",
});`,
  live: attachScenario("Empty state", "Zero results", emptySelect),
  output: [
    { label: "selection", value: () => emptyValue.val },
    { label: "query", value: () => emptyInput.val },
  ],
});

const errorCard = createScenarioCard({
  eyebrow: "Scenario 11",
  title: "Error state",
  description:
    "Rejected requests should surface an error message from the provided formatter.",
  snippet: `const value = van.state<SelectOption<string> | null>(null);
const inputValue = van.state("broken");

Select({
  options: [],
  value,
  inputValue,
  loadOptions: async () => {
    throw new Error("Remote search failed");
  },
  errorText: (message) => \`Remote search failed: \${message}\`,
});`,
  live: attachScenario("Error state", "Failing request", errorSelect),
  output: [
    { label: "selection", value: () => errorValue.val },
    { label: "query", value: () => errorInput.val },
  ],
});

const themeValue = van.state<SelectOption<string> | null>(
  option("aurora", "Aurora"),
);
const themeInput = van.state("");
const themeSelect = makeSelect({
  options: remoteOptions,
  value: themeValue,
  inputValue: themeInput,
  clearable: true,
  placeholder: "Custom themed select",
  themeClass: "theme-aurora",
  formatOptionLabel: (item: SelectOption<string>) =>
    span(
      { class: "theme-aurora__option" },
      span({ class: "theme-aurora__swatch" }, item.label[0]),
      span({ class: "theme-aurora__text" }, item.label),
    ),
  formatValueLabel: (item: SelectOption<string>) =>
    span(
      { class: "theme-aurora__value" },
      span({ class: "theme-aurora__swatch" }, item.label[0]),
      span({ class: "theme-aurora__text" }, item.label),
    ),
});

const themeCard = createScenarioCard({
  eyebrow: "Scenario 12",
  title: "Custom theme",
  description:
    "This panel uses obvious CSS variable overrides and a theme class to prove the component can be restyled without changing markup.",
  snippet: `Select({
  options: remoteOptions,
  value,
  inputValue,
  clearable: true,
  themeClass: "theme-aurora",
  formatOptionLabel: (item) => (
    <span>
      <span>{item.label[0]}</span>
      <span>{item.label}</span>
    </span>
  ),
});`,
  live: attachScenario("Custom theme", "Variable override demo", themeSelect),
  output: [
    { label: "selection", value: () => themeValue.val },
    { label: "query", value: () => themeInput.val },
  ],
});

const sections: DemoSection[] = [
  {
    description:
      "Single, multi, and grouped options. These are the baseline interaction shapes.",
    eyebrow: "Core",
    id: "core-behavior",
    items: [defaultThemeCard, multiCard, groupedCard],
    title: "Selection models",
  },
  {
    description:
      "Disabled, clearable, and custom theme states that prove the component stays controllable under different surface treatments.",
    eyebrow: "State",
    id: "control-states",
    items: [disabledCard, clearableCard, themeCard],
    title: "Control states",
  },
  {
    description:
      "Async search, loading, empty, and error cases, including the multi-select remote flow.",
    eyebrow: "Async",
    id: "async-states",
    items: [
      asyncCard,
      asyncMultiCard,
      creatableCard,
      loadingCard,
      emptyCard,
      errorCard,
    ],
    title: "Remote states",
  },
];

const demoNav = nav(
  { class: "demo-nav", "aria-label": "Demo sections" },
  sections.map((item) =>
    a({ class: "demo-nav__link", href: `#${item.id}` }, item.title),
  ),
);

const workspace = div(
  { class: "demo-workspace" },
  demoNav,
  div(
    { class: "demo-sections" },
    sections.map((item) => createSection(item)),
  ),
);

const footer = section(
  { class: "demo-footer" },
  span({ class: "demo-footer__eyebrow" }, "Docs"),
  p(
    { class: "demo-footer__copy" },
    "Use the theme switcher to confirm the tokens in light and dark mode. The scenarios above remain wired to real state, so every interaction is a live regression surface.",
  ),
);

const app = div({ class: "demo-shell" }, topbar, hero, workspace, footer);

const mountPoint = document.getElementById("app");
if (mountPoint) {
  mountPoint.replaceChildren(app);
}
