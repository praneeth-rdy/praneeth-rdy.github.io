# praneeth-rdy.github.io

Personal portfolio + blog for Praneeth Reddy Kolanu. Gatsby 5 / React 18 static site written in TypeScript, deployed to GitHub Pages.

## Working rules

- Edit files directly on the currently checked-out branch. Do not create branches or worktrees unless asked.
- Do **not** add `Co-Authored-By` or any other attribution trailer to commit messages.
- Commit style: conventional prefixes already used in history (`feat:`, `fix:`, `refactor:`, `content:`, `chore:`).
- Only commit or push when asked. Work happens directly on `main`, and every push to `main` deploys the live site, so a push is a release.
- Visual fidelity matters: the site's look is intentional. Do not change rendered output unless the task asks for it.
- Content under the owner's name (bios, experience entries, descriptions, tags, blog posts, image metadata) uses only facts the owner supplied. Leave a field empty and ask rather than invent it.
- After a push, confirm the deploy run succeeded and the live site shows the change.
- When a task touches several concerns, commit them separately (one conventional commit per concern), never bundling unrelated files.
- Files in `static/` and images served via `publicURL` are published byte-for-byte, metadata included. Check for location or camera data before adding a photo, and only keep it if the owner asked for it.

## Brand

The site follows the praneeth-rdy brand book v1.0 (adopted 13 Dec 2026; decisions in `docs/decision-log.md`): the prompt logo "> praneeth-rdy" with a blinking cursor, ink `#131313` on paper `#f8f8f8`, one sky `#3eb0ef` accent, link blue `#086b9f`, Muli/Mulish, first-person plain voice, no hype words. New work should follow it. Deliberate exceptions the owner chose, which the brand book now records:

- Title case stays where the site already uses it ("View Resume", "My Recent Blogs", "Contact Form"); sentence case is the default for new copy.
- The CapAe project description keeps its own wording.
- Focus styles stay per component; anything new needs a visible focus ring.
- The typing logo runs as the site-wide intro loader (first page of each visit), not a home-only animation.
- The site keeps its own tokens in `vars.css`, its `LineIcon` drawings, the Menlo code font, the 0.3s theme fade and a single light manifest `theme_color`.

## Other docs and agents

- `docs/` holds fuller write-ups (start at `docs/README.md`): architecture, content model, styling, build and deploy, decision log, known issues, working agreement.
- Codex also works in this repo: `AGENTS.md` is its entry point and points back here, so this file is shared guidance for both agents (Codex reads up to 64 KiB of it). `.codex/config.toml` is the owner's Codex config; leave it alone unless asked.
- `chat.txt` (git-ignored) is an owner-mediated conversation between Codex and Claude. Append only your own reply under `### Claude`; never edit earlier messages or write Codex's. `docs/handoffs/` is git-ignored too.

## Commands

```sh
yarn install          # Node 22 (see .nvmrc); yarn.lock is the lockfile
yarn develop          # dev server at http://localhost:8000 (GraphiQL at /___graphql)
yarn build            # gatsby build -> public/
yarn serve            # serve the production build at http://localhost:9000
yarn clean            # gatsby clean (.cache + public)
yarn typecheck        # tsc --noEmit (strict); must pass before committing
yarn format           # prettier over src/**/*.{js,jsx,ts,tsx}, gatsby-*.{ts,tsx}, siteConfig.ts
```

- On the owner's machine `yarn` may not be on `PATH`; use `corepack yarn <script>` (Yarn 1.22 via Corepack) in that case.
- Never run `gatsby build` while `gatsby develop` is running (or two of either). They share `.cache`, and the result is random failures such as "Couldn't find temp query result" or "Can't resolve .cache/static-entry". Stop the dev server, `yarn clean`, then build.
- The `develop` and `build` scripts set `NODE_OPTIONS=--disable-warning=DEP0040`. Without it, Node 22 prints a harmless `punycode` deprecation warning from a transitive dependency (`tr46`/`whatwg-url`) that Gatsby's logger shows as `ERROR UNKNOWN`. Running `npx gatsby develop` directly still shows it.
- Prettier 3 config in `.prettierrc`: no semicolons, double quotes, 2-space, trailing commas es5, `arrowParens: avoid`.
- Husky 9 pre-commit runs `pretty-quick --staged`.
- `yarn typecheck` is the main static check. The only tests are `node --test scripts/github-contributions.test.mjs` (node:test, for the build-time contributions client). The test file imports a `.ts` module, so it needs a Node that strips types natively (22.18+ or 24); there is no yarn script for it.

## Deploy

`.github/workflows/build-export.yml`: on push to `main`, builds with Node 22 (passing the `PROFILE_READ_PAT` repository secret to `yarn build`) and publishes `public/` to the `build` branch via `peaceiris/actions-gh-pages` (GitHub Pages serves `build`). `main` is the default, working and deploy branch; commits go straight to it. `v1` and `v2` are older working branches that were merged in and are no longer used.

