const bookSelect = document.querySelector("#book-select");
const chapterSelect = document.querySelector("#chapter-select");
const passageTitle = document.querySelector("#passage-title");
const testamentLabel = document.querySelector("#testament-label");
const versesElement = document.querySelector("#verses");
const verseCount = document.querySelector("#verse-count");
const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const searchResults = document.querySelector("#search-results");
const translationHeadings = document.querySelector("#translation-headings");

let books = [];
let bookIndex = 0;
let chapterIndex = 0;
let view = "both";
let searchTimer = null;
let sessions = [];
let activeSessionId = null;
let saveTimer = null;
let markups = { bookmarks: [], highlights: {} };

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
    versesElement.innerHTML = `<p class="error-message">Hindi ma-load ang teksto ng Bibliya. I-refresh ang page para subukang muli.</p>`;
    console.error(error);
  }
}

function populateBooks() {
  bookSelect.replaceChildren();
  books.forEach((book, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = book.n;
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
  passageTitle.append(document.createTextNode(`${book.n} `));
  const chapterNumber = document.createElement("span");
  chapterNumber.textContent = String(chapterIndex + 1);
  passageTitle.append(chapterNumber);
  testamentLabel.textContent = book.t === "Old Testament" ? "LUMANG TIPAN · OLD TESTAMENT" : "BAGONG TIPAN · NEW TESTAMENT";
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

  verseCount.textContent = `${chapter.length} talata · ${book.n} ${chapterIndex + 1}`;
  updateLocation();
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
    const targetBookIndex = books.findIndex((book) => book.n.toLocaleLowerCase() === targetBookName);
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
  label.textContent = totalMatches === 0 ? "Walang nahanap" : `${totalMatches.toLocaleString()} resulta${totalMatches > results.length ? ` · unang ${results.length} lang ang ipinapakita` : ""}`;
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "clear-search";
  clear.textContent = "Isara";
  clear.addEventListener("click", clearSearch);
  top.append(label, clear);
  searchResults.append(top);

  if (results.length === 0) {
    const empty = document.createElement("div");
    empty.className = "no-results";
    empty.textContent = "Subukan ang ibang salita o reference gaya ng Genesis 1:1.";
    searchResults.append(empty);
    return;
  }

  for (const result of results) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "result-item";
    const ref = document.createElement("span");
    ref.className = "result-ref";
    ref.textContent = `${result.book.n} ${result.chapter}:${result.verse}`;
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
  renderSessionList();
  renderBookmarks();
  if (sessions.length) openSession(sessions[0].id);
}

function setAppView(viewName) {
  const views = { reader: "reader-view", notes: "notebook-view", bookmarks: "bookmarks-view" };
  for (const [name, id] of Object.entries(views)) {
    document.querySelector(`#${id}`).hidden = name !== viewName;
    const tab = document.querySelector(`#${name === "reader" ? "reader" : name === "notes" ? "notes" : "bookmarks"}-tab`);
    tab.classList.toggle("active", name === viewName);
    tab.setAttribute("aria-pressed", String(name === viewName));
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function persistMarkups() {
  localStorage.setItem("salita-markups-v1", JSON.stringify(markups));
}

function makeVerseActions(reference, highlightColor) {
  const actions = document.createElement("div");
  actions.className = "verse-actions";
  const bookmark = document.createElement("button");
  bookmark.type = "button";
  bookmark.className = `verse-bookmark${markups.bookmarks.includes(reference) ? " saved" : ""}`;
  bookmark.textContent = markups.bookmarks.includes(reference) ? "★" : "☆";
  bookmark.title = markups.bookmarks.includes(reference) ? "Alisin sa mga bookmark" : "I-bookmark ang talatang ito";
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
  highlight.title = "Piliin ang kulay ng highlight";
  highlight.innerHTML = `<option value="">${highlightColor ? "✦ Markado" : "✧ Highlight"}</option><option value="#fff0ad">Dilaw</option><option value="#d8edda">Luntian</option><option value="#e5def8">Lila</option><option value="#d9eafa">Asul</option>`;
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
    empty.innerHTML = "<span>☆</span><h2>Wala pang bookmark</h2><p>Pindutin ang bituin sa tabi ng talata habang nagbabasa para madali mo itong mabalikan.</p>";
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
    ref.textContent = `★  ${reference}`;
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
    remove.textContent = "Alisin";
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
  try {
    localStorage.setItem("salita-notes-v1", JSON.stringify(sessions));
    const status = document.querySelector("#save-status");
    if (status) status.textContent = "Naka-save sa device na ito";
  } catch (error) {
    const status = document.querySelector("#save-status");
    if (status) status.textContent = "Hindi na-save · maaaring puno ang browser storage";
  }
}

function createSession() {
  const date = new Date();
  const id = `${date.getTime()}-${Math.random().toString(36).slice(2, 7)}`;
  const session = { id, title: "Bagong session", date: localDateString(date), body: "", updatedAt: date.getTime() };
  sessions.unshift(session);
  persistSessions();
  renderSessionList();
  openSession(id);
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
  session.title = document.querySelector("#note-title").value.trim() || "Walang pamagat";
  session.date = document.querySelector("#note-date").value;
  session.body = document.querySelector("#note-body").value;
  session.updatedAt = Date.now();
  document.querySelector("#save-status").textContent = "Sine-save…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    persistSessions();
    renderSessionList();
  }, 180);
}

function deleteActiveSession() {
  if (!activeSessionId) return;
  sessions = sessions.filter((session) => session.id !== activeSessionId);
  activeSessionId = null;
  persistSessions();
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
    message.textContent = sessions.length ? "Walang tugmang note." : "Wala pang session note.";
    list.append(message);
    return;
  }
  for (const session of visible) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `session-item${session.id === activeSessionId ? " selected" : ""}`;
    const title = document.createElement("strong");
    title.textContent = session.title || "Walang pamagat";
    const date = document.createElement("span");
    date.textContent = session.date ? new Date(`${session.date}T12:00:00`).toLocaleDateString("fil-PH", { year: "numeric", month: "short", day: "numeric" }) : "Walang petsa";
    const excerpt = document.createElement("small");
    excerpt.textContent = (session.body || "Wala pang laman").replace(/\s+/g, " ").slice(0, 70);
    button.append(title, date, excerpt);
    button.addEventListener("click", () => openSession(session.id));
    list.append(button);
  }
}

