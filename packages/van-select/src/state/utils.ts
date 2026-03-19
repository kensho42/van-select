import type {
  SelectAsyncState,
  SelectOption,
  SelectOptionInput,
  SelectValue,
} from "../types";

export type FlatOption<TValue> = {
  groupLabel: string | null;
  option: SelectOption<TValue>;
};

export type AsyncRequestResult<TValue> = {
  accepted: boolean;
  error?: Error;
  options: TValue[];
};

export type AsyncRequestManager<TValue> = {
  cancel: () => void;
  request: (query: string) => Promise<AsyncRequestResult<TValue>>;
  status: () => SelectAsyncState;
};

export const isOptionGroup = <TValue>(
  option: SelectOptionInput<TValue>,
): option is { label: string; options: SelectOption<TValue>[] } =>
  "options" in option;

export const flattenOptions = <TValue>(
  options: SelectOptionInput<TValue>[],
): FlatOption<TValue>[] =>
  options.flatMap<FlatOption<TValue>>((option) =>
    isOptionGroup(option)
      ? option.options.map<FlatOption<TValue>>((child) => ({
          option: child,
          groupLabel: option.label,
        }))
      : [{ option, groupLabel: null }],
  );

export const filterLocalOptions = <TValue>(
  options: SelectOptionInput<TValue>[],
  query: string,
): FlatOption<TValue>[] => {
  const normalizedQuery = query.trim().toLowerCase();
  const flattened = flattenOptions(options);

  if (!normalizedQuery) {
    return flattened;
  }

  return flattened.filter(({ option }) =>
    option.label.toLowerCase().includes(normalizedQuery),
  );
};

const sameOption = <TValue>(
  left: SelectOption<TValue>,
  right: SelectOption<TValue>,
) => Object.is(left.value, right.value);

export const applyOptionSelection = <TValue>(
  currentValue: SelectValue<TValue>,
  nextOption: SelectOption<TValue>,
  multiple: boolean,
): SelectValue<TValue> => {
  if (!multiple) {
    return nextOption;
  }

  const values = Array.isArray(currentValue) ? currentValue : [];
  const alreadySelected = values.some((value) => sameOption(value, nextOption));

  if (alreadySelected) {
    return values.filter((value) => !sameOption(value, nextOption));
  }

  return [...values, nextOption];
};

export const removeLastValue = <TValue>(
  values: SelectOption<TValue>[],
): SelectOption<TValue>[] => values.slice(0, -1);

export const getNextHighlightIndex = <TValue>(
  options: FlatOption<TValue>[],
  currentIndex: number,
  direction: 1 | -1,
): number => {
  if (options.length === 0) {
    return -1;
  }

  let index = currentIndex;

  for (let attempts = 0; attempts < options.length; attempts += 1) {
    index = (index + direction + options.length) % options.length;
    if (!options[index]?.option.disabled) {
      return index;
    }
  }

  return -1;
};

export const createAsyncRequestManager = <TValue>({
  debounceMs,
  loadOptions,
}: {
  debounceMs: number;
  loadOptions: (query: string) => Promise<TValue[]>;
}): AsyncRequestManager<TValue> => {
  let currentRequest = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let requestStatus: SelectAsyncState = "idle";

  const cancel = () => {
    currentRequest += 1;
    requestStatus = "idle";
    clearTimeout(timer);
  };

  return {
    cancel,
    request: (query) =>
      new Promise((resolve) => {
        currentRequest += 1;
        const requestId = currentRequest;
        requestStatus = "loading";
        clearTimeout(timer);

        timer = setTimeout(async () => {
          try {
            const options = await loadOptions(query);
            const accepted = requestId === currentRequest;

            if (accepted) {
              requestStatus = "success";
            }

            resolve({ accepted, options });
          } catch (error) {
            const accepted = requestId === currentRequest;

            if (accepted) {
              requestStatus = "error";
            }

            resolve({
              accepted,
              error:
                error instanceof Error
                  ? error
                  : new Error("Failed to load options"),
              options: [],
            });
          }
        }, debounceMs);
      }),
    status: () => requestStatus,
  };
};
