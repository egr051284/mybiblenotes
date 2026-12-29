import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { getFirestore, collection, doc, getDocs, getDoc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const bookSelect = document.querySelector("#book-select");
const chapterSelect = document.querySelector("#chapter-select");
const passageTitle = document.querySelector("#passage-title");
const testamentLabel = document.querySelector("#testament-label");
const versesElement = document.querySelector("#verses");
const verseCount = document.querySelector("#verse-count");
const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const mobileSearchToggle = document.querySelector("#mobile-search-toggle");
const searchResults = document.querySelector("#search-results");
const translationHeadings = document.querySelector("#translation-headings");

let books = [];
let bookIndex = 0;
let chapterIndex = 0;
let view = window.matchMedia("(max-width: 760px)").matches ? "kjv" : "both";
let searchTimer = null;
let sessions = [];
let activeSessionId = null;
let saveTimer = null;
let markups = { bookmarks: [], highlights: {} };
let language = localStorage.getItem("salita-language-v1") || "fil";
let currentUser = null;
let cloudSaveTimer = null;
let readerPreferences = { theme: "classic", fontSize: 15, width: "wide" };

const uiText = {
  fil: {
    navBible: "Bibliya", navBookmarks: "Mga bookmark", navNotes: "Aking notebook", languageLabel: "WIKA",
    musicEyebrow: "PAMPABALANG TUNOG", musicTitle: "Mahinang instrumental", musicDescription: "Orihinal at banayad na himig para sa pagbabasa. Hindi ito awtomatikong tutugtog.", musicPlay: "Patugtugin", musicPause: "Ihinto", musicReady: "Naka-off · pindutin para tumugtog", musicPlaying: "Tumutugtog nang mahina", musicVolume: "LAKAS", musicVolumeTitle: "Ayusin ang lakas ng musika", musicUnavailable: "Hindi suportado ang audio sa browser na ito", musicError: "Hindi maumpisahan ang audio",
    readerEyebrow: "BIBLIYA · BIBLE READER", heroTitle: "Basahin nang magkasabay.",
    heroDescription: "Ihambing ang King James Version at Ang Dating Biblia, verse by verse.",
    bookLabel: "AKLAT", chapterLabel: "KABANATA", viewBoth: "Magkatabi", viewKjv: "KJV", viewTagalog: "Tagalog",
    viewBothTitle: "Ipakita ang dalawang salin", viewKjvTitle: "King James Version lang", viewTagalogTitle: "Ang Dating Biblia lang",
    readingSettings: "Ayos ng basa", pageTheme: "KULAY NG PAHINA", themeClassic: "Klasiko", themePaper: "Papel", themeGarden: "Luntian", themeNight: "Gabi",
    fontSize: "LAKI NG LETRA", readingWidth: "LAPAD NG TEKSTO", widthWide: "Maluwag", widthNarrow: "Makitid", readingProgress: "PAG-UNLAD SA KABANATA",
    searchPlaceholder: "Maghanap ng salita o talata…", searchHint: "Puwede rin ang “John 3:16”", searchButton: "Hanapin",
    verseNumbering: "Ang mga talata ay ipinapakita ayon sa verse numbering ng source text.",
    mcgiPreviewEyebrow: "KONEKTADONG WEBSITE", mcgiPreviewTitle: "MCGI.org", mcgiPreviewDescription: "Tingnan ang opisyal na website ng Members Church of God International.", mcgiOpen: "Buksan sa bagong tab", mcgiOfficialSite: "OPISYAL NA WEBSITE", mcgiPreviewHeadline: "Celebrating 43 Years in Service to God and Humanity.", mcgiPreviewTopics: "Digital Bible · MCGI Channel · Charity works", mcgiExplore: "Tingnan ang MCGI.org",
    mcgiPreviewEyebrow: "CONNECTED WEBSITE", mcgiPreviewTitle: "MCGI.org", mcgiPreviewDescription: "Visit the official Members Church of God International website.", mcgiOpen: "Open in new tab", mcgiOfficialSite: "OFFICIAL WEBSITE", mcgiPreviewHeadline: "Celebrating 43 Years in Service to God and Humanity.", mcgiPreviewTopics: "Digital Bible · MCGI Channel · Charity works", mcgiExplore: "Explore MCGI.org",
    notesEyebrow: "PERSONAL NA TALÂ · MEETING NOTES", notesTitle: "Aking notebook.",
    notesDescription: "Itala ang mga paksa, aral, at talatang nabanggit sa session.", sessionsTitle: "Mga session",
    newNote: "+ Bagong note", searchNotesLabel: "HANAPIN SA MGA NOTE", searchNotesPlaceholder: "Pamagat o laman…",
    emptyNotesTitle: "Simulan ang iyong tala", emptyNotesDescription: "Pumili ng session o gumawa ng bagong note. Isulat ang reference gaya ng Genesis 1:1 para makita rito ang talata mula sa Ang Dating Biblia.",
    emptyNewNote: "+ Gumawa ng session note", noteTitlePlaceholder: "Pamagat ng session", deleteNote: "Burahin",
    dateLabel: "PETSA", noteBodyLabel: "MGA TALA",
    noteBodyPlaceholder: "Isulat ang mga napag-usapan…\n\nHalimbawa:\nGenesis 1:1 — aral tungkol sa pasimula ng lahat ng bagay.",
    versePreviewTitle: "Mga talatang nakita sa note", versePreviewSubtitle: "Live preview · Ang Dating Biblia",
    storageNotice: "Pribado sa account mo · awtomatikong sine-save sa cloud",
    authChecking: "Sinusuri ang Google sign-in…", authTitle: "Magpatuloy sa iyong notebook.", authDescription: "Mag-sign in gamit ang Google para ma-access at ma-save nang pribado ang iyong mga tala.", authGoogle: "Magpatuloy gamit ang Google", authSigningIn: "Binubuksan ang Google sign-in…", authError: "Hindi makapag-sign in. Subukan muli.", authCloudError: "Hindi ma-access ang mga tala. Suriin ang internet connection at subukan muli.", authSignOut: "Mag-sign out",
    bookmarksEyebrow: "AKLATAN · MGA NAKA-IPIT NA TALATA", bookmarksTitle: "Mga bookmark.",
    bookmarksDescription: "Madaling balikan ang mga talatang minarkahan mo habang nagbabasa.",
    translationsLabel: "Mga salin:", footerNote: "Public-domain text editions. Ginawa para sa personal na pagbabasa at paghahambing.",
    oldTestament: "LUMANG TIPAN · OLD TESTAMENT", newTestament: "BAGONG TIPAN · NEW TESTAMENT",
    noResults: "Walang nahanap", results: "resulta", firstResults: "unang", close: "Isara",
    searchEmptyHint: "Subukan ang ibang salita o reference gaya ng Genesis 1:1.",
    noSessions: "Wala pang session note.", noMatchingNote: "Walang tugmang note.", noContent: "Wala pang laman",
    newSessionTitle: "Bagong session", untitled: "Walang pamagat", savedHere: "Naka-save sa device na ito",
    saving: "Sine-save…", storageFull: "Hindi na-save · maaaring puno ang browser storage",
    previewEmpty: "Lalabas dito ang talata kapag naglagay ka ng reference gaya ng Genesis 1:1.",
    previewNoReference: "Wala pang makilalang reference. Subukan ang buong pangalan gaya ng Genesis 1:1.",
    previewLimit: "Unang 40 reference lang ang ipinapakita sa preview.", bookmarkEmptyTitle: "Wala pang bookmark",
    bookmarkEmptyDescription: "Pindutin ang bituin sa tabi ng talata habang nagbabasa para madali mo itong mabalikan.",
    removeBookmark: "Alisin", bookmarkRemoveTitle: "Alisin sa mga bookmark", bookmarkAddTitle: "I-bookmark ang talatang ito",
    highlightTitle: "Piliin ang kulay ng highlight", highlightActive: "✦ Markado", highlightInactive: "✧ Highlight",
    colorYellow: "Dilaw", colorGreen: "Luntian", colorPurple: "Lila", colorBlue: "Asul",
    bibleLoadError: "Hindi ma-load ang teksto ng Bibliya. I-refresh ang page para subukang muli."
  },
  en: {
    navBible: "Bible", navBookmarks: "Bookmarks", navNotes: "My notebook", languageLabel: "LANGUAGE",
    musicEyebrow: "READING AMBIENCE", musicTitle: "Soft instrumental", musicDescription: "A gentle original soundscape for reading. It will not start automatically.", musicPlay: "Play", musicPause: "Stop", musicReady: "Off · press to play", musicPlaying: "Playing softly", musicVolume: "VOLUME", musicVolumeTitle: "Adjust music volume", musicUnavailable: "Audio is not supported in this browser", musicError: "Could not start the audio",
    readerEyebrow: "BIBLE · READER", heroTitle: "Read side by side.",
    heroDescription: "Compare the King James Version and Ang Dating Biblia, verse by verse.",
    bookLabel: "BOOK", chapterLabel: "CHAPTER", viewBoth: "Side by side", viewKjv: "KJV", viewTagalog: "Tagalog",
    readingSettings: "Reading layout", pageTheme: "PAGE COLOR", themeClassic: "Classic", themePaper: "Paper", themeGarden: "Green", themeNight: "Night",
    fontSize: "FONT SIZE", readingWidth: "TEXT WIDTH", widthWide: "Comfortable", widthNarrow: "Narrow", readingProgress: "CHAPTER PROGRESS",
    searchPlaceholder: "Search a word or verse…", searchHint: "Try “John 3:16”", searchButton: "Search",
    verseNumbering: "Verses follow the numbering in the source text.",
    notesEyebrow: "PERSONAL JOURNAL · MEETING NOTES", notesTitle: "My notebook.",
    notesDescription: "Record topics, lessons, and verses shared during a session.", sessionsTitle: "Sessions",
    newNote: "+ New note", searchNotesLabel: "SEARCH YOUR NOTES", searchNotesPlaceholder: "Title or note text…",
    emptyNotesTitle: "Start a note", emptyNotesDescription: "Choose a session or create a note. Type a reference like Genesis 1:1 to see its Ang Dating Biblia verse here.",
    emptyNewNote: "+ Create a session note", noteTitlePlaceholder: "Session title", deleteNote: "Delete",
    dateLabel: "DATE", noteBodyLabel: "NOTES",
    noteBodyPlaceholder: "Write down what was discussed…\n\nExample:\nGenesis 1:1 — a lesson about the beginning of all things.",
    versePreviewTitle: "Verses in this note", versePreviewSubtitle: "Live preview · Ang Dating Biblia",
    storageNotice: "Private to your account · saved securely to the cloud",
    authChecking: "Checking Google sign-in…", authTitle: "Continue to your notebook.", authDescription: "Sign in with Google to access and save your notes privately to your account.", authGoogle: "Continue with Google", authSigningIn: "Opening Google sign-in…", authError: "Could not sign in. Please try again.", authCloudError: "Could not load your notes. Check your connection and try again.", authSignOut: "Sign out",
    bookmarksEyebrow: "LIBRARY · SAVED VERSES", bookmarksTitle: "Bookmarks.",
    bookmarksDescription: "Return to verses you marked while reading.",
    translationsLabel: "Translations:", footerNote: "Public-domain text editions. Made for personal reading and comparison.",
    oldTestament: "OLD TESTAMENT", newTestament: "NEW TESTAMENT",
    noResults: "No matches", results: "results", firstResults: "first", close: "Close",
    searchEmptyHint: "Try another word or a reference such as Genesis 1:1.",
    noSessions: "No session notes yet.", noMatchingNote: "No matching notes.", noContent: "No content yet",
    newSessionTitle: "New session", untitled: "Untitled", savedHere: "Saved on this device",
    saving: "Saving…", storageFull: "Could not save · browser storage may be full",
    previewEmpty: "A verse will appear here when you add a reference such as Genesis 1:1.",
    previewNoReference: "No recognized references yet. Try a full book name such as Genesis 1:1.",
    previewLimit: "Only the first 40 references are shown in the preview.", bookmarkEmptyTitle: "No bookmarks yet",
    bookmarkEmptyDescription: "Tap the star beside a verse while reading to save it here.",
    removeBookmark: "Remove", bookmarkRemoveTitle: "Remove bookmark", bookmarkAddTitle: "Bookmark this verse",
    highlightTitle: "Choose a highlight color", highlightActive: "✦ Highlighted", highlightInactive: "✧ Highlight",
    colorYellow: "Yellow", colorGreen: "Green", colorPurple: "Purple", colorBlue: "Blue",
    bibleLoadError: "The Bible text could not load. Refresh the page to try again."
  }
};

function t(key) {
  return uiText[language]?.[key] ?? uiText.fil[key] ?? key;
}

function applyLanguage() {
  language = language === "en" ? "en" : "fil";
  document.documentElement.lang = language === "en" ? "en" : "fil";
  document.querySelectorAll("[data-i18n]").forEach((element) => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => { element.placeholder = t(element.dataset.i18nPlaceholder); });
  document.querySelectorAll("[data-i18n-title]").forEach((element) => { element.title = t(element.dataset.i18nTitle); });
  document.querySelector("#language-select").value = language;
  document.title = "My Personal Notebook";
  const signOutButton = document.querySelector("#sign-out");
  if (signOutButton) signOutButton.textContent = t("authSignOut");
  if (books.length) { populateBooks(); renderPassage(); }
  updateReadingProgress();
  renderSessionList();
  renderNotePreview();
  renderBookmarks();
}

async function loadBible() {
  try {
    const parts = Array.from({ length: 6 }, (_, index) => `data/bible-part-${String(index + 1).padStart(2, "0")}.txt`);
    const encodedParts = await Promise.all(parts.map(async (url) => {
      const response = await fetch(`/${url}`, { cache: "force-cache" });
      if (!response.ok) throw new Error(`Bible data request failed (${response.status}) for ${url}.`);
      return response.text();
    }));
    const base64 = encodedParts.join("");
    const compressed = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
    const decompressed = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
    const data = await new Response(decompressed).json();
    if (!Array.isArray(data.books) || data.books.length !== 66) {
      throw new Error("Bible data is incomplete.");
    }
    books = data.books;
    populateBooks();
    restoreLocation();
    populateChapters();
    renderPassage();
    renderNotePreview();
    renderBookmarks();
  } catch (error) {
    versesElement.innerHTML = `<p class="error-message">${t("bibleLoadError")}</p>`;
    console.error(error);
  }
}

function populateBooks() {
  bookSelect.replaceChildren();
  books.forEach((book, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = displayBookName(book);
    bookSelect.append(option);
  });
  bookSelect.value = String(bookIndex);
}

function populateChapters() {
  const book = books[bookIndex];
  chapterSelect.replaceChildren();
  book.c.forEach((_, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = String(index + 1);
    chapterSelect.append(option);
  });
  chapterSelect.value = String(chapterIndex);
}

function restoreLocation() {
  const fragment = decodeURIComponent(location.hash.slice(1));
  const match = fragment.match(/^(.+)-(\d+)$/);
  if (!match) return;
  const foundIndex = books.findIndex((book) => book.n.toLowerCase() === match[1].toLowerCase());
  if (foundIndex < 0) return;
  bookIndex = foundIndex;
  chapterIndex = Math.max(0, Math.min(books[bookIndex].c.length - 1, Number(match[2]) - 1));
}

function updateLocation() {
  const book = books[bookIndex];
  history.replaceState(null, "", `#${encodeURIComponent(book.n)}-${chapterIndex + 1}`);
}

function renderPassage() {
  if (!books.length) return;
  const book = books[bookIndex];
  const chapter = book.c[chapterIndex] || [];
  bookSelect.value = String(bookIndex);
  chapterSelect.value = String(chapterIndex);
  passageTitle.replaceChildren();
  passageTitle.append(document.createTextNode(`${displayBookName(book)} `));
  const chapterNumber = document.createElement("span");
  chapterNumber.textContent = String(chapterIndex + 1);
  passageTitle.append(chapterNumber);
  testamentLabel.textContent = book.t === "Old Testament" ? t("oldTestament") : t("newTestament");
  versesElement.className = `verses translation-${view}`;
  translationHeadings.className = `translation-headings heading-${view}`;
  versesElement.replaceChildren();

  chapter.forEach(([kjv, tagalog], index) => {
    const row = document.createElement("article");
    row.className = "verse-row";
    row.id = `verse-${index + 1}`;
    const reference = `${book.n} ${chapterIndex + 1}:${index + 1}`;
    const highlightColor = markups.highlights[reference];
    if (highlightColor) {
      row.classList.add("verse-highlighted");
      row.style.setProperty("--verse-highlight", highlightColor);
    }

    const englishCell = makeVerseCell(index + 1, kjv, "kjv-cell");
    const tagalogCell = makeVerseCell(index + 1, tagalog, "tagalog-cell");
    row.append(englishCell, tagalogCell, makeVerseActions(reference, highlightColor || ""));
    versesElement.append(row);
  });

  verseCount.textContent = language === "en" ? `${chapter.length.toLocaleString()} verses · ${displayBookName(book)} ${chapterIndex + 1}` : `${chapter.length.toLocaleString()} talata · ${displayBookName(book)} ${chapterIndex + 1}`;
  updateLocation();
  requestAnimationFrame(updateReadingProgress);
}

function makeVerseCell(number, text, extraClass) {
  const cell = document.createElement("div");
  cell.className = `verse-cell ${extraClass}`;
  const numberElement = document.createElement("span");
  numberElement.className = "verse-number";
  numberElement.textContent = String(number);
  const textElement = document.createElement("p");
  textElement.className = "verse-text";
  textElement.textContent = text;
  cell.append(numberElement, textElement);
  return cell;
}

function moveChapter(direction) {
  const currentBook = books[bookIndex];
  const nextChapter = chapterIndex + direction;
  if (nextChapter >= 0 && nextChapter < currentBook.c.length) {
    chapterIndex = nextChapter;
  } else {
    const nextBookIndex = bookIndex + direction;
    if (nextBookIndex < 0 || nextBookIndex >= books.length) return;
    bookIndex = nextBookIndex;
    chapterIndex = direction > 0 ? 0 : books[bookIndex].c.length - 1;
  }
  populateChapters();
  clearSearch();
  renderPassage();
  window.scrollTo({ top: document.querySelector(".reader-card").offsetTop - 22, behavior: "smooth" });
}

function clearSearch() {
  searchInput.value = "";
  searchResults.hidden = true;
  searchResults.replaceChildren();
}

function showSearchResults(query) {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) {
    clearSearch();
    return;
  }

  const referenceMatch = normalized.match(/^(.+?)\s+(\d+):(\d+)$/);
  if (referenceMatch) {
    const targetBookName = referenceMatch[1].trim();
    const targetBookIndex = books.indexOf(referenceBookNames().get(targetBookName));
    if (targetBookIndex >= 0) {
      const targetChapter = Number(referenceMatch[2]);
      const targetVerse = Number(referenceMatch[3]);
      const row = books[targetBookIndex]?.c[targetChapter - 1]?.[targetVerse - 1];
      if (row) {
        bookIndex = targetBookIndex;
        chapterIndex = targetChapter - 1;
        populateChapters();
        clearSearch();
        renderPassage();
        document.querySelector(`#verse-${targetVerse}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
  }

  const results = [];
  let totalMatches = 0;
  for (const book of books) {
    for (let c = 0; c < book.c.length; c++) {
      const chapter = book.c[c];
      for (let v = 0; v < chapter.length; v++) {
        const [kjv, tagalog] = chapter[v];
        if (kjv.toLocaleLowerCase().includes(normalized) || tagalog.toLocaleLowerCase().includes(normalized)) {
          totalMatches++;
          if (results.length < 100) results.push({ book, chapter: c + 1, verse: v + 1, kjv, tagalog });
        }
      }
    }
  }
  renderSearchResults(results, totalMatches);
}

function renderSearchResults(results, totalMatches) {
  searchResults.replaceChildren();
  searchResults.hidden = false;
  const top = document.createElement("div");
  top.className = "results-top";
  const label = document.createElement("span");
  label.textContent = totalMatches === 0 ? t("noResults") : `${totalMatches.toLocaleString()} ${t("results")}${totalMatches > results.length ? ` · ${t("firstResults")} ${results.length} ${language === "en" ? "shown" : "lang ang ipinapakita"}` : ""}`;
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "clear-search";
  clear.textContent = t("close");
  clear.addEventListener("click", clearSearch);
  top.append(label, clear);
  searchResults.append(top);

  if (results.length === 0) {
    const empty = document.createElement("div");
    empty.className = "no-results";
    empty.textContent = t("searchEmptyHint");
    searchResults.append(empty);
    return;
  }

  for (const result of results) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "result-item";
    const ref = document.createElement("span");
    ref.className = "result-ref";
    ref.textContent = `${displayBookName(result.book)} ${result.chapter}:${result.verse}`;
    const copy = document.createElement("span");
    copy.className = "result-copy";
    copy.textContent = result.kjv;
    const translation = document.createElement("span");
    translation.className = "result-copy tagalog-preview";
    translation.textContent = result.tagalog;
    button.append(ref, copy, translation);
    button.addEventListener("click", () => {
      bookIndex = books.indexOf(result.book);
      chapterIndex = result.chapter - 1;
      populateChapters();
      clearSearch();
      renderPassage();
      document.querySelector(`#verse-${result.verse}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    searchResults.append(button);
  }
}

bookSelect.addEventListener("change", () => {
  bookIndex = Number(bookSelect.value);
  chapterIndex = 0;
  populateChapters();
  clearSearch();
  renderPassage();
});

chapterSelect.addEventListener("change", () => {
  chapterIndex = Number(chapterSelect.value);
  clearSearch();
  renderPassage();
});

document.querySelector("#prev-chapter").addEventListener("click", () => moveChapter(-1));
document.querySelector("#next-chapter").addEventListener("click", () => moveChapter(1));

const mcgiPreviewCard = document.querySelector(".mcgi-preview-card");
const mcgiPreviewToggle = document.querySelector("#mcgi-preview-toggle");
mcgiPreviewToggle?.addEventListener("click", () => {
  const expanded = mcgiPreviewCard.classList.toggle("is-expanded");
  mcgiPreviewToggle.setAttribute("aria-expanded", String(expanded));
});
mcgiPreviewCard?.addEventListener("pointerenter", (event) => {
  if (event.pointerType !== "touch") {
    mcgiPreviewCard.classList.add("preview-hovered");
    mcgiPreviewToggle?.setAttribute("aria-expanded", "true");
  }
});
mcgiPreviewCard?.addEventListener("pointerleave", (event) => {
  if (event.pointerType !== "touch") {
    mcgiPreviewCard.classList.remove("preview-hovered");
    mcgiPreviewToggle?.setAttribute("aria-expanded", String(mcgiPreviewCard.classList.contains("is-expanded")));
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mcgiPreviewCard?.classList.contains("is-expanded")) {
    mcgiPreviewCard.classList.remove("is-expanded");
    mcgiPreviewToggle?.setAttribute("aria-expanded", "false");
    mcgiPreviewToggle?.focus();
  }
});

document.querySelectorAll(".view-button").forEach((button) => {
  const active = button.dataset.view === view;
  button.classList.toggle("active", active);
  button.setAttribute("aria-pressed", String(active));
});
mobileSearchToggle?.addEventListener("click", () => {
  const searchRow = searchForm;
  const isOpen = searchRow.classList.toggle("mobile-search-open");
  mobileSearchToggle.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) searchInput.focus();
  else clearSearch();
});
document.querySelectorAll(".view-button").forEach((button) => {
  button.addEventListener("click", () => {
    view = button.dataset.view;
    document.querySelectorAll(".view-button").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    renderPassage();
    renderBookmarks();
  });
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  showSearchResults(searchInput.value);
});

searchInput.addEventListener("input", () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (searchInput.value.trim().length >= 3) showSearchResults(searchInput.value);
    else if (!searchInput.value.trim()) clearSearch();
  }, 220);
});