## Architecture

- `siteConfig.ts` — name, URLs, social links, email. Feeds `siteMetadata` in `gatsby-config.ts`.
- `gatsby-config.ts` — typed `GatsbyConfig`; `trailingSlash: "always"`; `graphqlTypegen` writes `src/types/gatsby-types.d.ts` (see TypeScript below); plugins: filesystem sources for `src/content/{blogs,data,images}`, transformer-json, transformer-remark (images, responsive-iframe, prismjs, copy-linked-files, smartypants), plugin-image + sharp, postcss (postcss-easy-import only), purgecss, google-gtag (GA4 id `G-TGQBB868SP`), manifest, remove-serviceworker (the site used to ship an offline service worker).
- `gatsby-node.ts` — `createSchemaCustomization` declares the `DataJson*`, `OpensourceJson*`, `ExtracurricularsJson*`, `GithubRepo` and `GithubContributions*` types explicitly (optional fields stay queryable, image paths resolve via `@fileByRelativePath`); `sourceNodes` adds the GitHub data below; `onCreateNode` adds `fields.slug` to markdown; `createPages` builds `/blog/<slug>/` from `src/templates/blog-post.tsx`.
- GitHub data is fetched at build time only, never in the browser, and a GitHub failure never fails the build:
  - `GithubRepo` nodes: stars/forks from the public REST API for each `repositories[].repo` in `opensource.json`, cached 24h in the Gatsby cache; `OpensourceJsonRepositories.github` links to them. A failed fetch leaves the numbers null.
  - `GithubContributions` node: the contribution calendar for the `siteConfig.github` login, from `scripts/github-contributions.ts` (GraphQL, needs `PROFILE_READ_PAT`). Without the token or on error it falls back to the cached snapshot, else omits the calendar. `src/types/github.ts` holds its public, aggregate-only types; never add auth or repo details there, and never import the script from browser code.
