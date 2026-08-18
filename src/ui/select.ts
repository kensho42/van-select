import type { State } from "vanjs-core";
import van from "vanjs-core";

import {
  applyOptionSelection,
  createAsyncRequestManager,
  type FlatOption,
  filterLocalOptions,
  flattenOptions,
  removeLastValue,
} from "../state/utils";
import type {
  MultiSelectValue,
  SelectAsyncState,
  SelectFormatLabel,
  SelectOption,
  SelectOptionFormatLabel,
  SelectOptionLabelContext,
  SelectProps,
  SelectValue,
  SingleSelectValue,
} from "../types";

const { button, div, input, span } = van.tags;

let nextId = 0;

const makeId = (prefix: string) => {
  nextId += 1;
  return `${prefix}-${nextId}`;
};

const normalizeChild = (value: Node | string) =>
  typeof value === "string" ? document.createTextNode(value) : value;

const isMultiValue = <TValue>(
  value: SelectValue<TValue>,
): value is MultiSelectValue<TValue> => Array.isArray(value);

const isSelected = <TValue>(
  selectedValue: SelectValue<TValue>,
  option: SelectOption<TValue>,
) =>
  isMultiValue(selectedValue)
    ? selectedValue.some((value) => Object.is(value.value, option.value))
    : Boolean(selectedValue && Object.is(selectedValue.value, option.value));

const formatValueNode = <TValue>(
  option: SelectOption<TValue>,
  formatter?: SelectFormatLabel<TValue>,
) => normalizeChild(formatter ? formatter(option) : option.label);

const formatOptionNode = <TValue>(
  option: SelectOption<TValue>,
  formatter?: SelectOptionFormatLabel<TValue>,
  context?: SelectOptionLabelContext,
) =>
  normalizeChild(
    formatter && context ? formatter(option, context) : option.label,
  );

const shouldShowCreateOptionByDefault = <TValue>(
  query: string,
  options: SelectOption<TValue>[],
) => {
  const normalizedQuery = query.trim().toLowerCase();
  return (
    normalizedQuery.length > 0 &&
    !options.some(
      (option) => option.label.trim().toLowerCase() === normalizedQuery,
    )
  );
};

const placeholderText = <TValue>(
  value: SelectValue<TValue>,
  multiple: boolean,
  inputValue: string,
  placeholder: string,
) => {
  if (inputValue) {
    return "";
  }

  if (multiple) {
    return isMultiValue(value) && value.length === 0 ? placeholder : "";
  }

  return value ? "" : placeholder;
};

const groupVisibleOptions = <TValue>(options: FlatOption<TValue>[]) => {
  const groups: Array<{
    groupLabel: string | null;
    options: FlatOption<TValue>[];
  }> = [];

  for (const option of options) {
    const lastGroup = groups.at(-1);
    if (lastGroup && lastGroup.groupLabel === option.groupLabel) {
      lastGroup.options.push(option);
      continue;
    }

    groups.push({
      groupLabel: option.groupLabel,
      options: [option],
    });
  }

  return groups;
};

const setMessage = (
  menu: HTMLDivElement,
  role: "alert" | "note" | "status",
  text: string,
  extraClass?: string,
) => {
  const message = div(
    {
      class: `van-select__message${extraClass ? ` ${extraClass}` : ""}`,
      role,
    },
    text,
  );
  menu.replaceChildren(message);
};