loadBible();

function initNotebook() {
  try {
    sessions = JSON.parse(localStorage.getItem("salita-notes-v1") || "[]");
    if (!Array.isArray(sessions)) sessions = [];
  } catch (error) {
    sessions = [];
    console.warn("Could not read saved notes", error);
  }
  try {
    const savedMarkups = JSON.parse(localStorage.getItem("salita-markups-v1") || "{}");
    if (savedMarkups && Array.isArray(savedMarkups.bookmarks) && savedMarkups.highlights && typeof savedMarkups.highlights === "object") {
      markups = savedMarkups;
    }
  } catch (error) {
    console.warn("Could not read saved bookmarks or highlights", error);
  }
  try {
    const savedPreferences = JSON.parse(localStorage.getItem("salita-reader-preferences-v1") || "{}");
    if (savedPreferences && typeof savedPreferences === "object") {
      readerPreferences = {
        theme: ["classic", "paper", "garden", "night"].includes(savedPreferences.theme) ? savedPreferences.theme : "classic",
        fontSize: Math.min(22, Math.max(14, Number(savedPreferences.fontSize) || 15)),
        width: savedPreferences.width === "narrow" ? "narrow" : "wide"
      };
    }
  } catch (error) {
    console.warn("Could not read saved reading preferences", error);
  }
  document.querySelector("#reader-tab").addEventListener("click", () => setAppView("reader"));
  document.querySelector("#bookmarks-tab").addEventListener("click", () => setAppView("bookmarks"));
  document.querySelector("#notes-tab").addEventListener("click", () => setAppView("notes"));
  document.querySelector("#new-session").addEventListener("click", createSession);
  document.querySelector("#empty-new-session").addEventListener("click", createSession);
  document.querySelector("#session-search").addEventListener("input", renderSessionList);
  document.querySelector("#note-title").addEventListener("input", updateActiveNote);
  document.querySelector("#note-date").addEventListener("change", updateActiveNote);
  document.querySelector("#note-body").addEventListener("input", () => {
    updateActiveNote();
    renderNotePreview();
  });
  document.querySelector("#delete-session").addEventListener("click", deleteActiveSession);
  document.querySelector("#language-select").addEventListener("change", (event) => {
    language = event.target.value;
    localStorage.setItem("salita-language-v1", language);
    applyLanguage();
    updateAmbientLabels();
  });
  initReaderSettings();
  applyLanguage();
  renderSessionList();
  renderBookmarks();
  if (sessions.length) openSession(sessions[0].id);
}