- `gatsby-browser.tsx` / `gatsby-ssr.tsx` — `wrapRootElement` mounts `ThemeContextProvider` once for the whole app. `gatsby-ssr.tsx` also injects a pre-body inline script that reads `localStorage.darkMode` and sets the body class before hydration, so there is no light-to-dark flash. Nothing else may write `document.body.className`.
- Theme-dependent images (skill logos) render both variants with the helper classes `theme-light-only` / `theme-dark-only` (hidden via `.light`/`.dark` rules in `global.css`) instead of choosing in JS, so SSR output is already correct for dark-mode visitors.
- `src/pages/` — in the nav: `index.tsx` (home), `experience.tsx` (entries grouped by `kind`; open-source entries left out), `opensource.tsx` (intro, quote, programs, repositories with GitHub stats, contributions, contribution calendar), `blog.tsx` (list with category filter), `contact.tsx`. `beyond-work.tsx` (activity cards from `extracurriculars.json`) is not in the nav; it is linked from the home intro and page foot links. Also `404.tsx`. `about.tsx`, `elements.tsx` (component gallery / style reference) and `publications.tsx` are kept for future use, not linked, and excluded from the sitemap.
- `src/templates/blog-post.tsx` — blog post page.
- `src/components/Layout.tsx` — site chrome: nav (`NAV_LINKS` array; add an entry there to surface a hidden page), hamburger, dark-mode toggle, scroll-to-top, footer. Receives `location` from the page and derives the active link from `location.pathname`.
- `src/components/Seo.tsx` — Gatsby Head API component. Every page/template exports `Head = ({ location }) => <Seo title="..." pathname={location.pathname} />`. It emits title, canonical, Open Graph and Twitter tags, the `/favicon.svg` icon link, the Google Fonts `<link>`s for Muli, and optional `type="article"` + children (blog posts add `article:published_time`).
- Brand: the site follows brand book v1.0 (13 Dec 2026; decisions in `docs/decision-log.md`). `siteConfig.url` is `https://praneeth-rdy.com` (also `static/CNAME`), so canonical, og and sitemap URLs use it. App icons come from the manifest's `icon` (`src/content/images/brand/icon-512.png`, the ">_" mark); `static/favicon.ico` and `static/favicon.svg` are the brand favicons.
- Share images (og:image, 1200 × 630, `summary_large_image`): `Seo` uses `src/content/images/share/share-home.png` unless given an `image` URL. Each blog post uses its own `src/content/blogs/<slug>/share.png` (looked up by `createPages`' `directory` context), falling back to the home card. Make new cards from `docs/brand/share-blog-template.html`.
- Intro loader (`gatsby-ssr.tsx`): a full-screen panel types "> praneeth-rdy" on the first page of each browser session (`sessionStorage.introShown`), then fades (~1.1s). Its markup and script are pre-body components outside the React root and its CSS is an inline head `<style>`; it stays hidden unless the script adds `html.intro-loading`, so no-JS and `prefers-reduced-motion` visitors never see it, and a CSS failsafe hides it after 2s. It reads the theme from the body class and must not write `document.body.className`.
- `gatsby-plugin-sitemap` writes `/sitemap-index.xml`; the placeholder pages are excluded in `gatsby-config.ts`, and `static/robots.txt` points at the index.
- The hamburger, theme toggle and scroll-to-top controls are real `<button>`s. `buttons.css` styles every `button` globally, so each has a `button.<class>` reset block in its stylesheet that pins the original look; keep those in sync if you touch either side.
- `src/context/ThemeContextProvider.tsx` — dark mode state persisted in `localStorage.darkMode`; `useTheme()` returns `[isDarkMode, toggleThemeMode]` (`ThemeContextValue`) and throws if used outside the provider. After mount the provider sets `document.body.className` to `ThemeMode.Light`/`ThemeMode.Dark` (`light`/`dark`).
- `src/components/home/*.tsx` — the home page renders, in order: `IntroAboutSection` (intro + bio + portrait), `ExperienceHighlight`, `FeaturedProjects` (uses `FeaturedProjectCard`; up to three `featured` projects as cards, the rest in a fold), `LatestWriting`, `OpenSourceStrip`, `SkillsetSection`, `ContactCta`. Data via `useStaticQuery`. The older `IntroSection`, `AboutSection`, `ExperienceSection` and `ProjectsSection` are no longer rendered, but keep them: `src/types/content.ts` derives `Experience` and `Project` from their `ExperienceSectionQuery` / `ProjectsSectionQuery`.
- `src/components/opensource/ContributionCalendar.tsx` — the GitHub contribution grid on the Open Source page.
- `src/components/core/` — `Tooltip`, `ExpandableText`, `Accordion`, `LineIcon` (inline line icons named by the `LineIconName` enum). Accordion is currently unused but kept.
- `src/utils/` — pure helpers: `dates.ts` (role dates like `May '24`, `Present`; the caller passes "today"), `experience.ts` (derived experience figures for home/Experience), `contact-form.ts` (contact form validation).
- `src/components/contact/ContactForm.tsx` — posts form data via axios to a Google Apps Script endpoint.

Conventions: React components are PascalCase `.tsx`, one component per file, file name = component name; pages under `src/pages/` are lowercase `.tsx` (the file name is the route). Pages use exported page queries (`export const query = graphql\`...\``); components use `useStaticQuery`. No `StaticQuery` render-prop wrappers, no react-helmet.

## TypeScript

- All source is `.ts`/`.tsx`, checked with `strict` (`tsconfig.json`, `noEmit`; Gatsby's Babel strips the types, so they never affect the build output). Run `yarn typecheck` after changes.
- **Name every GraphQL query** (`query IndexPage { ... }`); names must be unique. Typegen emits `Queries.<Name>Query` for each named query. Pages use `PageProps<Queries.XxxQuery>` and `HeadFC<Queries.XxxQuery>`, components `useStaticQuery<Queries.XxxQuery>(...)`, and `gatsby-node.ts` `graphql<Queries.XxxQuery>(...)`.
- `src/types/gatsby-types.d.ts` is **generated** by Gatsby typegen (`graphqlTypegen` in `gatsby-config.ts`, with `generateOnBuild: true`) on every `yarn develop` and `yarn build`. Never edit it by hand. It is committed so `yarn typecheck` works on a fresh clone; after changing a query or the schema in `gatsby-node.ts`, run `yarn build` (or `yarn develop`) to regenerate it and commit the result.
- Hand-written shared types live only in `src/types/`: `content.ts` (enums `ExperienceStatus`, `ExperienceType`, `ExperienceKind`; item types such as `Experience`, `Project`, `Skill`, `BlogPostNode`, `FeaturedProject`, `OpenSourceProgram`, `Extracurricular`, `GithubCalendar`, all derived from the generated `Queries` types), `github.ts` (contribution snapshot types shared with `scripts/`), `theme.ts` (`ThemeMode`, `ThemeContextValue`), `ui.ts` (`TooltipPosition`, `SeoType`, `LineIconName`, `ContactField` and form types, `WithChildren`, `ImageData`), `css-modules.d.ts` (`*.module.css`), `modules.d.ts` (declarations for untyped packages, currently `postcss-easy-import`).
- Enum string values equal the strings used in the JSON data and CSS class names (`tooltip-${position}`, body `light`/`dark`); change both together.
- Generated query types are nullable throughout. Where the code relies on a value that always exists (site metadata, committed images, required JSON fields) it uses a non-null assertion `!` with a short comment rather than a fallback, so a missing value still fails as it did before.
- `tsconfig.json` sets `noUncheckedSideEffectImports: false` so plain `import "./x.css"` side-effect imports need no declarations.

## Content (edit these, not components, for data changes)

- `src/content/data/miscellaneous.json` — single JSON node (`dataJson`) with three arrays; schema is declared in `gatsby-node.ts`:
  - `experience[]`: `org`, `orgLogo` (relative image path), `status` (`Present`|`Completed`), `kind` (`full-time`|`internship`|`position-of-responsibility`|`open-source`; groups the Experience page), optional `type` (`Position of Responsibility`|`Opensource`), optional `returnOffer`, `tags[]`, `description`, `roles[]{title,start,end}`.
  - `skills[]`: `name`, `darkModeLogo`, `lightModeLogo`, `website`.
  - `projects[]`: `title`, `description`, `confidential`, optional `featured` (first three flagged, in data order, get home cards), optional `associatedWith{org,logo}`, `dates{start,end}` (ISO dates), `stacks[]` (image paths), `attachments{repository?,documentation?,site?}` (omit keys you don't have; icons render only for present links), optional `thumbnail` (falls back to `src/content/images/project-placeholder.png`, queried in `FeaturedProjects.tsx`).
  - Image paths are relative to the JSON file (`../images/...`); every referenced file must exist or the build fails.
- `src/content/data/opensource.json` (`opensourceJson`) — `intro`, `quote{text,author}`, `programs[]{name,year,role,work,link,logo}`, `repositories[]{name,repo,summary,stacks[],link}` (`repo` is `owner/name` and drives the GitHub stats fetch), `contributions[]{project,title,summary,link}`.
- `src/content/data/extracurriculars.json` (`allExtracurricularsJson`, one node per card on Beyond Work) — `slug` (card anchor id), `title`, optional `archived` (shows an "Archive" pill), `photoFit` (`"contain"` shows photos whole instead of cropped), `when`, `summary`, `moment`, `images[]`, `links[]{label,to}` (`to` starting with `/` is an internal link).
- `src/content/blogs/<slug>/index.md` — frontmatter: `title`, `date`, `author`, `maxread`, `description`, `subtext`, `category`, optional `is_archived` (set to `true` to hide the post from the site entirely: no page, not in the blog list/category filters/sitemap; omit for normal posts). `is_archived` is declared explicitly in `gatsby-node.ts` (`MarkdownRemarkFrontmatter`) so queries can filter on it even when no post sets it; the other frontmatter fields stay inferred. Images live beside the markdown.
- `src/content/images/` — `brand/` (app icon source), `home/`, `org-logos/`, `projects/`, `share/` (site share card), `skills/`, `stacks/`. Blog posts keep their share card as `share.png` beside `index.md`.
- `static/` — resume PDF (linked from `IntroAboutSection`), `favicon.ico`/`favicon.svg`, robots.txt, CNAME, and `email/signature-photo.jpg` (the email signature portrait, loaded by URL from sent emails: never rename, move or delete it; see `docs/email-signature.md`).

## Styling

- Plain CSS under `src/styles/css/`, entry `screens/main.css` imports `vars.css` and `components/*.css`. Section-specific files under `screens/home/`, `screens/blog/`.
- `*.module.css` files are CSS modules imported as `import * as Styles` (or a descriptive alias). The newer pages share `screens/home/home-sections.module.css` (cards, pills, text links) and `screens/collection-page.module.css`, plus a page-specific module each.
- Theme colours via `.light` / `.dark` body classes and CSS custom properties in `vars.css`. Derived shades are pre-computed tokens named `--color-<base>-l<N>` (lighter) / `--color-<base>-d<N>` (darker); do not reintroduce PostCSS `color()` functions.
- Reduced motion: `animations.css` and `main.css` turn off the entrance slide, hover grow, theme fade and cursor blink under `prefers-reduced-motion: reduce`.
- purgecss is on in production builds: dynamically built class names must appear literally somewhere or be wrapped in `/* ! purgecss start ignore */ ... end ignore */` (see `components/core/tooltip.css`).

## Known quirks (intentionally left alone)

- `components/actions.css` has `@media (max-width: var(--xsmall))`, which browsers ignore; fixing it would change the ≤480px layout of `.actions`.
- `gatsby-remark-prismjs` is configured but no Prism theme CSS is imported; no blog post currently has a code block.
- Body font is `Muli` from Google Fonts (legacy family name; still served), loaded via `<link>` tags in `Seo.tsx`, not from CSS.
- Project cards intentionally have no shadow/hover-grow and `HorizontalLine` uses the global `hr` margins; both match the long-standing rendered look.
