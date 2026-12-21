---
name: dev-log-suppression
description: Toggle the __DEV__ log-suppression block in index.js and the Logs menu item in the context menu. Use when index.js log suppression is commented out and the Logs Pressable block in components/TimersScreen/ContextMenu.js should be hidden or restored.
---

# Toggle the __DEV__ log suppression and the Logs menu item

Two known edit pairs in this repo:

1. `index.js`: the block

```js
if (!__DEV__) {
  console.log = function () {};
  console.warn = function () {};
  console.error = function () {};
  console.info = function () {};
}
```

is sometimes commented out (each line prefixed with `// `). Uncomment it when it should be active.

2. `components/TimersScreen/ContextMenu.js`: the `<Pressable>` block that navigates to `LogsScreen` (the item labeled `t("navigation.logs")`) is sometimes wrapped in a JSX block comment, e.g. `{/* <Pressable ...>...</Pressable> */}`. Wrap the whole block in a JSX comment when it should be hidden; restore it when the Logs item should be visible.

## Verify

- ESLint on `index.js` and `components/TimersScreen/ContextMenu.js`.
- en.json is unrelated here.