function initReaderSettings() {
  const toggle = document.querySelector("#reader-settings-toggle");
  const panel = document.querySelector("#reader-settings");
  const fontRange = document.querySelector("#font-size-range");
  const widthSelect = document.querySelector("#reading-width");
  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute("aria-expanded", String(!panel.hidden));
  });
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      readerPreferences.theme = button.dataset.themeChoice;
      saveReaderPreferences();
    });
  });
  fontRange.addEventListener("input", () => {
    readerPreferences.fontSize = Number(fontRange.value);
    saveReaderPreferences();
  });
  document.querySelector("#font-smaller").addEventListener("click", () => {
    fontRange.value = String(Math.max(Number(fontRange.min), Number(fontRange.value) - 1));
    readerPreferences.fontSize = Number(fontRange.value);
    saveReaderPreferences();
  });
  document.querySelector("#font-larger").addEventListener("click", () => {
    fontRange.value = String(Math.min(Number(fontRange.max), Number(fontRange.value) + 1));
    readerPreferences.fontSize = Number(fontRange.value);
    saveReaderPreferences();
  });
  widthSelect.addEventListener("change", () => {
    readerPreferences.width = widthSelect.value;
    saveReaderPreferences();
  });
  window.addEventListener("scroll", updateReadingProgress, { passive: true });
  window.addEventListener("resize", updateReadingProgress);
  applyReaderPreferences();
}

