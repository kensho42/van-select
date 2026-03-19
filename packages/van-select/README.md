# van-select

`van-select` is a VanJS select component with a controlled `van.state` API, built in TypeScript and styled with CSS variables.

## Install

`van-select` has a peer dependency on `vanjs-core`, so install both packages in your app.

Using Bun:

```bash
bun add van-select vanjs-core
```

Using npm:

```bash
npm install van-select vanjs-core
```

## Styles

Import the library stylesheet once in your app entry:

```ts
import "van-select/styles.css";
```

## Usage

```ts
import van from "vanjs-core";
import { Select } from "van-select";
import "van-select/styles.css";

const options = [
  { value: "sprinter", label: "Mercedes Sprinter" },
  { value: "transit", label: "Ford Transit" },
  { value: "ducato", label: "Fiat Ducato" },
];

const value = van.state(null);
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

For the full API, demo scenarios, and development workflow, see the repository root [README.md](/Users/kren/Documents/van-select/README.md).
