# StackBlitz launcher dependency

The launcher uses the official `@stackblitz/sdk` package, pinned to **1.11.1**,
under its MIT license. It implements StackBlitz's documented `openProject`
protocol instead of relying on the GitHub importer. This is demo-launch tooling;
the Vue editor does not import it, and no GoTipe runtime dependency changes.

- Upstream: https://github.com/stackblitz/sdk
- Package: https://registry.npmjs.org/@stackblitz/sdk/1.11.1
- Documentation: https://developer.stackblitz.com/platform/api/javascript-sdk

The build copies the installed ESM bundle and its complete `LICENSE.md` without
modification into `dist/stackblitz/`. The generated `manifest.json` records their
SHA-256 hashes, the npm tarball integrity and the exact source-file map. The SDK
and file map are served from this example's own origin. Neither is requested
until the visitor clicks the launch button; opening the launcher alone does not
contact StackBlitz.

Generated StackBlitz projects are temporary until a user forks or saves them in
their own account. The stable entry point is this repository's hosted launcher,
not an unsaved StackBlitz session URL.