function saveReaderPreferences() {
  localStorage.setItem("salita-reader-preferences-v1", JSON.stringify(readerPreferences));
  applyReaderPreferences();
}

function applyReaderPreferences() {
  const card = document.querySelector("#reader-card");
  if (!card) return;
  card.dataset.readerTheme = readerPreferences.theme;
  card.dataset.readerWidth = readerPreferences.width;
  card.style.setProperty("--reader-font-size", `${readerPreferences.fontSize}px`);
  document.querySelector("#font-size-range").value = String(readerPreferences.fontSize);
  document.querySelector("#font-size-output").textContent = `${readerPreferences.fontSize} px`;
  document.querySelector("#reading-width").value = readerPreferences.width;
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === readerPreferences.theme));
  });
}

function updateReadingProgress() {
  const bar = document.querySelector("#reading-progress-bar");
  const output = document.querySelector("#reading-progress-value");
  const passage = document.querySelector("#verses");
  if (!bar || !output || !passage || !passage.children.length) return;
  const rect = passage.getBoundingClientRect();
  const percent = Math.max(0, Math.min(100, Math.round(((window.innerHeight * 0.55 - rect.top) / Math.max(1, rect.height)) * 100)));
  bar.style.width = `${percent}%`;
  output.textContent = `${percent}%`;
  document.querySelector(".reading-progress").setAttribute("aria-valuenow", String(percent));
}

