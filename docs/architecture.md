# Architecture

The site is generated ahead of time from React components, Markdown posts, three JSON data files and GitHub data fetched during the build, and published as static pages. There is no server-side code at runtime; a small client bundle adds interactivity such as the theme switch, folds and the contribution calendar.

## Stack

Gatsby 5.16, React 18.3, TypeScript (strict). Plain CSS plus CSS modules for the newer pages. Yarn 1, Node 22.

## Root files

| File                 | Role                                                                                                                                                                                                                                                                                               |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `siteConfig.ts`      | Name, short name, URLs, social links, email. Exported `as const`; feeds `siteMetadata`.                                                                                                                                                                                                            |
| `gatsby-config.ts`   | Typed `GatsbyConfig`. `trailingSlash: "always"`, `graphqlTypegen` (writes `src/types/gatsby-types.d.ts`, `generateOnBuild: true`), plugin list.                                                                                                                                                    |
| `gatsby-node.ts`     | `createSchemaCustomization` (explicit types for all three data files, the GitHub nodes and `MarkdownRemarkFrontmatter.is_archived`), `sourceNodes` (GitHub repo stats and contribution calendar), `onCreateNode` (adds `fields.slug` to markdown), `createPages` (one page per non-archived post). |
| `gatsby-browser.tsx` | `wrapRootElement` mounts `ThemeContextProvider` once.                                                                                                                                                                                                                                              |
| `gatsby-ssr.tsx`     | Same `wrapRootElement`, plus `onRenderBody` injecting the pre-hydration theme script and the intro loader (see Theming).                                                                                                                                                                           |
| `tsconfig.json`      | Strict, `jsx: react-jsx`, `noEmit`, `allowJs: false`, `noUncheckedSideEffectImports: false` (plain CSS imports need no declarations); includes `src`, root `gatsby-*.ts*`, `siteConfig.ts`, `src/types/gatsby-types.d.ts`.                                                                         |
| `.nvmrc`             | `22`.                                                                                                                                                                                                                                                                                              |

Plugins: three `gatsby-source-filesystem` sources (`src/content/blogs`, `src/content/data`, `src/content/images`), `gatsby-transformer-json`, `gatsby-transformer-remark` (images, responsive-iframe, prismjs, copy-linked-files, smartypants), `gatsby-plugin-image` with the sharp pair, `gatsby-plugin-postcss` (only `postcss-easy-import`), `gatsby-plugin-purgecss`, `gatsby-plugin-google-gtag`, `gatsby-plugin-manifest`, `gatsby-plugin-sitemap` (excludes the placeholder pages), `gatsby-plugin-remove-serviceworker`.

## Pages and templates

- `src/pages/index.tsx`: home. Composes, in order, `IntroAboutSection`, `ExperienceHighlight`, `FeaturedProjects`, `LatestWriting`, `OpenSourceStrip`, `SkillsetSection`, `ContactCta`. Its page query loads the square portrait (`home/about.jpg`).
- `src/pages/experience.tsx`: every `dataJson.experience` entry except `open-source` ones, grouped by `kind` (Full-time, Internships, Positions of responsibility) and sorted newest first by latest role end. Linked from the nav.
- `src/pages/opensource.tsx`: intro, quote, totals, programs, own repositories with star and fork counts, contributions (a dashed note while the list is empty) and `ContributionCalendar`, all from `opensourceJson` and the GitHub nodes. Linked from the nav.
- `src/pages/beyond-work.tsx`: one numbered card per `extracurricularsJson` node (photos, when, summary, moment, links; "Archive" pill for `archived`). Not in the nav; linked from the home intro and the foot of the Experience and Open Source pages.
- `src/pages/blog.tsx`: post list with category filter buttons derived from the posts; the query filters `is_archived: { ne: true }`.
- `src/pages/contact.tsx`: renders `ContactForm`.
- `src/pages/404.tsx`: styled with the theme's `.error-head` classes.
- `src/pages/about.tsx`, `elements.tsx`, `publications.tsx`: kept for future use, not linked from the nav, excluded from the sitemap. `elements.tsx` is a component and style gallery.
- `src/templates/blog-post.tsx`: post page. Its query also fetches the post folder's `share.png` (by the `directory` context from `createPages`) and passes it to `Seo` as the share image. `createPages` passes `slug`, `previous` and `next` in context; previous and next are not rendered yet.

Pages export page queries (`export const query = graphql\`...\``) and receive `data`and`location`. Components use `useStaticQuery`. There are no `StaticQuery` render-prop wrappers and no react-helmet.

## Components

