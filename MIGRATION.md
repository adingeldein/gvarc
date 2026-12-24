# Minimal Mistakes migration

Feature branch: `feature/minimal-mistakes-migration`. Baseline revision: `ea1b96b` on `master`.

## Baseline and runtime

The unchanged site built successfully with Jekyll 4.4.1 before template changes. The baseline generated 55 HTML pages and is saved locally at `/private/tmp/gvarc-baseline`. Regenerate it from revision `ea1b96b` in a separate checkout when necessary.

Tested with Ruby 3.3.14 and Bundler 2.5.23. The macOS system Ruby 2.6 was too old, so this session used isolated tools and dependencies under `/private/tmp`. The lockfile supports macOS and Linux and retains existing dependency versions while adding theme dependencies.

## Theme and navigation

Uses the Minimal Mistakes gem (locked to 4.28.1) and required `jekyll-include-cache`, following the [official installation guidance](https://github.com/mmistakes/minimal-mistakes/blob/master/docs/_docs/01-quick-start-guide.md).

The `club` layout wraps original content in the theme's `single` layout. Legacy header, footer, and analytics includes are retained in `_includes/legacy` so they cannot shadow the theme. Foundation CSS is scoped to `.club-content`; its head metadata rules remain global for component initialization. Original image, document, CSS, and JavaScript assets remain unchanged.

Legacy jQuery and Foundation load before the theme bundle. Foundation keeps its original jQuery closure. The theme's lightbox handler is disabled on existing Foundation gallery links, and the content intro animation is disabled so its stacking context cannot trap gallery controls behind navigation.

Navigation remains driven by `_data/navigation.yml`. The local masthead shows all eight links and wraps on narrow screens, with no hamburger menu. Theme-generated duplicate page headers are hidden; existing content headings, browser titles, and SEO metadata remain available. Rouge replaces the old Pygments setting.

News retains five posts per page and `/news/page:num` URLs. Embedded calendar, solar data, USGS renderer, data-driven content, and the Google Analytics tracking ID are preserved.

## Photos and slideshow

The Photos page contains 49 images in this order:

1. Homepage Slideshow Photos — eight images.
2. 2014 Field Day — 31 images in their existing event sequence.
3. Miscellaneous Club Photos — ten images arranged by related activities.

Album entries, captions, order, and display crops are maintained in `_data/photos.json`. Seven graphics or generic illustrations are excluded from the gallery; original files remain available for older posts. Thumbnail duplicates are not separate entries. Images load lazily and link to original full-size files. Captions describe the scenes while retaining existing personal names and callsigns.

The homepage carousel renders from the shared slideshow album. Display crops hide baked-in black side padding without modifying source files or reconstructing photographic content. The slideshow has a black background, dark-backed controls, centered captions underneath, and a responsive photo stage capped at 280px. Its width follows the rendered solar widget; the responsive 640px fallback remains if that external image cannot load.

## Verification

Final validation covers 56 generated HTML pages, including the new Photos page. All 55 original paths remain; all legacy image, document, CSS, and JavaScript assets match the baseline byte for byte. Local link audits find no broken links. Development and production builds, `jekyll doctor`, and `git diff --check` pass.

The Chromium suite visits every page at 1440px and 390px, checks navigation and horizontal overflow, and exercises the slideshow, existing photo gallery, new lightbox, pagination, and USGS renderer. It checks all 49 gallery images load, thumbnail dimensions remain visible, captions sit below their photos, and all eight menu links remain visible from 320–1440px. It verifies slideshow membership and captions match the album and checks the slideshow width against a fixed solar-image fixture. There are no JavaScript exceptions.

Reproduce the checks:

```sh
bundle exec jekyll build --destination /private/tmp/gvarc-migrated --trace
python3 scripts/check-migration.py /private/tmp/gvarc-baseline /private/tmp/gvarc-migrated
bundle exec jekyll doctor
python3 -m http.server 4000 --bind 127.0.0.1 --directory /private/tmp/gvarc-migrated
```

With Playwright and Chromium installed, in another terminal:

```sh
node scripts/browser-check.cjs
```

`PLAYWRIGHT_MODULE` can point to an existing Playwright installation. `SITE_DIR` and `SITE_URL` override the default output directory and server URL. Browser screenshots are saved to `/private/tmp/gvarc-desktop.png` and `/private/tmp/gvarc-mobile.png`.

## Limits and follow-up

Foundation remains as a compatibility layer. Converting original markup to native theme components can happen separately. Existing root-relative content URLs require a separate migration for subpath hosting.

Browser tests block external requests, including analytics, fonts, and calendar/map embeds; solar and USGS responses use fixtures. Existing third-party URLs and markup are retained, but live availability and analytics delivery are not verified. Browser coverage is Chromium only.

The theme produces upstream Sass deprecation warnings; Liquid also warns about BigDecimal's future removal from default gems. Builds succeed with the tested Ruby 3.3 runtime. Production hosting and GitHub Pages build mode have not been verified. Nothing has been deployed.

The pre-existing untracked `.DS_Store` is not part of the migration. Temporary toolchains, dependencies, build outputs, and screenshots are local session artifacts, outside the repository.
