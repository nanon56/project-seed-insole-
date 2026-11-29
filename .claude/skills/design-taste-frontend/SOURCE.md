# Source

tasteskill v2.5.0 from https://github.com/Leonxlnx/taste-skill (MIT, see LICENSE), tag `v2.5.0`,
commit 822e0b9d872e10deb931afad2c6c2bd943cf4c7b, path `skills/taste-skill/`. It is the design
skill that TasteCode (https://github.com/Leonxlnx/tastecode) bundles.

Included: `SKILL.md`, `references/*.md`, `library/palettes.json`, `library/type.json`. All are text
or JSON data.

Changes from upstream: `SKILL.md` has a new frontmatter description and a new first section,
"In this project: rules only, applied to the insole app". The rest of its text is unchanged.

Left out on purpose: the `assets/` kit (about 40 MB of HTML, JS, CSS, photos and icons) and
`scripts/`. The scripts launch a headless Chrome browser, run a local HTTP server, and download
photographs and icons from the internet (Unsplash, Wikimedia and others).