function setAppView(viewName) {
  document.body.classList.toggle("reader-mode", viewName === "reader");
  const views = { reader: "reader-view", notes: "notebook-view", bookmarks: "bookmarks-view" };
  for (const [name, id] of Object.entries(views)) {
    document.querySelector(`#${id}`).hidden = name !== viewName;
    const tab = document.querySelector(`#${name === "reader" ? "reader" : name === "notes" ? "notes" : "bookmarks"}-tab`);
    tab.classList.toggle("active", name === viewName);
    tab.setAttribute("aria-pressed", String(name === viewName));
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function userCacheKey(uid) {
  return `salita-notebook-cache-${uid}`;
}

function saveNotebookCache() {
  if (!currentUser) return;
  try {
    localStorage.setItem(userCacheKey(currentUser.uid), JSON.stringify({ sessions, markups, updatedAt: Date.now() }));
  } catch (error) {
    const status = document.querySelector("#save-status");
    if (status) status.textContent = t("storageFull");
  }
}

function persistMarkups() {
  if (!currentUser) return;
  saveNotebookCache();
  setDoc(doc(db, "users", currentUser.uid, "private", "settings"), { markups, updatedAt: Date.now() }, { merge: true })
    .catch((error) => {
      console.error("Could not sync bookmarks or highlights", error);
      const status = document.querySelector("#save-status");
      if (status) status.textContent = t("authCloudError");
    });
}

function queueSessionCloudSave(session) {
  if (!currentUser || !session) return;
  const uid = currentUser.uid;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer = setTimeout(async () => {
    try {
      await setDoc(doc(db, "users", uid, "sessions", session.id), session);
      const status = document.querySelector("#save-status");
      if (status) status.textContent = t("savedHere");
    } catch (error) {
      console.error("Could not sync notebook note", error);
      const status = document.querySelector("#save-status");
      if (status) status.textContent = t("authCloudError");
    }
  }, 400);
}

async function deleteCloudSession(id) {
  if (!currentUser || !id) return;
  try {
    await deleteDoc(doc(db, "users", currentUser.uid, "sessions", id));
  } catch (error) {
    console.error("Could not delete cloud note", error);
    const status = document.querySelector("#save-status");
    if (status) status.textContent = t("authCloudError");
  }
}

async function writeNotebookToCloud(user, notebook) {
  const sessionsRef = collection(db, "users", user.uid, "sessions");
  const remoteSessions = await getDocs(sessionsRef);
  const desiredIds = new Set(notebook.sessions.map((session) => session.id));
  const writes = notebook.sessions.map((session) => setDoc(doc(db, "users", user.uid, "sessions", session.id), session));
  const removals = remoteSessions.docs.filter((item) => !desiredIds.has(item.id)).map((item) => deleteDoc(item.ref));
  writes.push(setDoc(doc(db, "users", user.uid, "private", "settings"), { markups: notebook.markups, updatedAt: Date.now() }, { merge: true }));
  await Promise.all([...writes, ...removals]);
}

async function loadUserNotebook(user) {
  const cacheRaw = localStorage.getItem(userCacheKey(user.uid));
  let cache = null;
  try { cache = cacheRaw ? JSON.parse(cacheRaw) : null; } catch {}
  const sessionsSnapshot = await getDocs(collection(db, "users", user.uid, "sessions"));
  const settingsSnapshot = await getDoc(doc(db, "users", user.uid, "private", "settings"));
  const cloudSessions = sessionsSnapshot.docs.map((item) => ({ ...item.data(), id: item.id }));
  const cloudMarkups = settingsSnapshot.exists() && settingsSnapshot.data().markups ? settingsSnapshot.data().markups : { bookmarks: [], highlights: {} };
  const hasCloudData = cloudSessions.length > 0 || settingsSnapshot.exists();
  const cachedSessions = cache && Array.isArray(cache.sessions) ? cache.sessions : [];
  const cachedMarkups = cache && cache.markups ? cache.markups : { bookmarks: [], highlights: {} };
  let legacySessions = [];
  let legacyMarkups = { bookmarks: [], highlights: {} };
  try {
    const parsed = JSON.parse(localStorage.getItem("salita-notes-v1") || "[]");
    if (Array.isArray(parsed)) legacySessions = parsed;
  } catch {}
  try {
    const parsed = JSON.parse(localStorage.getItem("salita-markups-v1") || "{}");
    if (Array.isArray(parsed.bookmarks) && parsed.highlights && typeof parsed.highlights === "object") legacyMarkups = parsed;
  } catch {}

  if (hasCloudData) {
    const cloudUpdatedAt = Math.max(settingsSnapshot.data()?.updatedAt || 0, ...cloudSessions.map((session) => Number(session.updatedAt) || 0));
    if (cache && Number(cache.updatedAt) > cloudUpdatedAt) {
      sessions = cachedSessions;
      markups = cachedMarkups;
      await writeNotebookToCloud(user, { sessions, markups });
    } else {
      sessions = cloudSessions.sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0));
      markups = cloudMarkups;
    }
  } else if (cache) {
    sessions = cachedSessions;
    markups = cachedMarkups;
    await writeNotebookToCloud(user, { sessions, markups });
  } else {
    sessions = legacySessions;
    markups = legacyMarkups;
    if (sessions.length || markups.bookmarks.length || Object.keys(markups.highlights).length) {
      await writeNotebookToCloud(user, { sessions, markups });
      localStorage.removeItem("salita-notes-v1");
      localStorage.removeItem("salita-markups-v1");
    }
  }

  saveNotebookCache();
  activeSessionId = sessions.some((session) => session.id === activeSessionId) ? activeSessionId : sessions[0]?.id || null;
  renderSessionList();
  openSession(activeSessionId);
  renderBookmarks();
}

function authErrorMessage(error) {
  if (error?.code === "auth/unauthorized-domain") {
    return language === "en"
      ? "This site is not yet approved for Google sign-in. Please try again later."
      : "Hindi pa awtorisado ang domain ng site para sa Google sign-in. Subukan muli mamaya.";
  }
  return t("authError");
}

function initFirebaseAuth() {
  const gate = document.querySelector("#auth-gate");
  const signInButton = document.querySelector("#google-sign-in");
  const status = document.querySelector("#auth-status");
  const accountControls = document.querySelector("#account-controls");
  const accountName = document.querySelector("#account-name");
  if (!gate || !signInButton) return;

  signInButton.addEventListener("click", async () => {
    signInButton.disabled = true;
    if (status) status.textContent = t("authSigningIn");
    const provider = new GoogleAuthProvider();
    try {
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) await signInWithRedirect(auth, provider);
      else await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Google sign-in failed", error);
      signInButton.disabled = false;
      if (status) status.textContent = authErrorMessage(error);
    }
  });

  document.querySelector("#sign-out")?.addEventListener("click", async () => {
    try { await signOut(auth); } catch (error) { console.error("Could not sign out", error); }
  });

  getRedirectResult(auth).catch((error) => {
    console.error("Google sign-in redirect failed", error);
    if (status) status.textContent = authErrorMessage(error);
    signInButton.disabled = false;
  });

  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (!user) {
      gate.hidden = false;
      signInButton.disabled = false;
      if (status) status.textContent = t("authDescription");
      if (accountControls) accountControls.hidden = true;
      sessions = [];
      markups = { bookmarks: [], highlights: {} };
      activeSessionId = null;
      renderSessionList();
      openSession();
      renderBookmarks();
      return;
    }

    signInButton.disabled = true;
    if (status) status.textContent = t("authChecking");
    try {
      await loadUserNotebook(user);
      if (accountName) accountName.textContent = user.displayName || user.email || "";
      if (accountControls) accountControls.hidden = false;
      gate.hidden = true;
    } catch (error) {
      console.error("Could not load the user's notebook", error);
      if (status) status.textContent = t("authCloudError");
      signInButton.disabled = false;
      gate.hidden = false;
    }
  });
}