- `src/components/Layout.tsx`: site frame. `NAV_LINKS` array (Home, Experience, Open Source, Blog, Contact; add an entry to surface a hidden page), hamburger `<button>` with `aria-expanded`, logo link, `ToggleButton`, `<main>` with children, scroll-to-top `<button>` shown after 400px, footer. The active link is derived from `location.pathname` with trailing slashes stripped. `navHeading` comes from its own static query.
- `src/components/Seo.tsx`: Head API component with props `title`, `description`, `keywords`, `pathname`, `type` (`SeoType.Website` or `Article`) and `children`. Emits `<html lang>`, the title in the `X | Praneeth Reddy` format, a canonical link built from `siteUrl` and the pathname, description, Open Graph and Twitter tags (`summary_large_image`, 1200 × 630) using the optional `image` prop or else `images/share/share-home.png` as the share image, keywords, the `/favicon.svg` icon link, Google Fonts preconnect and stylesheet links for Muli, then children. Every page and the template exports `Head = ({ location }) => <Seo ... pathname={location.pathname} />`; the post template adds `type="article"` and an `article:published_time` meta tag.
- `src/components/home/IntroAboutSection.tsx`: greeting, name, current role, short bio, buttons to the projects section and the resume (`static/19AE30030_Praneeth-Reddy-Kolanu_Resume.pdf`), social icons and email, a link to Beyond Work, beside a square portrait.
- `src/components/home/ExperienceHighlight.tsx`: one panel for the current organisation (its current role plus up to two earlier roles there, or its tags) and three summary figures computed with `src/utils/experience.ts` against the build time; links to `/experience/`.
- `src/components/home/FeaturedProjects.tsx` and `FeaturedProjectCard.tsx`: one large and two supporting cards for the first three projects flagged `featured`, then the rest in a native `<details>` fold; thumbnail with placeholder fallback, link per attachment present.
- `src/components/home/LatestWriting.tsx`: the two newest non-archived posts and a link to the blog.
- `src/components/home/OpenSourceStrip.tsx`: repositories from `opensourceJson` that have a `repo`, with star and fork counts when the GitHub fetch succeeded; links to `/opensource/`.
- `src/components/home/SkillsetSection.tsx`: one card per skill with both logo variants rendered.
- `src/components/home/ContactCta.tsx`: closing call to action linking to the contact page.
- `src/components/home/IntroSection.tsx`, `AboutSection.tsx`, `ExperienceSection.tsx`, `ProjectsSection.tsx`: the pre-redesign home sections. No page renders them, but they stay because `src/types/content.ts` derives `Experience` and `Project` from their queries.
- `src/components/opensource/ContributionCalendar.tsx`: GitHub-style contribution grid with month labels; hover or keyboard focus shows a day's count; scrolls to the latest weeks on narrow screens.
- `src/components/blog/BlogItem.tsx`: list card (category, title, date, read time, description).
- `src/components/contact/ContactForm.tsx`: name, email, mobile, subject, message; posts with axios to the Google Apps Script endpoint in `siteConfig.contactFormEndpoint`, as a URL-encoded body with `requestType=POST` and `formData`, a JSON string with the keys `name`, `email`, `mobile`, `subject`, `message` and `timestamp` (the script lowercases the sheet's column headers, Name, Email, Mobile, Subject, Message, Timestamp, before matching); it shows a success line only when the response has `success: true`. The form validates on blur and on submit with inline messages under each field (rules in `src/utils/contact-form.ts`) and only sends when every field passes.
- `src/components/core/Tooltip.tsx` (hover, focus and Escape; `aria-describedby`; `TooltipPosition` enum), `ExpandableText.tsx` (character-limit fold with read more and read less), `LineIcon.tsx` (decorative stroke icons by `LineIconName`, hidden from assistive technology), `Accordion.tsx` (unused, kept for reuse).
- `src/components/HorizontalLine.tsx`, `ToggleButton.tsx` (a `<button>` with `aria-pressed` and a label; shows a moon in light mode and a sun in dark mode, the mode it switches to).
- `src/utils/`: pure helpers. `dates.ts` parses role dates such as `May '24` and `Present` (the caller passes today); `experience.ts` derives the home figures and Experience page ordering; `contact-form.ts` holds the form's validation rules.

## Theming

- `src/context/ThemeContextProvider.tsx` holds `isDarkMode`, reads `localStorage.darkMode` on mount, exposes `useTheme()` returning `ThemeContextValue` (`[boolean, () => void]`) and throws outside the provider. After mount it sets `document.body.className` to `ThemeMode.Light` or `ThemeMode.Dark` (`light` or `dark`). Nothing else writes the body class.
- `gatsby-ssr.tsx` injects an inline script before the body content that reads the same storage key and sets the body class before React runs, so dark-mode visitors never see a light flash.
- The same `onRenderBody` adds the intro loader: a `#intro-loader` panel and script as pre-body components (outside the React root, so hydration never sees them) and its CSS as an inline head `<style>` (applies before any stylesheet; untouched by purgecss). On the first page of a browser session the script sets `sessionStorage.introShown`, adds `intro-loading` to `<html>`, waits up to 300 ms for Muli, types "praneeth-rdy" after the "> " at 45 ms a letter, holds 250 ms, fades over 250 ms and removes the panel. A hidden copy of the full handle reserves its width so the text types in place. With `prefers-reduced-motion: reduce`, without JavaScript or storage, or on later pages, the panel is never shown; a CSS animation hides it after 2 s if the script stops. Colours follow the body theme class (`html.intro-loading body.dark #intro-loader`).
- Theme-dependent images (skill logos) are rendered twice with the classes `theme-light-only` and `theme-dark-only`; `global.css` hides the inactive one under `.light` and `.dark`. The server HTML is correct for both themes and no image swaps after hydration.
- Initial React state is light to match the server render; the stored value is applied in an effect.

## Data flow

1. `gatsby-source-filesystem` creates `File` nodes for data, images and blogs.
2. `gatsby-transformer-json` turns `src/content/data/miscellaneous.json` into one `DataJson` node (type name from the folder), `opensource.json` into one `OpensourceJson` node and `extracurriculars.json` (an array) into one `ExtracurricularsJson` node per entry. `gatsby-transformer-remark` turns each `index.md` into a `MarkdownRemark` node.
3. `createSchemaCustomization` declares the `DataJson*`, `OpensourceJson*` and `ExtracurricularsJson*` types, `GithubRepo`, `GithubContributions*` and `MarkdownRemarkFrontmatter { is_archived: Boolean }`. Image path fields use `@fileByRelativePath`. Optional fields stay queryable even when no entry sets them; without this, inference drops a field no entry uses and the query fails.
4. `sourceNodes` adds GitHub data; none of it is fetched in the browser, and a GitHub failure never fails the build. For each `repositories[].repo` in `opensource.json` it creates a `GithubRepo` node with stars and forks from the public REST API (8 s timeout, cached 24 h in the Gatsby cache; null on failure); `OpensourceJsonRepositories.github` links to it by `repo`. It also creates one `GithubContributions` node for the `siteConfig.github` login from `scripts/github-contributions.ts`, which calls the GraphQL API with the `PROFILE_READ_PAT` secret, validates the response and caches it 24 h. Without the token, or on any error, the previous cached snapshot is used, else the calendar is omitted. `scripts/github-contributions.test.mjs` covers it (`node --test`).
5. `onCreateNode` adds `fields.slug` from the folder name.
6. `createPages` queries non-archived posts sorted by date descending and creates `/blog/<slug>/` with the template.
7. The blog list query applies the same `is_archived` filter, so archived posts leave the list, the category buttons and the sitemap together.

## TypeScript

- The build strips types; `tsc --noEmit` (`yarn typecheck`) is the only type check and must pass.
- Every GraphQL query is named; typegen emits `Queries.<Name>Query` into `src/types/gatsby-types.d.ts` on each build or develop run. The file is committed. After changing a query or the schema, rebuild and commit the regenerated file.
- `src/types/content.ts`: enums `ExperienceStatus` (`Present`, `Completed`), `ExperienceType` (`Position of Responsibility`, `Opensource`) and `ExperienceKind` (`full-time`, `internship`, `position-of-responsibility`, `open-source`); item types derived from the generated query types (`Experience`, `ExperienceRole`, `Project`, `Skill`, `BlogPostNode`, `HighlightExperience`, `FeaturedProject`, `LatestWritingPost`, `OpenSourceRepository`, `ExperiencePageEntry`, `OpenSourceProgram`, `OpenSourceWorkItem`, `OpenSourceContribution`, `Extracurricular`, `GithubCalendar`).
- `src/types/github.ts`: public, aggregate-only contribution snapshot types shared by the build script and the site; never add authentication or repository details.
- `src/types/theme.ts`: `ThemeMode` enum, `ThemeContextValue`.
- `src/types/ui.ts`: `TooltipPosition`, `SeoType`, `LineIconName` and `ContactField` enums, `ContactFormValues`, `ContactFormErrors`, `WithChildren`, `ImageData` (alias of `IGatsbyImageData`).
- `src/types/css-modules.d.ts` and `src/types/modules.d.ts` (declaration for `postcss-easy-import`).
- Non-null assertions are allowed only where the previous JavaScript would already have thrown on a missing value, each with a comment; elsewhere `?? undefined` keeps React's attribute-dropping behaviour.
- TypeScript resolved to 7.0.2; it works and does not affect output. Pin `^5` if editor tooling needs it.
