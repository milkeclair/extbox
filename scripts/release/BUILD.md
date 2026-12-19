# Build Extbox

On Ubuntu with Bun 1.5.0, run these commands from the extracted source root.

```sh
bun install --frozen-lockfile
bun run build
```

The unpacked Firefox extension is in `dist/`. Bun generates the feature
registry, builds the manifest, and bundles and minifies JavaScript and CSS.