function makeVerseActions(reference, highlightColor) {
  const actions = document.createElement("div");
  actions.className = "verse-actions";
  const bookmark = document.createElement("button");
  bookmark.type = "button";
  bookmark.className = `verse-bookmark${markups.bookmarks.includes(reference) ? " saved" : ""}`;
  bookmark.textContent = markups.bookmarks.includes(reference) ? "★" : "☆";
  bookmark.title = markups.bookmarks.includes(reference) ? t("bookmarkRemoveTitle") : t("bookmarkAddTitle");
  bookmark.setAttribute("aria-label", bookmark.title);
  bookmark.addEventListener("click", () => {
    if (markups.bookmarks.includes(reference)) markups.bookmarks = markups.bookmarks.filter((item) => item !== reference);
    else markups.bookmarks.push(reference);
    persistMarkups();
    renderPassage();
    renderBookmarks();
  });
  const highlight = document.createElement("select");
  highlight.className = `verse-highlight-select${highlightColor ? " active" : ""}`;
  highlight.setAttribute("aria-label", `I-highlight ang ${reference}`);
  highlight.title = t("highlightTitle");
  highlight.innerHTML = `<option value="">${highlightColor ? t("highlightActive") : t("highlightInactive")}</option><option value="#fff0ad">${t("colorYellow")}</option><option value="#d8edda">${t("colorGreen")}</option><option value="#e5def8">${t("colorPurple")}</option><option value="#d9eafa">${t("colorBlue")}</option>`;
  if (highlightColor) highlight.value = highlightColor;
  highlight.addEventListener("change", () => {
    if (highlight.value) markups.highlights[reference] = highlight.value;
    else delete markups.highlights[reference];
    persistMarkups();
    renderPassage();
  });
  actions.append(bookmark, highlight);
  return actions;
}

