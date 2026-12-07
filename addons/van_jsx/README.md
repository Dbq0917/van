# Quick Start

_Author: [cqh](https://github.com/cqh963852)_

## Stackblitz Demo

https://stackblitz.com/edit/vitejs-vite-zepzmw?embed=1&file=src%2Fmain.tsx

## Create a New Project

```
# yarn
yarn create vite my-van-jsx --template vanilla-ts
```

```
# yarn
yarn add vanjs-jsx vanjs-core
```

- Change tsconfig.json

  ```json
  {
    "compilerOptions": {
      "target": "ES2020",
      "useDefineForClassFields": true,
      "module": "ESNext",
      "lib": ["ES2020", "DOM", "DOM.Iterable"],
      "skipLibCheck": true,

      /* Bundler mode */
      "moduleResolution": "bundler",
      "allowImportingTsExtensions": true,
      "resolveJsonModule": true,
      "isolatedModules": true,
      "noEmit": true,

      /* Linting */
      "strict": true,
      "noUnusedLocals": true,
      "noUnusedParameters": true,
      "noFallthroughCasesInSwitch": true,

      /* For vanjs-jsx */
      "jsx": "react-jsx",
      "jsxImportSource": "vanjs-jsx"
    },
    "include": ["src"]
  }
  ```

### Add You Component

1.  main.ts -> main.tsx

    ```tsx
    import van from "vanjs-core";

    import Hello from "./Hello";

    van.add(document.getElementById("app")!, <Hello name={"your name"} />);
    ```

2.  change index.html

    ```html
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <link rel="icon" type="image/svg+xml" href="/vite.svg" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>vanjs-jsx</title>
      </head>
      <body>
        <div id="app"></div>
        <!-- change script src -->
        <script type="module" src="/src/main.tsx"></script>
      </body>
    </html>
    ```

3.  Write Your Component

    Hello.tsx

    ```tsx
    interface IProps {
      name: string;
    }

    const Hello = (props: IProps) => {
      const { name } = props;
      return <div>Hello {name}</div>;
    };

    export default Hello;
    ```

## Runtime contract

`vanjs-jsx` is a thin JSX front-end for VanJS core. Every host element is
created by core's tag factory (`van.tags[tag]`); the runtime only aligns the
JSX/React prop vocabulary before the call:

- Attribute names: `className` -> `class`, `htmlFor` -> `for`, `tabIndex` ->
  `tabindex` (other camelCase props are handled by core's DOM property
  descriptors).
- Event names: React-style `onClick` -> `onclick`, `onDoubleClick` ->
  `ondblclick` (the DOM `dblclick` event), and `onXxxCapture` listeners are
  registered in the capture phase.
- Styles: style objects are serialized to CSS text, including camelCase
  properties (`backgroundColor` -> `background-color`) and custom properties
  (`--brand-color`) preserved verbatim. Numeric lengths get a `px` unit unless
  the property is unitless.

Styles can be reactive and update in place without recreating the element:

```tsx
const theme = van.state({ color: "red", "--accent": "#f00" });
const color = van.state("blue");

<div style={theme} />                       // State<style object>
<div style={() => ({ color: color.val })} /> // derived style getter
```

On change only the `style` slot is rewritten by core's binding; the DOM node
identity is stable, so a controlled `<input>` does not lose focus or reset the
cursor. Reactive text children follow the VanJS idiom: pass the `State` itself
(`{count}`) or a getter (`{() => count.val}`); `{count.val}` is read once when
the component function runs.

`ref` accepts a VanJS state (`const ref = van.state<HTMLDivElement | null>(null)`)
or a callback. It is assigned only after the element's attributes and children
have all been attached:

```tsx
const boxRef = van.state<HTMLDivElement | null>(null);
<div ref={boxRef} className="box"><span>child</span></div>;
// boxRef.val is the fully assembled <div class="box">…</div>
```

The automatic runtime entries `vanjs-jsx/jsx-runtime` and
`vanjs-jsx/jsx-dev-runtime` export `jsx`, `jsxs`, `jsxDEV` and `Fragment`; the
package root additionally exports `createElement` (the classic factory, also
usable with `jsxFactory`), `createState` and the alignment helpers.

## Tests

The regression suite lives in `test/jsx-runtime.test.js` and runs on Node's
built-in test runner with `happy-dom` (also compatible with `bun test`):

```bash
npm install
npm test
```
