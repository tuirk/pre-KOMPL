# Decision: web saves get their kind from rules in a fixed order

**Status:** accepted (2026-12-22)  
**Builds on:** [kind-list-format-only.md](./kind-list-format-only.md) (the 21 values and their scope notes)

## What we did

A web save's kind comes from one pure function, `kindForWebSave` in `src/kind-rules.ts`. It reads only the save's canonical address and the page labels stored with the save. Ingest and `pre-kompl reclassify` both call it, so a re-sort always gives the kind ingest gave, and the re-sort needs no network.

The rules run in a fixed order, and the first sure answer wins:

1. **File type.** An image, video, audio or e-book file is that format. Archive, installer, disk-image and feed files are `other`.
2. **Known site.** Widely known platforms whose addresses name the format: DOI and preprint servers (`paper`), Hugging Face (`model`, `dataset`, Spaces as `tool`), code hosts (`repository`, `profile`), social and blog platforms, forums, video, podcast, image, book, course, documentation and document hosts, software stores, and news and reference publishers.
3. **The page's own label** (og:type, JSON-LD). Ingest stores the labels under `page_labels` in the save's `source_payload_json`: og:type and the JSON-LD `@type` values of the page's top-level nodes, its `@graph` and its `mainEntity` (other nested objects, such as an author or an image, are not read). Labels are matched in lower case, without a `schema.org` prefix, and the first row that matches wins:

   | Kind | JSON-LD types | og:type |
   | --- | --- | --- |
   | `paper` | ScholarlyArticle, MedicalScholarlyArticle, Thesis | |
   | `article` | NewsArticle and any type ending in NewsArticle | |
   | `blog-post` | BlogPosting | |
   | `forum-post` | DiscussionForumPosting, QAPage | |
   | `social-post` | SocialMediaPosting | |
   | `docs` | APIReference | |
   | `course` | Course | |
   | `dataset` | Dataset | |
   | `book` | Book, unless the page also says Product (a shop page) | `book` |
   | `audio` | PodcastEpisode, PodcastSeries, MusicRecording, MusicAlbum | `music.song`, `music.album` |
   | `video` | | `video.movie`, `video.episode`, `video.other` |
   | `tool` | SoftwareApplication, WebApplication, MobileApplication | |
   | `profile` | ProfilePage | `profile` |

   Silent labels: generic `Article` and og:type `article` (platform defaults that blogs and docs use too), `TechArticle`, `Report`, `LiveBlogPosting`, types that usually describe a part of the page (`WebPage`, `WebSite`, `Organization`, `Person`, `ImageObject`, `VideoObject`, `AudioObject`, `BreadcrumbList`, `Product`), and any other og:type. The step is also silent for a front page (judged by its address, step 5), a local or private-network host, and a save with no stored labels.
4. **Document file.** A PDF, office file or slide deck with no answer yet is `document`.
5. **Address shape.** A local or private-network host is `other`; a front page is `website`; then `/docs/` and docs hosts, courses, forums (including Discourse `/t/<slug>/<id>`), `/blog/<post>` and blog hosts, `/article/<x>`, `/video/<x>`, `/episode/<x>`, Mastodon-style `/@user`, and sign-in, pricing, download and app pages (`tool`).
6. **Nothing sure:** `webpage`.

## Why this order

- File type first, because a plain media file is that format wherever it is hosted. A document file is not a sure answer (a PDF can be a paper), so it waits for steps 2 and 3, and `document` is used only when no other format is known.
- Known sites before address shape, because a platform's address scheme is exact where a generic shape is a guess (`huggingface.co/<owner>/<name>` is a model; on another site it means nothing).
- The page's label sits before address shape, because a page that says what it is beats a guess from its address. It is after known site, because platform labels are often generic (every Medium post says `article`).
- A document file skips the address-shape step: a `/blog/` or `/docs/` folder in a file's path names the site section, not the file's format.
- `webpage` is the honest "not sure". `other` is kept for saves judged to fit no value: local and private-network hosts, and files that are none of the formats.
- A front page is `website` by the shape of its address, without reading the site.

## Precision over coverage

A rule that is not sure returns nothing, so the save falls to the next step and, in the end, to `webpage`. A sure-but-wrong kind is worse than `webpage`. Known sites list only widely known public platforms that any user may save from, never a host because one person's catalog holds it. Subdomains match only where the platform hands them to users (`name.medium.com`, `name.substack.com`) or mirrors itself (`en.wikipedia.org`), so a product's own `docs.` or `discuss.` site is not read as platform content.

Accepted misfiles:

- A `doi.org` address for a dataset or a book chapter is filed as `paper`.
- An `/episode/` path for a TV episode is filed as `audio`; an `/article/` path on a site that uses it for something else is filed as `article`.
- A two-letter single path segment (`/en`, `/uk`) is read as a locale, so the page is a front page (`website`).
- A product's docs or blog page whose JSON-LD says only SoftwareApplication is filed as `tool`, and a page labelled ProfilePage is `profile` even where its address says docs or blog: labels come before address shape.
- A page that wrongly labels itself ScholarlyArticle is filed as `paper`.
- A page labelled only `Article` keeps its address kind (often `webpage`), even when it is a blog post or a news story.
- A self-hosted Forem blog files as `forum-post`.
- A dead page's labels count like any other page's: the label step does not read the save's status, which keeps ingest and re-sort in agreement.

## What changed at ingest

The ingest-time kind from the page's og:type and JSON-LD is removed. It filed blog posts as `article` and tested `Article` before `ScholarlyArticle`, so papers never got `paper`. It also read data that is not stored, so a re-sort could not repeat it. FEATURE-003 brings labels back through step 3: each new web save stores them under `page_labels` (`{"og_type": null, "json_ld_types": []}` when the page was not read), and ingest passes that same object to the kind rules, so `reclassify` reads exactly what ingest read. Saves stored before this change have no `page_labels`, so they keep their address kind until they are ingested again.

## How existing catalogs move

The first `pre-kompl reclassify` after this change re-sorts every web save, so many move: `other` saves get a format, `website` or `webpage`, and `article` saves whose kind came only from the page's label get the kind the other rules give. They cannot get the label-derived kind back without a re-ingest. A second run changes nothing. Each changed row's search entry is refreshed.

`pre-kompl status` reports `website`, `webpage` and `other` together as "Format still unknown", next to the count of each kind. There is no target for that figure yet; it shows which way the rules move.

## What we did not do

- No kinds for YouTube, GitHub or X saves change; their pipelines set them.
- No schema, search index or address-canonicalization change. Save IDs stay the same.
- Unsupported protocols (`mailto:`, `javascript:`) and gists stay ingestion errors.
- Firecrawl rescue results carry no page labels, so a page read only through Firecrawl stores empty labels.
- Labels are not back-filled for saves already in a catalog, and other label sources (`citation_*` meta tags, microdata, RDFa) are not read.

## References

- PRD Amendment 2 Change 3, FR-1 (amended) and FR-32 (`.project/prd.md`)
- Decisions D-001 and D-008 (`.project/decisions.md`)
- `src/kind-rules.ts` (the rules), `src/sources/web.ts` (ingest), `src/reclassify.ts` (re-sort), `src/commands.ts` (`status`)