function renderBookmarks() {
  const list = document.querySelector("#bookmark-list");
  if (!list) return;
  list.replaceChildren();
  if (!markups.bookmarks.length) {
    const empty = document.createElement("div");
    empty.className = "bookmark-empty";
      const icon = document.createElement("span");
      icon.textContent = "☆";
      const title = document.createElement("h2");
      title.textContent = t("bookmarkEmptyTitle");
      const description = document.createElement("p");
      description.textContent = t("bookmarkEmptyDescription");
      empty.append(icon, title, description);
    list.append(empty);
    return;
  }
  for (const reference of markups.bookmarks) {
    const match = reference.match(/^(.+) (\d+):(\d+)$/);
    const book = match && books.find((item) => item.n === match[1]);
    const chapter = book?.c[Number(match?.[2]) - 1];
    const verse = chapter?.[Number(match?.[3]) - 1];
    if (!match || !book || !verse) continue;
    const card = document.createElement("article");
    card.className = "bookmark-card";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "bookmark-open";
    const ref = document.createElement("strong");
    ref.textContent = `★  ${displayBookName(book)} ${match[2]}:${match[3]}`;
    const text = document.createElement("span");
    text.textContent = verse[1];
    open.append(ref, text);
    open.addEventListener("click", () => {
      bookIndex = books.indexOf(book);
      chapterIndex = Number(match[2]) - 1;
      populateChapters();
      renderPassage();
      setAppView("reader");
      document.querySelector(`#verse-${Number(match[3])}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "bookmark-remove";
    remove.textContent = t("removeBookmark");
    remove.setAttribute("aria-label", `Alisin ang bookmark sa ${reference}`);
    remove.addEventListener("click", () => {
      markups.bookmarks = markups.bookmarks.filter((item) => item !== reference);
      persistMarkups();
      renderBookmarks();
    });
    card.append(open, remove);
    list.append(card);
  }
}

function persistSessions() {
  saveNotebookCache();
  const status = document.querySelector("#save-status");
  if (status) status.textContent = t("savedHere");
  queueSessionCloudSave(sessions.find((session) => session.id === activeSessionId));
}

function createSession() {
  const date = new Date();
  const id = `${date.getTime()}-${Math.random().toString(36).slice(2, 7)}`;
  const session = { id, title: t("newSessionTitle"), date: localDateString(date), body: "", updatedAt: date.getTime() };
  sessions.unshift(session);
  renderSessionList();
  openSession(id);
  persistSessions();
  setAppView("notes");
  document.querySelector("#note-title").focus();
  document.querySelector("#note-title").select();
}

function localDateString(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function openSession(id) {
  activeSessionId = id;
  const session = sessions.find((item) => item.id === id);
  const empty = document.querySelector("#empty-notebook");
  const fields = document.querySelector("#note-fields");
  if (!session) {
    empty.hidden = false;
    fields.hidden = true;
    renderSessionList();
    return;
  }
  empty.hidden = true;
  fields.hidden = false;
  document.querySelector("#note-title").value = session.title || "";
  document.querySelector("#note-date").value = session.date || "";
  document.querySelector("#note-body").value = session.body || "";
  renderSessionList();
  renderNotePreview();
}

function updateActiveNote() {
  const session = sessions.find((item) => item.id === activeSessionId);
  if (!session) return;
  session.title = document.querySelector("#note-title").value.trim() || t("untitled");
  session.date = document.querySelector("#note-date").value;
  session.body = document.querySelector("#note-body").value;
  session.updatedAt = Date.now();
  document.querySelector("#save-status").textContent = t("saving");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistSessions();
    renderSessionList();
  }, 180);
}

function deleteActiveSession() {
  if (!activeSessionId) return;
  const deletedId = activeSessionId;
  sessions = sessions.filter((session) => session.id !== deletedId);
  activeSessionId = null;
  saveNotebookCache();
  deleteCloudSession(deletedId);
  renderSessionList();
  openSession(sessions[0]?.id);
}

function renderSessionList() {
  const list = document.querySelector("#session-list");
  if (!list) return;
  list.replaceChildren();
  const query = document.querySelector("#session-search").value.trim().toLocaleLowerCase();
  const visible = sessions.filter((session) => !query || `${session.title} ${session.body}`.toLocaleLowerCase().includes(query));
  if (!visible.length) {
    const message = document.createElement("p");
    message.className = "session-list-empty";
    message.textContent = sessions.length ? t("noMatchingNote") : t("noSessions");
    list.append(message);
    return;
  }
  for (const session of visible) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `session-item${session.id === activeSessionId ? " selected" : ""}`;
    const title = document.createElement("strong");
    title.textContent = session.title || t("untitled");
    const date = document.createElement("span");
    date.textContent = session.date ? new Date(`${session.date}T12:00:00`).toLocaleDateString(language === "en" ? "en-US" : "fil-PH", { year: "numeric", month: "short", day: "numeric" }) : (language === "en" ? "No date" : "Walang petsa");
    const excerpt = document.createElement("small");
    excerpt.textContent = (session.body || t("noContent")).replace(/\s+/g, " ").slice(0, 70);
    button.append(title, date, excerpt);
    button.addEventListener("click", () => openSession(session.id));
    list.append(button);
  }
}

const filipinoBookNames = {
  Genesis: "Genesis", Exodus: "Exodo", Leviticus: "Levitico", Numbers: "Mga Bilang", Deuteronomy: "Deuteronomio",
  Joshua: "Josue", Judges: "Mga Hukom", Ruth: "Ruth", "1 Samuel": "1 Samuel", "2 Samuel": "2 Samuel",
  "1 Kings": "1 Mga Hari", "2 Kings": "2 Mga Hari", "1 Chronicles": "1 Cronica", "2 Chronicles": "2 Cronica",
  Ezra: "Esdras", Nehemiah: "Nehemias", Esther: "Ester", Job: "Job", Psalms: "Mga Awit", Proverbs: "Mga Kawikaan",
  Ecclesiastes: "Mangangaral", "Song of Solomon": "Awit ni Solomon", Isaiah: "Isaias", Jeremiah: "Jeremias",
  Lamentations: "Panaghoy", Ezekiel: "Ezekiel", Daniel: "Daniel", Hosea: "Oseas", Joel: "Joel", Amos: "Amos",
  Obadiah: "Obadias", Jonah: "Jonas", Micah: "Mikas", Nahum: "Nahum", Habakkuk: "Habacuc", Zephaniah: "Sofonias",
  Haggai: "Hagai", Zechariah: "Zacarias", Malachi: "Malakias", Matthew: "Mateo", Mark: "Marcos", Luke: "Lucas",
  John: "Juan", Acts: "Mga Gawa", Romans: "Roma", "1 Corinthians": "1 Corinto", "2 Corinthians": "2 Corinto",
  Galatians: "Galacia", Ephesians: "Efeso", Philippians: "Filipos", Colossians: "Colosas",
  "1 Thessalonians": "1 Tesalonica", "2 Thessalonians": "2 Tesalonica", "1 Timothy": "1 Timoteo",
  "2 Timothy": "2 Timoteo", Titus: "Tito", Philemon: "Filemon", Hebrews: "Mga Hebreo", James: "Santiago",
  "1 Peter": "1 Pedro", "2 Peter": "2 Pedro", "1 John": "1 Juan", "2 John": "2 Juan", "3 John": "3 Juan",
  Jude: "Judas", Revelation: "Apocalipsis"
};

function displayBookName(book) {
  return language === "en" ? book.n : filipinoBookNames[book.n] || book.n;
}

const filipinoBookAliases = {
  Exodus: ["Exodo"], Leviticus: ["Levitico"], Numbers: ["Mga Bilang"], Deuteronomy: ["Deuteronomio"],
  Joshua: ["Josue"], Judges: ["Mga Hukom"], Ruth: ["Ruth"], "1 Samuel": ["1 Samuel"], "2 Samuel": ["2 Samuel"],
  "1 Kings": ["1 Mga Hari", "1 Hari"], "2 Kings": ["2 Mga Hari", "2 Hari"], "1 Chronicles": ["1 Cronica"], "2 Chronicles": ["2 Cronica"],
  Ezra: ["Esdras"], Nehemiah: ["Nehemias"], Esther: ["Ester"], Psalms: ["Mga Awit", "Salmo", "Mga Salmo"], Proverbs: ["Mga Kawikaan"],
  Ecclesiastes: ["Mangangaral"], "Song of Solomon": ["Awit ni Solomon", "Awit ng mga Awit"], Isaiah: ["Isaias"], Jeremiah: ["Jeremias"],
  Lamentations: ["Panaghoy"], Ezekiel: ["Ezekiel"], Daniel: ["Daniel"], Hosea: ["Oseas"], Joel: ["Joel"], Amos: ["Amos"], Obadiah: ["Obadias"],
  Jonah: ["Jonas"], Micah: ["Mikas"], Nahum: ["Nahum"], Habakkuk: ["Habacuc"], Zephaniah: ["Sofonias"], Haggai: ["Hagai"], Zechariah: ["Zacarias"], Malachi: ["Malakias"],
  Matthew: ["Mateo"], Mark: ["Marcos"], Luke: ["Lucas"], John: ["Juan"], Acts: ["Mga Gawa", "Gawa"], Romans: ["Roma"],
  "1 Corinthians": ["1 Corinto"], "2 Corinthians": ["2 Corinto"], Galatians: ["Galacia"], Ephesians: ["Efeso"], Philippians: ["Filipos"],
  Colossians: ["Colosas"], "1 Thessalonians": ["1 Tesalonica"], "2 Thessalonians": ["2 Tesalonica"], "1 Timothy": ["1 Timoteo"],
  "2 Timothy": ["2 Timoteo"], Titus: ["Tito"], Philemon: ["Filemon"], Hebrews: ["Mga Hebreo", "Hebreo"], James: ["Santiago"],
  "1 Peter": ["1 Pedro"], "2 Peter": ["2 Pedro"], "1 John": ["1 Juan"], "2 John": ["2 Juan"], "3 John": ["3 Juan"], Jude: ["Judas"], Revelation: ["Apocalipsis"]
};

function referenceBookNames() {
  return new Map(books.flatMap((book) => [[book.n.toLocaleLowerCase(), book], ...(filipinoBookAliases[book.n] || []).map((alias) => [alias.toLocaleLowerCase(), book])]));
}

function referencePattern() {
  if (!books.length) return null;
  const names = [...referenceBookNames().keys()].sort((a, b) => b.length - a.length);
  return new RegExp(`(?<![\\p{L}\\p{N}])(${names.join("|")})\\s+(\\d+):(\\d+)(?:-(\\d+))?(?!\\d)`, "giu");
}
function renderNotePreview() {
  const preview = document.querySelector("#note-preview");
  if (!preview) return;
  preview.replaceChildren();
  const body = document.querySelector("#note-body").value;
  const pattern = referencePattern();
  if (!body.trim()) {
    const message = document.createElement("p");
    message.className = "preview-empty";
    message.textContent = t("previewEmpty");
    preview.append(message);
    return;
  }
  if (!pattern) return;
  const matches = [...body.matchAll(pattern)].slice(0, 40);
  let count = 0;
  const bookNames = referenceBookNames();
  for (const match of matches) {
    const book = bookNames.get(match[1].toLocaleLowerCase());
    const chapterNumber = Number(match[2]);
    const firstVerse = Number(match[3]);
    const lastVerse = Number(match[4] || match[3]);
    const chapter = book?.c[chapterNumber - 1];
    if (!chapter || firstVerse < 1 || lastVerse < firstVerse || lastVerse - firstVerse > 19 || lastVerse > chapter.length) continue;
    for (let verseNumber = firstVerse; verseNumber <= lastVerse; verseNumber++) {
      const verseReference = `${match[1]} ${chapterNumber}:${verseNumber}`;
      const verseText = chapter[verseNumber - 1][1];
      const quote = document.createElement("button");
      quote.type = "button";
      quote.className = "note-verse-quote";
      quote.setAttribute("aria-label", language === "en" ? `Insert ${verseReference} into the note` : `Ipasok ang ${verseReference} sa tala`);
      const reference = document.createElement("strong");
      reference.textContent = verseReference;
      const text = document.createElement("p");
      text.textContent = verseText;
      quote.append(reference, text);
      quote.addEventListener("click", () => {
        const noteBody = document.querySelector("#note-body");
        const currentBody = noteBody.value;
        const insertText = `${verseReference} — ${verseText}`;
        const insertionStart = match.index;
        const insertionEnd = insertionStart + match[0].length;
        noteBody.value = currentBody.slice(0, insertionStart) + insertText + currentBody.slice(insertionEnd);
        const caret = insertionStart + insertText.length;
        noteBody.focus();
        noteBody.setSelectionRange(caret, caret);
        noteBody.dispatchEvent(new Event("input", { bubbles: true }));
      });
      preview.append(quote);
      count++;
    }
  }
  if (!count) {
    const message = document.createElement("p");
    message.className = "preview-empty";
    message.textContent = t("previewNoReference");
    preview.append(message);
  }
  if (matches.length > 40) {
    const message = document.createElement("p");
    message.className = "preview-empty";
    message.textContent = t("previewLimit");
    preview.append(message);
  }
}

let ambientAudioContext = null;
let ambientMasterGain = null;
let ambientVoices = [];
let ambientTimer = null;
let ambientPluckIndex = 0;
let ambientSuspendTimer = null;
let ambientChordIndex = -1;
let ambientActive = false;

function updateAmbientLabels() {
  const button = document.querySelector("#ambient-music-toggle");
  const buttonLabel = document.querySelector("#ambient-music-toggle-label");
  const status = document.querySelector("#ambient-music-status");
  if (!button || !buttonLabel || !status) return;
  button.setAttribute("aria-pressed", String(ambientActive));
  buttonLabel.textContent = t(ambientActive ? "musicPause" : "musicPlay");
  button.setAttribute("aria-label", t(ambientActive ? "musicPause" : "musicPlay"));
  button.title = t(ambientActive ? "musicPause" : "musicPlay");
  const volumeButton = document.querySelector("#ambient-volume-toggle");
  if (volumeButton) { volumeButton.setAttribute("aria-label", t("musicVolumeTitle")); volumeButton.title = t("musicVolumeTitle"); }
  status.textContent = t(ambientActive ? "musicPlaying" : "musicReady");
  button.classList.toggle("is-playing", ambientActive);
}

function releaseAmbientVoices() {
  if (!ambientAudioContext) return;
  const now = ambientAudioContext.currentTime;
  for (const voice of ambientVoices) {
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0, now, 0.45);
    try { voice.oscillator.stop(now + 1.8); } catch {}
  }
  ambientVoices = [];
}

function playAmbientChord() {
  if (!ambientAudioContext || !ambientActive) return;
  const chords = [
    [261.63, 329.63, 392.00, 493.88, 587.33], // Cmaj9
    [220.00, 261.63, 329.63, 392.00, 523.25], // Am7
    [293.66, 349.23, 440.00, 523.25, 659.25], // Dm9
    [246.94, 293.66, 349.23, 392.00, 523.25]  // G13
  ];
  releaseAmbientVoices();
  ambientChordIndex = (ambientChordIndex + 1) % chords.length;
  const now = ambientAudioContext.currentTime;
  for (const frequency of chords[ambientChordIndex]) {
    const oscillator = ambientAudioContext.createOscillator();
    const gain = ambientAudioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.018, now + 2.8);
    oscillator.connect(gain);
    gain.connect(ambientMasterGain);
    oscillator.start(now);
    ambientVoices.push({ oscillator, gain });
  }
}

function playAmbientPluck() {
  if (!ambientAudioContext || !ambientActive) return;
  const notePatterns = [
    [392.00, 493.88, 587.33, 659.25, 587.33, 493.88, 440.00, 392.00],
    [392.00, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00, 329.63],
    [440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00, 392.00],
    [392.00, 493.88, 587.33, 698.46, 659.25, 587.33, 493.88, 440.00]
  ];
  const notes = notePatterns[ambientChordIndex < 0 ? 0 : ambientChordIndex];
  const frequency = notes[ambientPluckIndex % notes.length];
  const accent = ambientPluckIndex % 4 === 0;
  ambientPluckIndex += 1;
  const now = ambientAudioContext.currentTime;
  const oscillator = ambientAudioContext.createOscillator();
  const gain = ambientAudioContext.createGain();
  oscillator.type = "sine";
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(accent ? 0.055 : 0.038, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
  oscillator.connect(gain);
  gain.connect(ambientMasterGain);
  oscillator.start(now);
  oscillator.stop(now + 0.9);

  const overtone = ambientAudioContext.createOscillator();
  const overtoneGain = ambientAudioContext.createGain();
  overtone.type = "sine";
  overtone.frequency.value = frequency * 2;
  overtoneGain.gain.setValueAtTime(0.0001, now);
  overtoneGain.gain.exponentialRampToValueAtTime(0.009, now + 0.035);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
  overtone.connect(overtoneGain);
  overtoneGain.connect(ambientMasterGain);
  overtone.start(now);
  overtone.stop(now + 0.55);
}

async function startAmbientMusic() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    document.querySelector("#ambient-music-status").textContent = t("musicUnavailable");
    return;
  }
  try {
    if (ambientSuspendTimer) clearTimeout(ambientSuspendTimer);
    ambientAudioContext ||= new AudioContextClass();
    if (!ambientMasterGain) {
      ambientMasterGain = ambientAudioContext.createGain();
      ambientMasterGain.connect(ambientAudioContext.destination);
    }
    await ambientAudioContext.resume();
    ambientMasterGain.gain.setTargetAtTime(Number(document.querySelector("#ambient-music-volume").value) / 100, ambientAudioContext.currentTime, 0.25);
    ambientActive = true;
    ambientChordIndex = -1;
    ambientPluckIndex = 0;
    playAmbientChord();
    playAmbientPluck();
    clearInterval(ambientTimer);
    ambientTimer = setInterval(() => {
      if (ambientPluckIndex % 8 === 0) playAmbientChord();
      playAmbientPluck();
    }, 920);
    updateAmbientLabels();
  } catch {
    ambientActive = false;
    document.querySelector("#ambient-music-status").textContent = t("musicError");
  }
}

function stopAmbientMusic() {
  ambientActive = false;
  clearInterval(ambientTimer);
  ambientTimer = null;
  releaseAmbientVoices();
  updateAmbientLabels();
  if (ambientAudioContext) {
    ambientSuspendTimer = setTimeout(() => ambientAudioContext?.suspend(), 1900);
  }
}

document.querySelector("#ambient-volume-toggle")?.addEventListener("click", (event) => {
  const slider = document.querySelector("#ambient-music-volume");
  const isOpen = !slider.hidden;
  slider.hidden = isOpen;
  event.currentTarget.setAttribute("aria-expanded", String(!isOpen));
  if (!isOpen) slider.focus();
});
document.querySelector("#ambient-music-toggle")?.addEventListener("click", () => {
  if (ambientActive) stopAmbientMusic();
  else startAmbientMusic();
});
document.querySelector("#ambient-music-volume")?.addEventListener("input", (event) => {
  if (ambientMasterGain && ambientAudioContext) {
    ambientMasterGain.gain.setTargetAtTime(Number(event.currentTarget.value) / 100, ambientAudioContext.currentTime, 0.08);
  }
});

initNotebook();
initFirebaseAuth();

