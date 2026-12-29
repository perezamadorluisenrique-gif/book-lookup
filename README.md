# Book Lookup

Type a title, pick the book by its cover, and get a note with the author, pages, ISBN, cover and summary filled in.

[![Install free](https://raw.githubusercontent.com/perezamadorluisenrique-gif/book-lookup/main/docs/install-free.svg)](https://obsidian.md/plugins?id=book-lookup)

![Typing Frankenstein lists books with their covers; picking one creates a note with its properties filled in, the cover and a summary](https://raw.githubusercontent.com/perezamadorluisenrique-gif/book-lookup/main/docs/cover.gif)

**Start here:** run **Create book note** and type a title, an author or an ISBN. There is no account or key to set up. Notes go to the folder you choose in the settings.

## Why this one

- **You see the covers while you choose**, so it is easy to tell editions apart. Type an ISBN and it finds that exact edition.
- **It respects what you wrote.** If the note exists it opens it instead of replacing it, and **Insert book metadata into this note** only fills in what is empty.
- **Keep the covers.** Save the images in your vault so they still show offline.
- **Used to Book Search?** Your templates and settings come over with one button. Templates here are only text: they never run code.
- **What it sends:** the words you search, to Open Library or Google Books, whichever you pick. Nothing else.

Free and open source, on desktop and mobile.

By the same author: [35 more free plugins](https://perezamadorluisenrique-gif.github.io/catalog/) and [a small shop](https://plugins.bolsterfy.com/obsidian-plugins?ref=readme-top-book-lookup).

## What it does

- **Create book note** opens a search window. Type a title, an author or an ISBN (10 or 13 digits, with or without hyphens). Each result shows a cover thumbnail, the title, the authors and the year. Pick one and the note is created in your book folder and opened.
- **Insert book metadata into this note** searches (starting from the note's name) and fills the properties of the note you are in. Properties that already have a value are never changed, unless you turn on "Overwrite existing properties". `Title` and `title` count as the same property.
- **Two providers.** [Open Library](https://openlibrary.org) is the default: no key, no quota. [Google Books](https://books.google.com) can be used without a key, but Google often refuses keyless requests ("quota exceeded"); a free API key in the settings avoids that.
- **ISBN search goes straight to the ISBN endpoint**, so it finds that edition rather than a list of guesses.
- **Cover images** can be saved in your vault (Settings, Covers). `{{localCoverImage}}` and the `cover` property then point to the file.
- **If the note exists, it is opened, not overwritten.**
- **Import settings from Book Search** copies its folder, file name format, template file, cover settings and "open the note" setting from `.obsidian/plugins/obsidian-book-search-plugin/data.json`. Its API key is not copied.

## Default note

Without a template file, a note looks like this (empty values are left out):

```markdown
---
title: "The Hobbit"
author:
  - "J.R.R. Tolkien"
publisher: "Houghton Mifflin"
publishDate: "1937"
totalPage: 366
isbn10: "0618260307"
isbn13: "9780618260300"
categories:
  - "Fantasy"
  - "Dragons"
cover: "https://covers.openlibrary.org/b/id/14627509-M.jpg"
link: "https://openlibrary.org/works/OL262758W"
---

# The Hobbit

![cover](https://covers.openlibrary.org/b/id/14627509-M.jpg)

In a hole in the ground there lived a hobbit. ...
```

## Templates

Set a **Template file** in the settings and write it with variables in double braces. The names are the ones Book Search uses, matched without regard to case. Unknown ones are removed.

| Variable | Value |
| --- | --- |
| `{{title}}` | Title |
| `{{subtitle}}` | Subtitle |
| `{{author}}` | Authors joined with ", " |
| `{{authors}}` | Authors joined with "," (as Book Search writes them) |
| `{{category}}` | Categories or subjects joined with ", " |
| `{{categories}}` | Categories or subjects joined with "," |
| `{{description}}` | Description as plain text |
| `{{publisher}}` | Publisher |
| `{{publishDate}}` | Publication date (a year for Open Library searches) |
| `{{totalPage}}` | Number of pages |
| `{{isbn10}}`, `{{isbn13}}` | ISBNs |
| `{{coverUrl}}` | Cover URL, medium size |
| `{{coverSmallUrl}}` | Cover URL, small size |
| `{{coverLargeUrl}}` | Cover URL, large size |
| `{{localCoverImage}}` | Path of the saved cover in your vault (empty unless "Save cover images" is on) |
| `{{link}}` | Page of the book on the provider |
| `{{DATE}}`, `{{DATE+1}}`, `{{DATE:YYYY-MM-DD}}` | Today, with an optional day offset and a [moment.js format](https://momentjs.com/docs/#/displaying/format/) |
| `{{date}}`, `{{time}}`, `{{date+1w:format}}` | Same, in the longer form Book Search accepts in template files (offset units `y q m w d h s`) |

The file name format takes the same variables, for example `{{title}} - {{author}}` (the default) or `{{title}} ({{publishDate}})`. Characters a file name cannot hold (`\ / : * ? " < > |` and also `# ^ [ ] . ,` and similar) are removed.

Not supported: Book Search's `<%= ... %>` inline scripts and its Naver provider. Book Lookup does not run code from templates.

## Settings

Search provider, Google Books API key and language, new note folder, file name format, template file, open the note after creating it, overwrite existing properties, save cover images and their folder, and the import button. They appear in Obsidian's settings search.

## Network use

Book Lookup talks to the network only when you search or create a note, and only to these hosts:

- `openlibrary.org` (search, ISBN lookup, book descriptions) and `covers.openlibrary.org` (cover images), when the provider is Open Library.
- `www.googleapis.com` (search and ISBN lookup) and `books.google.com` (cover images), when the provider is Google Books. Your API key, if you set one, is sent only here.

What you type in the search window is sent to the provider you chose. Cover thumbnails in the results list are loaded from the provider's servers; saved covers are downloaded once. There is no telemetry, no account and no other server. Requests are made with Obsidian's own `requestUrl`.

## More plugins by Siulved54

Free, like this one:

- **[Quick Translate](https://obsidian.md/plugins?id=quick-translate)**: Translate the selection or a whole note into another language with no account, keeping links, code and front matter untouched.
- **[URL Cards](https://obsidian.md/plugins?id=url-cards)**: Shows web addresses as cards with title, description and image, and reads existing cardlink blocks.
- **[Book Studio](https://obsidian.md/plugins?id=book-studio)**: Turn notes into a print-ready paperback PDF and an EPUB 3, entirely on your device.

[All 36 free plugins, with demos](https://perezamadorluisenrique-gif.github.io/catalog/)

### The shop

[![Visit the shop](https://raw.githubusercontent.com/perezamadorluisenrique-gif/book-lookup/main/docs/shop.svg)](https://plugins.bolsterfy.com/obsidian-plugins?ref=readme-book-lookup)

Book Lookup is free and complete: it has no paid version. The shop sells optional extras for some of my other plugins, one payment each, no subscription. [Book Studio Pro](https://plugins.bolsterfy.com/plugins/book-studio-pro?ref=readme-book-lookup) lays out a book ready to print, [Update Radar Pro](https://plugins.bolsterfy.com/plugins/update-radar-pro?ref=readme-book-lookup) takes your plugins back to a day that worked, and there are ready-made vaults for [a book](https://plugins.bolsterfy.com/plugins/kdp-book-vault?ref=readme-book-lookup) or [a thesis](https://plugins.bolsterfy.com/plugins/thesis-report-vault?ref=readme-book-lookup).

The settings tab ends with a short version of this list. It is fixed text: it loads nothing and sends nothing.

Follow new plugins and updates on X: [@luenpereza](https://x.com/luenpereza)

## Languages

**Interface languages:** English, 简体中文, 日本語, 한국어, Español, Deutsch, Français, Português (Brasil) and Русский, following Obsidian's language setting. A translation that reads wrong? [Open an issue](https://github.com/perezamadorluisenrique-gif/book-lookup/issues/new/choose) with the text and what it should say.

## Installation

In Obsidian, open **Settings → Community plugins → Browse** and search for "Book Lookup".