export const Select = <TValue>(props: SelectProps<TValue>): HTMLDivElement => {
  const multiple = Boolean(props.multiple);
  const selectionState = props.value as State<SelectValue<TValue>>;
  const inputState = props.inputValue ?? van.state("");
  const isOpen = van.state(false);
  const isFocused = van.state(false);
  const highlightIndex = van.state(-1);
  const asyncState = van.state<SelectAsyncState>(
    props.loadOptions ? "idle" : "success",
  );
  const asyncError = van.state<string | null>(null);
  const creationError = van.state<string | null>(null);
  const isCreating = van.state(false);
  const visibleOptions = van.state<FlatOption<TValue>[]>(
    props.loadOptions ? [] : filterLocalOptions(props.options, inputState.val),
  );
  let positionMenuFrame: number | null = null;
  let renderedOptionEntries: Array<{
    element: HTMLDivElement;
    index: number;
    highlighted: State<boolean>;
    option: SelectOption<TValue>;
    selected: State<boolean>;
  }> = [];
  let renderedCreateEntry: {
    element: HTMLDivElement;
    highlighted: State<boolean>;
    index: number;
  } | null = null;
  const menuId = makeId("van-select-menu");
  const listboxId = makeId("van-select-listbox");
  const requestManager = props.loadOptions
    ? createAsyncRequestManager<SelectOption<TValue>>({
        debounceMs: props.debounceMs ?? 150,
        loadOptions: props.loadOptions,
      })
    : null;

  const placeholder = props.placeholder ?? "Select...";
  const loadingText = props.loadingText ?? "Loading options...";
  const creatingText = props.creatingText ?? "Creating option...";
  const noOptionsText =
    props.noOptionsText ?? props.emptyText ?? "No options found";

  const applyRootClassName = () => {
    root.className = [
      "van-select",
      isOpen.val ? "van-select--open" : "",
      props.disabled ? "van-select--disabled" : "",
      props.themeClass ?? "",
    ]
      .filter(Boolean)
      .join(" ");
  };

  const refreshHighlight = () => {
    highlightIndex.val = -1;
  };

  const syncRenderedOptions = () => {
    for (const entry of renderedOptionEntries) {
      const selected = isSelected(selectionState.val, entry.option);
      const highlighted = highlightIndex.val === entry.index;

      entry.selected.val = selected;
      entry.highlighted.val = highlighted;
      entry.element.setAttribute("aria-selected", String(selected));
      entry.element.dataset.highlighted = String(highlighted);
      entry.element.dataset.selected = String(selected);
    }

    if (renderedCreateEntry) {
      const highlighted = highlightIndex.val === renderedCreateEntry.index;
      renderedCreateEntry.highlighted.val = highlighted;
      renderedCreateEntry.element.dataset.highlighted = String(highlighted);
    }

    const activeEntry =
      renderedOptionEntries.find((entry) => entry.index === highlightIndex.val)
        ?.element ??
      (renderedCreateEntry?.index === highlightIndex.val
        ? renderedCreateEntry.element
        : null);
    if (activeEntry) {
      inputElement.setAttribute("aria-activedescendant", activeEntry.id);
    } else {
      inputElement.removeAttribute("aria-activedescendant");
    }
  };

  const getVisibleOptionValues = () =>
    visibleOptions.val.map(({ option }) => option);

  const isCreateOptionVisible = () => {
    if (!props.onCreateOption || asyncState.val !== "success") {
      return false;
    }

    const query = inputState.val.trim();
    if (!query) {
      return false;
    }
    const predicate =
      props.isCreateOptionVisible ?? shouldShowCreateOptionByDefault;
    return predicate(query, getVisibleOptionValues());
  };

  const getMenuEntryCount = () =>
    visibleOptions.val.length + (isCreateOptionVisible() ? 1 : 0);

  const getNextMenuHighlightIndex = (direction: 1 | -1) => {
    const entryCount = getMenuEntryCount();
    if (entryCount === 0) {
      return -1;
    }

    let index = highlightIndex.val;
    for (let attempts = 0; attempts < entryCount; attempts += 1) {
      index = (index + direction + entryCount) % entryCount;
      const option = visibleOptions.val[index]?.option;
      if (!option?.disabled) {
        return index;
      }
    }

    return -1;
  };

  const applyLocalSearch = () => {
    visibleOptions.val = filterLocalOptions(props.options, inputState.val);
    asyncState.val = "success";
    asyncError.val = null;
    creationError.val = null;
    refreshHighlight();
  };

  const applyAsyncSearch = async () => {
    if (!requestManager || !isOpen.val) {
      return;
    }

    asyncState.val = "loading";
    asyncError.val = null;
    creationError.val = null;
    syncMenuDom();

    const result = await requestManager.request(inputState.val);
    if (!result.accepted) {
      return;
    }

    if (result.error) {
      visibleOptions.val = [];
      asyncState.val = "error";
      asyncError.val = result.error.message;
      highlightIndex.val = -1;
      syncMenuDom();
      return;
    }

    visibleOptions.val = flattenOptions(result.options);
    asyncState.val = "success";
    asyncError.val = null;
    refreshHighlight();
    syncMenuDom();
  };

  const syncOptions = () => {
    if (props.loadOptions) {
      void applyAsyncSearch();
      return;
    }

    applyLocalSearch();
  };

  const openMenu = () => {
    if (props.disabled || isOpen.val) {
      return;
    }

    isFocused.val = true;
    isOpen.val = true;
    props.onOpenChange?.(true);
    syncOptions();
    syncValueDom();
    syncMenuDom();
  };

  const closeMenu = () => {
    if (!isOpen.val) {
      return;
    }

    isOpen.val = false;
    props.onOpenChange?.(false);
    highlightIndex.val = -1;
    syncValueDom();
    syncMenuDom();
  };

  const clearInputAfterSelection = () => {
    const hadInput = Boolean(inputState.val);
    inputState.val = "";
    props.onSearch?.("");
    return hadInput;
  };

  const clearSelection = () => {
    selectionState.val = (multiple ? [] : null) as typeof selectionState.val;
    return clearInputAfterSelection();
  };

  const selectOption = (option: SelectOption<TValue>) => {
    if (option.disabled) {
      return;
    }

    selectionState.val = applyOptionSelection(
      selectionState.val,
      option,
      multiple,
    ) as typeof selectionState.val;

    if (!multiple) {
      clearInputAfterSelection();
      closeMenu();
      syncValueDom();
      syncRenderedOptions();
      return;
    }

    const hadInput = clearInputAfterSelection();
    if (hadInput) {
      syncOptions();
      syncMenuDom();
    }
    syncValueDom();
    syncRenderedOptions();
    positionMenu();
  };

  const createOption = async () => {
    const query = inputState.val.trim();
    if (!props.onCreateOption || isCreating.val || !isCreateOptionVisible()) {
      return;
    }

    isCreating.val = true;
    asyncError.val = null;
    syncValueDom();
    syncMenuDom();

    try {
      const option = await props.onCreateOption(query);
      isCreating.val = false;
      asyncState.val = "success";
      selectOption(option);
    } catch (error) {
      isCreating.val = false;
      asyncState.val = "success";
      creationError.val =
        error instanceof Error ? error.message : "Failed to create option";
      highlightIndex.val = -1;
      syncValueDom();
      syncMenuDom();
    }
  };

  const handleBackspace = () => {
    if (!multiple || inputState.val) {
      return;
    }

    const currentValue = selectionState.val;
    if (!isMultiValue(currentValue) || currentValue.length === 0) {
      return;
    }

    selectionState.val = removeLastValue(
      currentValue,
    ) as typeof selectionState.val;
    syncValueDom();
    syncRenderedOptions();
    positionMenu();
  };

  const root = div();
  const portal = div({
    class: "van-select__portal",
    hidden: true,
  });

  const valueContainer = div({ class: "van-select__value" });
  const selectedValueContainer = div();
  const indicators = div({ class: "van-select__indicators" });
  const menu = div({
    class: "van-select__menu",
    id: menuId,
    hidden: true,
  });
  const control = div(
    {
      class: "van-select__control",
      onmousedown: (event: MouseEvent) => {
        if (event.target instanceof HTMLInputElement) {
          return;
        }

        if (
          props.disabled ||
          (event.target instanceof HTMLElement &&
            Boolean(event.target.closest("button")))
        ) {
          return;
        }

        event.preventDefault();
      },
      onclick: (event: MouseEvent) => {
        if (event.target instanceof HTMLInputElement) {
          return;
        }

        if (
          props.disabled ||
          (event.target instanceof HTMLElement &&
            Boolean(event.target.closest("button")))
        ) {
          return;
        }

        openMenu();
        if (props.focusOnOpen ?? true) {
          inputElement.focus();
        }
      },
    },
    valueContainer,
    indicators,
  );

  const inputElement = input({
    "aria-autocomplete": "list",
    "aria-controls": listboxId,
    class: "van-select__input",
    autocomplete: props.autocomplete ?? "off",
    disabled: props.disabled ?? false,
    id: makeId("van-select-input"),
    onblur: () => {
      isFocused.val = false;
      syncValueDom();
      schedulePositionMenu();
    },
    onclick: () => {
      openMenu();
    },
    onfocus: () => {
      isFocused.val = true;
      openMenu();
    },
    onpointerdown: (event: PointerEvent) => {
      if (props.focusOnOpen === false && !isOpen.val) {
        event.preventDefault();
        openMenu();
      }
    },
    oninput: (event: Event) => {
      const target = event.target as HTMLInputElement;
      inputState.val = target.value;
      props.onSearch?.(target.value);
      openMenu();
      syncOptions();
      syncValueDom();
      syncMenuDom();
    },
    onkeydown: (event: KeyboardEvent) => {
      switch (event.key) {
        case "ArrowDown":
          event.preventDefault();
          openMenu();
          highlightIndex.val = getNextMenuHighlightIndex(1);
          syncRenderedOptions();
          break;
        case "ArrowUp":
          event.preventDefault();
          openMenu();
          highlightIndex.val = getNextMenuHighlightIndex(-1);
          syncRenderedOptions();
          break;
        case "Enter": {
          if (!isOpen.val) {
            return;
          }

          event.preventDefault();
          if (
            isCreateOptionVisible() &&
            highlightIndex.val === visibleOptions.val.length
          ) {
            void createOption();
            break;
          }

          const highlighted =
            highlightIndex.val >= 0
              ? visibleOptions.val[highlightIndex.val]?.option
              : inputState.val.trim()
                ? visibleOptions.val.find(({ option }) => !option.disabled)
                    ?.option
                : undefined;
          if (highlighted) {
            selectOption(highlighted);
          } else if (isCreateOptionVisible()) {
            void createOption();
          }
          break;
        }
        case "Escape":
          event.preventDefault();
          if (!multiple && selectionState.val) {
            clearSelection();
          }
          closeMenu();
          break;
        case "Backspace":
          handleBackspace();
          break;
        default:
          break;
      }
    },
    role: "combobox",
    type: "text",
  });

  van.add(valueContainer, selectedValueContainer, inputElement);

  const renderValue = () => {
    const currentValue = selectionState.val;
    const nodes: Node[] = [];

    if (multiple && isMultiValue(currentValue)) {
      const maxVisibleSelections =
        props.maxVisibleSelections ?? Number.POSITIVE_INFINITY;
      const visibleSelections = currentValue.slice(0, maxVisibleSelections);
      const hiddenSelectionCount = Math.max(
        0,
        currentValue.length - visibleSelections.length,
      );

      for (const option of visibleSelections) {
        const chip = span(
          { class: "van-select__chip" },
          formatValueNode(option, props.formatValueLabel),
          button(
            {
              "aria-label": `Remove ${option.label}`,
              class: "van-select__chip-remove",
              onclick: (event: MouseEvent) => {
                event.stopPropagation();
                selectionState.val = currentValue.filter(
                  (value) => !Object.is(value.value, option.value),
                ) as typeof selectionState.val;
                syncValueDom();
                syncRenderedOptions();
                positionMenu();
              },
              onmousedown: (event: MouseEvent) => {
                event.preventDefault();
                event.stopPropagation();
              },
              type: "button",
            },
            "×",
          ),
        );
        nodes.push(chip);
      }

      if (hiddenSelectionCount > 0) {
        nodes.push(
          span(
            {
              "aria-label": `${hiddenSelectionCount} more selected items`,
              class: "van-select__chip van-select__chip--summary",
            },
            `+${hiddenSelectionCount}`,
          ),
        );
      }
    } else if (!multiple && currentValue && !inputState.val) {
      nodes.push(
        span(
          { class: "van-select__single-value" },
          formatOptionNode(
            currentValue as SingleSelectValue<TValue> & SelectOption<TValue>,
            props.formatValueLabel,
          ),
        ),
      );
    }

    selectedValueContainer.replaceChildren(...nodes);
  };

  const renderIndicators = () => {
    const currentValue = selectionState.val;
    const hasValue = isMultiValue(currentValue)
      ? currentValue.length > 0
      : Boolean(currentValue);
    const nodes: Node[] = [];

    if (props.clearable && hasValue && !props.disabled) {
      nodes.push(
        button(
          {
            "aria-label": "Clear selection",
            class: "van-select__clear",
            onclick: (event: MouseEvent) => {
              event.stopPropagation();
              const hadInput = clearSelection();
              if (hadInput) {
                syncOptions();
                syncMenuDom();
              }
              syncValueDom();
              syncRenderedOptions();
              positionMenu();
            },
            onmousedown: (event: MouseEvent) => {
              event.preventDefault();
              event.stopPropagation();
            },
            type: "button",
          },
          "Clear",
        ),
      );
    }

    nodes.push(span({}, isOpen.val ? "▲" : "▼"));
    indicators.replaceChildren(...nodes);
  };

  const renderMenu = () => {
    if (!isOpen.val) {
      renderedOptionEntries = [];
      renderedCreateEntry = null;
      inputElement.removeAttribute("aria-activedescendant");
      menu.replaceChildren();
      return;
    }

    if (isCreating.val) {
      renderedOptionEntries = [];
      renderedCreateEntry = null;
      inputElement.removeAttribute("aria-activedescendant");
      setMessage(menu, "status", creatingText);
      return;
    }

    if (asyncState.val === "loading") {
      inputElement.removeAttribute("aria-activedescendant");
      setMessage(menu, "status", loadingText);
      return;
    }

    if (asyncState.val === "error") {
      inputElement.removeAttribute("aria-activedescendant");
      const formatter = props.errorText;
      const message =
        typeof formatter === "function"
          ? formatter(asyncError.val ?? "Failed to load options")
          : (formatter ?? asyncError.val ?? "Failed to load options");
      setMessage(menu, "alert", message, "van-select__message--error");
      return;
    }

    const showCreateOption = isCreateOptionVisible();
    if (visibleOptions.val.length === 0 && !showCreateOption) {
      renderedOptionEntries = [];
      renderedCreateEntry = null;
      inputElement.removeAttribute("aria-activedescendant");
      setMessage(menu, "note", noOptionsText);
      return;
    }

    const listbox = div({
      class: "van-select__listbox",
      id: listboxId,
      role: "listbox",
    });

    const entries: Array<{
      element: HTMLDivElement;
      index: number;
      highlighted: State<boolean>;
      option: SelectOption<TValue>;
      selected: State<boolean>;
    }> = [];

    for (const group of groupVisibleOptions(visibleOptions.val)) {
      if (group.groupLabel) {
        listbox.append(
          div({ class: "van-select__group-label" }, group.groupLabel),
        );
      }

      for (const item of group.options) {
        const index = visibleOptions.val.findIndex((option) =>
          Object.is(option.option.value, item.option.value),
        );
        const selected = van.state(isSelected(selectionState.val, item.option));
        const highlighted = van.state(highlightIndex.val === index);
        const optionElement = div(
          {
            "aria-selected": "false",
            class: "van-select__option",
            "data-disabled": String(Boolean(item.option.disabled)),
            "data-highlighted": "false",
            "data-selected": "false",
            id: makeId("van-select-option"),
            onclick: () => selectOption(item.option),
            onpointerdown: (event: PointerEvent) => {
              event.preventDefault();
              event.stopPropagation();
            },
            role: "option",
          },
          formatOptionNode(item.option, props.formatOptionLabel, {
            highlighted,
            multiple,
            selected,
          }),
        );
        entries.push({
          element: optionElement,
          index,
          option: item.option,
          highlighted,
          selected,
        });
        listbox.append(optionElement);
      }
    }

    renderedCreateEntry = null;
    if (showCreateOption) {
      const query = inputState.val.trim();
      const index = visibleOptions.val.length;
      const highlighted = van.state(highlightIndex.val === index);
      const createOptionElement = div(
        {
          "aria-selected": "false",
          class: "van-select__option van-select__option--create",
          "data-disabled": "false",
          "data-highlighted": "false",
          "data-selected": "false",
          id: makeId("van-select-create-option"),
          onclick: () => void createOption(),
          onpointerdown: (event: PointerEvent) => {
            event.preventDefault();
            event.stopPropagation();
          },
          role: "option",
        },
        normalizeChild(
          props.formatCreateOptionLabel
            ? props.formatCreateOptionLabel(query)
            : `Create “${query}”`,
        ),
      );
      renderedCreateEntry = {
        element: createOptionElement,
        highlighted,
        index,
      };
      listbox.append(createOptionElement);
    }

    renderedOptionEntries = entries;
    syncRenderedOptions();
    const menuNodes: Node[] = [];
    if (creationError.val) {
      const formatter = props.errorText;
      const message =
        typeof formatter === "function"
          ? formatter(creationError.val)
          : (formatter ?? creationError.val);
      menuNodes.push(
        div(
          {
            class: "van-select__message van-select__message--error",
            role: "alert",
          },
          message,
        ),
      );
    }
    menuNodes.push(listbox);
    menu.replaceChildren(...menuNodes);
  };

  van.add(portal, menu);
  van.add(root, control);

  const positionMenu = () => {
    if (!isOpen.val || !portal.isConnected || !root.isConnected) {
      return;
    }

    const controlRect = control.getBoundingClientRect();
    const viewportOffsetLeft = window.visualViewport?.offsetLeft ?? 0;
    const viewportOffsetTop = window.visualViewport?.offsetTop ?? 0;
    const rootStyles = window.getComputedStyle(root);
    const textColor = rootStyles.getPropertyValue("--van-select-text").trim();

    portal.style.left = "0px";
    portal.style.top = "0px";
    portal.style.width = "100vw";
    portal.style.height = "100vh";

    if (textColor) {
      menu.style.color = textColor;
    }
    menu.style.left = `${controlRect.left + viewportOffsetLeft}px`;
    menu.style.top = `${controlRect.bottom + viewportOffsetTop + 10}px`;
    menu.style.width = `${controlRect.width}px`;
  };

  const schedulePositionMenu = () => {
    if (!isOpen.val) {
      return;
    }

    if (positionMenuFrame !== null) {
      window.cancelAnimationFrame?.(positionMenuFrame);
      window.clearTimeout(positionMenuFrame);
    }

    const scheduleFrame =
      window.requestAnimationFrame ??
      ((callback: FrameRequestCallback) => window.setTimeout(callback, 16));

    positionMenuFrame = scheduleFrame(() => {
      positionMenuFrame = null;
      positionMenu();
    });
  };

  const updatePortalMount = () => {
    const shouldMount = isOpen.val;

    if (shouldMount) {
      if (!portal.isConnected) {
        document.body.append(portal);
      }
      return;
    }

    if (portal.isConnected) {
      portal.remove();
    }
  };

  const updatePortalVisibility = () => {
    const shouldMount = isOpen.val;
    portal.hidden = !shouldMount;
    menu.hidden = !shouldMount;
    if (shouldMount) {
      positionMenu();
    }
  };

  const syncValueDom = () => {
    inputElement.dataset.focusSuppressed = String(
      props.focusOnOpen === false && !isOpen.val,
    );
    inputElement.value = inputState.val;
    inputElement.disabled = Boolean(props.disabled);
    inputElement.readOnly = isCreating.val;
    inputElement.setAttribute("aria-busy", String(isCreating.val));
    inputElement.placeholder = placeholderText(
      selectionState.val,
      multiple,
      inputState.val,
      placeholder,
    );
    inputElement.setAttribute("aria-expanded", String(isOpen.val));
    renderValue();
    renderIndicators();
  };

  const syncMenuDom = () => {
    applyRootClassName();
    renderMenu();
    updatePortalMount();
    updatePortalVisibility();
  };

  van.derive(() => {
    selectionState.val;
    inputState.val;
    isOpen.val;
    syncValueDom();
  });

  const outsideClickHandler = (event: MouseEvent) => {
    const target = event.target as Node;
    if (!root.contains(target) && !menu.contains(target)) {
      closeMenu();
    }
  };

  document.addEventListener("mousedown", outsideClickHandler);
  document.addEventListener("scroll", positionMenu, true);
  window.addEventListener("resize", positionMenu);
  window.visualViewport?.addEventListener("resize", positionMenu);
  window.visualViewport?.addEventListener("scroll", positionMenu);

  if (!props.loadOptions) {
    applyLocalSearch();
  }

  syncValueDom();
  syncMenuDom();

  return root;
};
