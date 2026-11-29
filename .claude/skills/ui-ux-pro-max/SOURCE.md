# Source

Vendored from https://github.com/nextlevelbuilder/ui-ux-pro-max-skill (MIT, see LICENSE)
at commit 968fb3156775cd86f2b2be8652fa25971b9ecacd (v2.15.0), path `.claude/skills/ui-ux-pro-max/`.

Changes from upstream: removed `scripts/tests/` (developer test suite, not used at runtime).

Reviewed before adding: the scripts are standard-library Python that search the bundled
CSV files. They make no network calls and run no subprocesses. They only write files when
asked to with `--persist`, `--preview` or `--output-dir`.

Not included: the upstream plugin also bundles six sibling skills (brand, design,
design-system, slides, banner-design, ui-styling). Several of their scripts call
third-party image APIs with API keys or run `npx`/subprocess installers, so they were
left out.