function referencePattern() {
  if (!books.length) return null;
  const names = books.map((book) => book.n).sort((a, b) => b.length - a.length).map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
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
    message.textContent = "Lalabas dito ang talata kapag naglagay ka ng reference gaya ng Genesis 1:1.";
    preview.append(message);
    return;
  }
  if (!pattern) return;
  const matches = [...body.matchAll(pattern)].slice(0, 40);
  let count = 0;
  for (const match of matches) {
    const book = books.find((item) => item.n.toLocaleLowerCase() === match[1].toLocaleLowerCase());
    const chapterNumber = Number(match[2]);
    const firstVerse = Number(match[3]);
    const lastVerse = Number(match[4] || match[3]);
    const chapter = book?.c[chapterNumber - 1];
    if (!chapter || firstVerse < 1 || lastVerse < firstVerse || lastVerse - firstVerse > 19 || lastVerse > chapter.length) continue;
    for (let verseNumber = firstVerse; verseNumber <= lastVerse; verseNumber++) {
      const quote = document.createElement("blockquote");
      quote.className = "note-verse-quote";
      const reference = document.createElement("strong");
      reference.textContent = `${book.n} ${chapterNumber}:${verseNumber}`;
      const text = document.createElement("p");
      text.textContent = chapter[verseNumber - 1][1];
      quote.append(reference, text);
      preview.append(quote);
      count++;
    }
  }
  if (!count) {
    const message = document.createElement("p");
    message.className = "preview-empty";
    message.textContent = "Wala pang makilalang reference. Subukan ang buong pangalan gaya ng Genesis 1:1.";
    preview.append(message);
  }
  if (matches.length > 40) {
    const message = document.createElement("p");
    message.className = "preview-empty";
    message.textContent = "Unang 40 reference lang ang ipinapakita sa preview.";
    preview.append(message);
  }
}

initNotebook();

