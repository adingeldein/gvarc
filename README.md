# GVARC

Website for the Guadalupe Valley Amateur Radio Club, built with Jekyll 4.4.1 and Minimal Mistakes. The initial migration retains Foundation 5.5 components inside the existing content area.

Use Ruby 3.3 (the migration was tested with 3.3.14) and Bundler 2.5.23. The macOS system Ruby 2.6 is too old for these dependencies.

```sh
gem install bundler -v 2.5.23
bundle install
bundle exec jekyll build
bundle exec jekyll serve
```

Open <http://127.0.0.1:4000>. Restart Jekyll after changing `_config.yml`.

Navigation is in `_data/navigation.yml`. The `club` layout wraps legacy content in the theme's `single` layout. Foundation CSS is scoped under `.club-content`; its head metadata rules remain global because Foundation reads them for initialization. Legacy templates are retained in `_includes/legacy` for reference.

News still uses `jekyll-paginate`, five posts per page, and the existing `/news/page:num` URLs. Existing content uses root-relative URLs; subpath hosting needs a separate URL migration.

See [MIGRATION.md](MIGRATION.md) for baseline results, verification, and remaining limitations.
