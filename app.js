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

    const englishCell = makeVerseCell(index + 1, kjv, "kjv-cell");
    const tagalogCell = makeVerseCell(index + 1, tagalog, "tagalog-cell");
    row.append(englishCell, tagalogCell);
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

