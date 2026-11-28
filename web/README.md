# Web preview

A browser build of the app, used to check layouts at specific screen sizes
(for example the iPhone Duo's folded and unfolded displays) without a device.
It is a development tool, not a shipping target.

```sh
yarn web          # dev server, open http://localhost:8081
yarn web:export   # static build in dist-web/
```

How it works:

- `index.web.js` is the web entry. It runs `web/preload.js`, which loads the
  app fonts (`web/fonts.js`) and opens the bundled `assets/generated/arkham4.db`
  with sql.js before starting the normal app (`index.js`).
- `web/stubs/op-sqlite.js` stands in for `@op-engineering/op-sqlite`, backed by
  an in-memory sql.js database. `src/data/sqlite/bundledDatabase.web.ts` copies
  the bundled card tables into it on first launch.
- Native-only modules (Firebase, sign-in, keychain, Skia charts, ...) are swapped
  for no-op stubs by `metro.config.js` for the `web` platform only.
- `babel.config.js` adds block scoping for web only, since a few circular
  imports rely on Hermes treating `const` like `var`.

Network calls to the ArkhamCards API fail in the browser (CORS), so
everything runs off the bundled card data. Native builds are unaffected.

## iPhone Duo screen sizes

From Apple's specs (Sept 2026), assuming the @3x scale used by other recent iPhones:

| Display         | Pixels      | Points (@3x)        |
| --------------- | ----------- | ------------------- |
| Outer (folded)  | 1398 × 2034 | 466 × 678           |
| Inner (open)    | 2670 × 1878 | 890 × 626 landscape |
| Inner, rotated  | 1878 × 2670 | 626 × 890 portrait  |
