# Salita

A static bilingual Bible reader for the King James Version and Ang Dating Biblia (1905).

## Features

- Read chapter-by-chapter with book and chapter selectors.
- Display KJV and Tagalog side by side, or show one translation at a time.
- Search both translations and jump to references such as `John 3:16`.
- Share a chapter using its URL fragment, for example `#Genesis-1`.
- Bookmark verses and apply a soft color highlight while reading.
- Review bookmarked verses on their own page and jump back into a chapter.
- Switch the app interface between Filipino and English.
- Adjust the reading theme, text size, and text width, with chapter reading progress.
- Keep meeting/session notes in a private notebook stored in the browser on the current device.
- Show Ang Dating Biblia verse text automatically in the note preview for references such as `Genesis 1:1` or `Psalm 23:1-3`.

## Sources

- KJV text: [Project Gutenberg, eBook 10](https://www.gutenberg.org/ebooks/10), public domain in the USA.
- Ang Dating Biblia (1905): [CrossWire TagAngBiblia](https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=TagAngBiblia), listed as public domain. Text supplied through the [GetBible API](https://api.getbible.net/v2/tagalog.json).

The bundled Bible data contains 66 books, 1,189 chapters, and 31,102 aligned verses. The verse text is kept as supplied by the sources. The web app does not translate or rewrite the verses.

## Notebook privacy

Notebook notes, bookmarks, and highlights are saved in browser local storage on the device where they are written. They are not uploaded to the GitHub repository or synced to another device. Clearing browser site data can remove them, so export or back up anything important separately.

## Deploy

This is a static site. Import the GitHub repository into Vercel with the project root set to this directory. No build command or environment variables are required. Vercel serves `index.html`, `app.js`, `styles.css`, and `public/bible.json` directly.

## Local preview

Serve the project directory with any static HTTP server. For example, from the project folder, run `npx serve .` and open the local URL it prints.

