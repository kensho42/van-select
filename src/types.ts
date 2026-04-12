import type { State } from "vanjs-core";

export type SelectAsyncState = "idle" | "loading" | "success" | "error";

export type SelectFormatLabel<TValue> = (
  option: SelectOption<TValue>,
) => Node | string;

export type SelectOptionLabelContext = {
  highlighted: State<boolean>;
  multiple: boolean;
  selected: State<boolean>;
};

export type SelectOptionFormatLabel<TValue> = (
  option: SelectOption<TValue>,
  context: SelectOptionLabelContext,
) => Node | string;

export type SelectOption<TValue> = {
  value: TValue;
  label: string;
  disabled?: boolean;
};

export type SelectOptionGroup<TValue> = {
  label: string;
  options: SelectOption<TValue>[];
};

export type SelectOptionInput<TValue> =
  | SelectOption<TValue>
  | SelectOptionGroup<TValue>;

export type SingleSelectValue<TValue> = SelectOption<TValue> | null;

export type MultiSelectValue<TValue> = SelectOption<TValue>[];

export type SelectValue<TValue> =
  | MultiSelectValue<TValue>
  | SingleSelectValue<TValue>;

type SelectCommonProps<TValue> = {
  clearable?: boolean;
  debounceMs?: number;
  disabled?: boolean;
  emptyText?: string;
  errorText?: string | ((message: string) => string);
  autocomplete?: string;
  formatOptionLabel?: SelectOptionFormatLabel<TValue>;
  formatValueLabel?: SelectFormatLabel<TValue>;
  inputValue?: State<string>;
  loadingText?: string;
  loadOptions?: (query: string) => Promise<SelectOption<TValue>[]>;
  maxVisibleSelections?: number;
  focusOnOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSearch?: (query: string) => void;
  options: SelectOptionInput<TValue>[];
  noOptionsText?: string;
  placeholder?: string;
  themeClass?: string;
};

export type SelectSingleProps<TValue> = SelectCommonProps<TValue> & {
  multiple?: false;
  value: State<SingleSelectValue<TValue>>;
};

export type SelectMultiProps<TValue> = SelectCommonProps<TValue> & {
  multiple: true;
  value: State<MultiSelectValue<TValue>>;
};

export type SelectProps<TValue> =
  | SelectSingleProps<TValue>
  | SelectMultiProps<TValue>;
