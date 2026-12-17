"use strict";

/*
  Demo catalog. Each song can point to an audio file in `src`
  (e.g. "audio/sunrise.mp3"). With no src, playback is simulated
  so the interface can be tried without any audio files.
*/
/* Paste an image URL into "image" to replace a song's generated cover. */
const SONGS = [
  { id: 1,  title: "Wine and Dine",       artist: "NBA Young Boy",    len: 121, hue: 130, src: "", image: "" },
  { id: 2,  title: "Moss Beat",           artist: "The Understory",   len: 201, hue: 150, src: "", image: "https://cdn-images.dzcdn.net/images/cover/181475cac3933cc88fc2355b393f824b/1900x1900-000000-80-0-0.jpg" },
  { id: 3,  title: "Canopy Lights",       artist: "Aspen Harbor",     len: 226, hue: 95,  src: "", image: "https://i.ebayimg.com/images/g/GwsAAOSwUqRjferu/s-l1200.jpg" },
  { id: 4,  title: "River Stones",        artist: "Willow & Reed",    len: 173, hue: 190, src: "", image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRn0swhQ8eJMKnndNBA0CDIcSkz3lcoaTWf3V-yyGR-4Q&s=10" },
  { id: 5,  title: "Night Owl Waltz",     artist: "Cedar Hollow",     len: 240, hue: 260, src: "", image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRnswVuqDU87WIo8t66-XZveDB8FqUKG2RF4H4xRX2zuA&s=10" },
  { id: 6,  title: "Bubble Gloss",        artist: "Neon Acorn",       len: 158, hue: 320, src: "", image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRSpxNiPnqtN9GV0sw1VduXJnM6k9N5ASV9s15pmn8AXQ&s" },
  { id: 7,  title: "Long Way Home",       artist: "Marigold Road",    len: 212, hue: 35,  src: "", image: "" },
  { id: 8,  title: "Foxglove",            artist: "Elm Street Choir", len: 195, hue: 290, src: "", image: "" },
  { id: 9,  title: "Trail Mix",           artist: "Birch Bounce",     len: 167, hue: 60,  src: "", image: "" },
  { id: 10, title: "Rainy Compass",       artist: "Thistle",          len: 232, hue: 210, src: "", image: "" }
];

/* Original placeholder lyrics for the demo songs */
const LYRICS = {
  1:  "Lyrics aren't available for this song.",
  2:  "Green on the stones and green on the floor\nHush now, the forest is humming\nBeat of the moss at the door\nListen, the rhythm is coming",
  3:  "Up in the canopy, lanterns of gold\nLeaves keep the secrets we tell\nHigher and higher, the story unfolds\nAll of the branches know well",
  4:  "River stones, river stones\nCarry me where the water goes\nSmooth and cool beneath my feet\nThe current knows a gentle beat",
  5:  "Owls are waltzing under the moon\nOne, two, three in the cedar trees\nStars hum along to a silver tune\nDance with the midnight breeze",
  6:  "Shiny and round, a bubble ride\nFloating up with the sky inside\nGloss on the glass and a glow in the air\nPop! We were never there",
  7:  "Long way home, the road is wide\nMarigolds on every side\nThe sun is low, the dust is gold\nWe're nearly home, or so I'm told",
  8:  "Foxglove bells ring out at dawn\nThe choir wakes up on the lawn\nElm trees sway and sing along\nEvery flower knows the song",
  9:  "Pack a bag and lace your shoes\nTrail mix, sunshine, nothing to lose\nBounce on the path, up the hill\nThe whole wide day is waiting still",
  10: "Rain on the map and the compass spins\nWhere we end up is where we begin\nPuddles reflect a clearing sky\nFollow the drizzle, wander by"
};

const state = {
  current: null,
  elapsed: 0,
  playing: false,
  favorites: new Set(),
  history: [],
  playlist: [],
  timer: null,
  audio: new Audio()
};

const $ = (sel) => document.querySelector(sel);
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const coverStyle = (s) =>
  `background:linear-gradient(135deg,hsl(${195 + (s.hue % 40)} 80% 62%),hsl(${210 + (s.hue % 30)} 85% 24%))`; /* shades of blue */
/* Generated cover: vinyl, waves or equalizer, varied by song */
function genArt(s) {
  const h = 200 + (s.hue % 35), k = s.id % 3;
  const motif = k === 0 ? [40,75,55,95,65,85].map((v,i) => `<rect x="${30+i*42}" y="${210-v}" width="26" height="${v}" rx="13"/>`).join("")
    : k === 1 ? `<circle cx="${100+s.hue%100}" cy="120" r="85"/><g fill="none" stroke="#22253a" stroke-width="3"><circle cx="${100+s.hue%100}" cy="120" r="62"/><circle cx="${100+s.hue%100}" cy="120" r="42"/></g>`
    : [70,110,150].map((y) => `<path d="M0 ${y}q75 -${30+(s.id%10)*4} 150 0t150 0v22q-75 30-150 0t-150 0z" opacity=".7"/>`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="hsl(${h},30%,35%)"/><circle cx="${s.hue%300}" cy="40" r="130" fill="hsl(${h},55%,60%)" opacity=".5"/><g fill="#bdd5ea">${motif}</g><text x="20" y="262" font-family="sans-serif" font-weight="800" font-size="25" fill="#fff">${s.title.replaceAll("&","&amp;")}</text><text x="20" y="284" font-family="sans-serif" font-size="15" fill="#fff">${s.artist.replaceAll("&","&amp;")}</text></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}
const art = (s) => `<img src="${s.image || genArt(s)}" data-fallback="${genArt(s)}" alt="" loading="lazy">`;
document.addEventListener("error", (e) => {
  const f = e.target.dataset && e.target.dataset.fallback;
  if (f && e.target.getAttribute("src") !== f) e.target.src = f;
}, true);
const byId = (id) => SONGS.find((s) => s.id === id);

/* ---------- Navigation ---------- */
function go(page) {
  document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
  $(`#page-${page}`).classList.add("active");
  document.querySelectorAll(".tab[data-go]").forEach((t) => t.classList.toggle("on", t.dataset.go === page));
  $("#sheet").hidden = true;
  currentSheet = null;
  $("#mini").hidden = !state.current || page === "now";
  if (location.hash !== "#" + page) location.hash = page;
  window.scrollTo(0, 0);
}

document.addEventListener("click", (e) => {
  const goBtn = e.target.closest("[data-go]");
  if (goBtn) go(goBtn.dataset.go);
  const sheetBtn = e.target.closest("[data-sheet]");
  if (sheetBtn) openSheet(sheetBtn.dataset.sheet);
});

/* ---------- Rendering ---------- */
function rowHTML(s) {
  const fav = state.favorites.has(s.id);
  return `<li class="song-row" data-id="${s.id}" tabindex="0">
    <div class="cover-thumb" style="${coverStyle(s)}">${art(s)}</div>
    <div class="meta"><div class="name">${s.title}</div><div class="artist">${s.artist}</div></div>
    <button class="fav ${fav ? "on" : ""}" data-fav="${s.id}" aria-label="Favorite">${fav ? "♥" : "♡"}</button>
  </li>`;
}

function renderList(el, songs, emptyMsg) {
  el.innerHTML = songs.length ? songs.map(rowHTML).join("") : `<li class="empty">${emptyMsg}</li>`;
}

function renderAll() {
  $("#popular").innerHTML = SONGS.slice(0, 6)
    .map((s) => `<button type="button" class="cover-thumb" data-id="${s.id}" style="${coverStyle(s)}" aria-label="Play ${s.title}">${art(s)}</button>`)
    .join("");
  renderList($("#home-list"), SONGS, "No songs yet.");
  renderSearch();
  renderQueue();
  if (typeof extras === "function") extras();
}

function renderSearch() {
  const q = $("#search-input").value.trim().toLowerCase();
  const hits = SONGS.filter((s) => (s.title + " " + s.artist).toLowerCase().includes(q));
  renderList($("#search-list"), hits, "No matches. Try another title or artist.");
}

function renderQueue() {
  if (!state.current) return renderList($("#queue"), [], "Play a song to see what's next.");
  const i = SONGS.findIndex((s) => s.id === state.current.id);
  const next = [...SONGS.slice(i + 1), ...SONGS.slice(0, i)];
  renderList($("#queue"), next, "Nothing queued.");
}

/* Taps on any song row / cover play it; heart toggles favorite */
document.addEventListener("click", (e) => {
  const fav = e.target.closest("[data-fav]");
  if (fav) {
    const id = Number(fav.dataset.fav);
    state.favorites.has(id) ? state.favorites.delete(id) : state.favorites.add(id);
    renderAll();
    syncNow();
    toast(state.favorites.has(id) ? "Added to Favorites" : "Removed from Favorites");
    if (!$("#sheet").hidden) openSheet(currentSheet);
    return;
  }
  const item = e.target.closest("[data-id]");
  if (item) play(byId(Number(item.dataset.id)));
});

/* ---------- Player ---------- */
function play(song) {
  state.audio.pause();
  stopTimer();
  state.current = song;
  state.elapsed = 0;
  state.history = [song.id, ...state.history.filter((id) => id !== song.id)].slice(0, 50);
  if (!state.playlist.includes(song.id)) state.playlist.push(song.id);

  showSong(song);
  $("#now-name").textContent = `${song.title} · ${song.artist}`;
  $("#now-cover").setAttribute("style", coverStyle(song));
  $("#t-len").textContent = fmt(song.len);
  $("#lyrics").textContent = LYRICS[song.id] || "Lyrics aren't available for this song.";

  if (song.src) { state.audio.src = song.src; }
  setPlaying(true);
  renderQueue();
  go("now");
  renderAll();
}

function setPlaying(on) {
  if (!state.current) return;
  state.playing = on;
  $("#icon-play").hidden = on;
  $("#icon-pause").hidden = !on;
  if (state.current.src) { on ? state.audio.play().catch(() => {}) : state.audio.pause(); }
  syncNow();
  save();
  stopTimer();
  if (on) state.timer = setInterval(tick, 500);
}

function stopTimer() { clearInterval(state.timer); state.timer = null; }

function tick() {
  const s = state.current;
  state.elapsed = s.src ? state.audio.currentTime : state.elapsed + 0.5;
  if (state.elapsed >= s.len) return nextSong();
  updateBar();
}

function updateBar() {
  const len = state.current.len;
  $("#fill").style.width = `${(state.elapsed / len) * 100}%`;
  $("#t-cur").textContent = fmt(state.elapsed);
  $("#mini-fill").style.width = $("#fill").style.width;
  $("#bar").setAttribute("aria-valuemax", len);
  $("#bar").setAttribute("aria-valuenow", Math.floor(state.elapsed));
  save();
}

function seek(delta) {
  if (!state.current) return;
  state.elapsed = Math.max(0, Math.min(state.current.len, state.elapsed + delta));
  if (state.current.src) state.audio.currentTime = state.elapsed;
  updateBar();
}

function nextSong() {
  if (!state.current) return;
  const i = SONGS.findIndex((s) => s.id === state.current.id);
  play(SONGS[(i + 1) % SONGS.length]);
}

$("#btn-rewind").addEventListener("click", () => seek(-10));
$("#btn-ff").addEventListener("click", () => seek(10));
$("#btn-play").addEventListener("click", () => setPlaying(!state.playing));
$("#btn-next").addEventListener("click", () => {
  $("#lyrics").hidden = true;
  $("#queue").hidden = !$("#queue").hidden;
});
$("#btn-lyrics").addEventListener("click", () => {
  $("#queue").hidden = true;
  $("#lyrics").hidden = !$("#lyrics").hidden;
});
$("#bar").addEventListener("click", (e) => {
  if (!state.current) return;
  const r = e.currentTarget.getBoundingClientRect();
  seek(((e.clientX - r.left) / r.width) * state.current.len - state.elapsed);
});
state.audio.addEventListener("ended", nextSong);

/* ---------- Search ---------- */
$("#search-input").addEventListener("input", renderSearch);

/* ---------- Sheets: Library, History, Favorites, Playlist ---------- */
let currentSheet = null;
function openSheet(kind) {
  currentSheet = kind;
  const sources = {
    library:   [SONGS.map((s) => s.id), "Your library is empty."],
    history:   [state.history, "Songs you play will show up here."],
    favorites: [[...state.favorites], "Tap the heart on a song to add it here."],
    playlist:  [state.playlist, "Songs you play are added to your playlist."]
  };
  const [ids, empty] = sources[kind];
  $("#sheet-title").textContent = kind[0].toUpperCase() + kind.slice(1);
  renderList($("#sheet-list"), ids.map(byId).filter(Boolean), empty);
  $("#sheet").hidden = false;
}
$("#sheet-close").addEventListener("click", () => { $("#sheet").hidden = true; currentSheet = null; });

/* ---------- Saving, mini player, extras ---------- */
function save() {
  try {
    localStorage.setItem("musicc", JSON.stringify({ favorites: [...state.favorites], history: state.history,
      playlist: state.playlist, current: state.current && state.current.id, elapsed: state.elapsed }));
  } catch (e) { /* storage blocked: state stays in memory */ }
}
function showSong(s) {
  $("#page-now").classList.remove("idle");
  $("#now-cover").innerHTML = art(s);
  $("#record-label").innerHTML = art(s);
  $("#mini-art").innerHTML = art(s);
  $("#now-title").textContent = $("#mini-title").textContent = s.title;
  $("#now-artist").textContent = $("#mini-artist").textContent = s.artist;
}
function syncNow() {
  const s = state.current;
  if (!s) return;
  const fav = state.favorites.has(s.id), b = $("#now-fav");
  b.hidden = false; b.dataset.fav = s.id; b.textContent = fav ? "♥" : "♡";
  b.classList.toggle("on", fav); b.setAttribute("aria-pressed", fav);
  $("#stage").classList.toggle("playing", state.playing);
  $("#mini-icon-play").hidden = state.playing;
  $("#mini-icon-pause").hidden = !state.playing;
}
let toastTimer;
function toast(msg) {
  $("#toast").textContent = msg; $("#toast").hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => ($("#toast").hidden = true), 1800);
}
function extras() {
  $("#count-library").textContent = `${SONGS.length} songs`;
  $("#count-history").textContent = `${state.history.length} played`;
  const s = state.current || SONGS[6];
  $("#feature").innerHTML = `<button type="button" class="feature-card" data-id="${s.id}">${art(s)}<span><small>${state.current ? "Play again" : "Start here"}</small><b>${s.title}</b>${s.artist}</span></button>`;
  const hits = $("#search-list").querySelectorAll("[data-id]").length;
  $("#search-count").textContent = `${hits} found`;
  $("#search-clear").hidden = !$("#search-input").value;
}
$("#search-input").addEventListener("input", extras);
$("#search-input").addEventListener("keydown", (e) => { if (e.key === "Enter") e.target.blur(); });
document.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-q], #search-clear");
  if (!chip) return;
  $("#search-input").value = chip.dataset.q || "";
  renderSearch(); extras();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.matches("li[data-id]")) e.target.click();
  if (e.key === "Escape") $("#sheet-close").click();
  if (e.target.id === "bar" && e.key.startsWith("Arrow")) seek(e.key === "ArrowLeft" || e.key === "ArrowDown" ? -5 : 5);
});
$("#mini-play").addEventListener("click", () => setPlaying(!state.playing));
const fromHash = () => {
  const p = location.hash.slice(1) || "home";
  if (["home", "now", "search"].includes(p) && !$(`#page-${p}`).classList.contains("active")) go(p);
};
window.addEventListener("hashchange", fromHash);

try {
  const d = JSON.parse(localStorage.getItem("musicc")) || {};
  state.favorites = new Set(d.favorites || []);
  state.history = d.history || [];
  state.playlist = d.playlist || [];
  state.current = byId(d.current) || null;
  state.elapsed = d.elapsed || 0;
} catch (e) { /* start fresh */ }
renderAll();
if (state.current) {
  const s = state.current;
  showSong(s); syncNow(); updateBar();
  $("#now-name").textContent = `${s.title} · ${s.artist}`;
  $("#t-len").textContent = fmt(s.len);
  $("#lyrics").textContent = LYRICS[s.id];
  if (s.src) { state.audio.src = s.src; state.audio.currentTime = state.elapsed; }
}
fromHash();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

/* ---------- Uploaded songs (kept on this device) ---------- */
const saved = (() => { try { return JSON.parse(localStorage.getItem("musicc")) || {}; } catch (e) { return {}; } })();
const db = new Promise((ok, no) => {
  const r = indexedDB.open("musicc-uploads", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("songs", { keyPath: "id" });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
const store = async (mode, run) => {
  const d = await db;
  return new Promise((ok, no) => {
    const t = d.transaction("songs", mode), r = run(t.objectStore("songs"));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => no(t.error);
  });
};
const clean = (v) => v.replace(/[<>"]/g, "").trim();
function addToCatalog(u) {
  SONGS.push({ id: u.id, title: u.title, artist: u.artist, len: u.len, hue: u.id % 360, src: URL.createObjectURL(u.file), image: u.cover ? URL.createObjectURL(u.cover) : "", mine: true });
  LYRICS[u.id] = "Lyrics aren't available for this song.";
}
function listMine() {
  $("#add-mine").innerHTML = SONGS.filter((s) => s.mine)
    .map((s) => `<li><span>${s.title}</span><button type="button" class="chip" data-cover="${s.id}">Change cover</button><button type="button" class="chip" data-remove="${s.id}">Remove</button></li>`).join("");
}
$("#add-toggle").addEventListener("click", () => {
  const f = $("#add-form");
  f.hidden = !f.hidden;
  $("#add-toggle").setAttribute("aria-expanded", !f.hidden);
});
/* Reads title, artist and cover art from an MP3's ID3 tags (v2.3 / v2.4) */
async function readTags(file) {
  const out = {};
  try {
    const head = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (String.fromCharCode(...head.slice(0, 3)) !== "ID3" || head[3] < 3) return out;
    const sync = (b, i) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3];
    const total = Math.min(sync(head, 6), 8e6);
    const b = new Uint8Array(await file.slice(10, 10 + total).arrayBuffer());
    const dv = new DataView(b.buffer);
    const text = (enc, from, to) => new TextDecoder(["latin1", "utf-16", "utf-16be", "utf-8"][enc] || "utf-8").decode(b.slice(from, to)).replace(/\0+$/, "").trim();
    for (let i = 0; i + 10 < b.length;) {
      const id = String.fromCharCode(...b.slice(i, i + 4));
      const size = head[3] === 4 ? sync(b, i + 4) : dv.getUint32(i + 4);
      if (!size || !/^[A-Z0-9]{4}$/.test(id)) break;
      const s = i + 10, e = s + size;
      if (id === "TIT2") out.title = text(b[s], s + 1, e);
      if (id === "TPE1") out.artist = text(b[s], s + 1, e);
      if (id === "APIC" && !out.cover) {
        const enc = b[s];
        let p = s + 1;
        while (b[p]) p++;
        const mime = text(0, s + 1, p);
        p += 2;
        if (enc === 1 || enc === 2) { while (p + 1 < e && (b[p] || b[p + 1])) p += 2; p += 2; }
        else { while (b[p]) p++; p++; }
        out.cover = new Blob([b.slice(p, e)], { type: mime.includes("/") ? mime : "image/jpeg" });
      }
      i = e;
    }
  } catch (x) { /* no readable tags */ }
  return out;
}
/* Last resort: look the song up online (needs a connection) */
async function lookupCover(title, artist) {
  try {
    const q = encodeURIComponent(`${title} ${artist === "Unknown artist" ? "" : artist}`);
    const r = await (await fetch(`https://itunes.apple.com/search?term=${q}&entity=song&limit=1`, { signal: AbortSignal.timeout(4000) })).json();
    const hit = r.results[0];
    if (!hit || !hit.trackName.toLowerCase().includes(title.toLowerCase())) return null;
    return await (await fetch(hit.artworkUrl100.replace("100x100", "600x600"), { signal: AbortSignal.timeout(6000) })).blob();
  } catch (x) { return null; }
}
let tagCover = null;
$("#add-file").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  tagCover = null;
  if (!f) return;
  const tags = await readTags(f);
  tagCover = tags.cover || null;
  const set = (el, v) => { if (!el.value || el.dataset.auto) { el.value = v || ""; el.dataset.auto = "1"; } };
  set($("#add-title"), tags.title || f.name.replace(/\.[^.]+$/, ""));
  set($("#add-artist"), tags.artist);
  $("#add-note").textContent = tagCover ? "Found the cover art inside this file." : "No cover art in this file. Choose an image, or one will be looked up.";
});
["#add-title", "#add-artist"].forEach((s) => $(s).addEventListener("input", (e) => delete e.target.dataset.auto));
$("#add-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const file = $("#add-file").files[0], title = clean($("#add-title").value), err = $("#add-error");
  err.textContent = !file ? "Choose an audio file." : !title ? "Enter a song title." : "";
  if (err.textContent) return;
  $("#add-save").disabled = true;
  const len = await new Promise((ok) => {
    const a = new Audio(), url = URL.createObjectURL(file);
    const done = (n) => { URL.revokeObjectURL(url); ok(n); };
    a.onloadedmetadata = () => done(Math.floor(a.duration));
    a.onerror = () => done(0);
    a.preload = "metadata";
    a.src = url;
  });
  if (!len || !isFinite(len)) err.textContent = "That file couldn't be read. Try an MP3 or M4A.";
  else {
    const artist = clean($("#add-artist").value) || "Unknown artist";
    const cover = $("#add-cover").files[0] || tagCover || await lookupCover(title, artist);
    const u = { id: Date.now(), title, artist, len, file, cover };
    let kept = true;
    try { await store("readwrite", (s) => s.put(u)); } catch (x) { kept = false; }
    addToCatalog(u); renderAll(); listMine(); e.target.reset(); tagCover = null; $("#add-note").textContent = "";
    toast(kept ? "Song saved" : "Added until you close the app");
  }
  $("#add-save").disabled = false;
});
$("#add-mine").addEventListener("click", async (e) => {
  const c = e.target.closest("[data-cover]");
  if (c) { $("#cover-pick").dataset.id = c.dataset.cover; $("#cover-pick").click(); return; }
  const b = e.target.closest("[data-remove]");
  if (!b) return;
  if (b.textContent === "Remove") { b.textContent = "Tap to confirm"; return; }
  const id = Number(b.dataset.remove);
  try { await store("readwrite", (s) => s.delete(id)); } catch (x) { /* memory only */ }
  SONGS.splice(SONGS.findIndex((s) => s.id === id), 1);
  state.favorites.delete(id);
  state.history = state.history.filter((i) => i !== id);
  state.playlist = state.playlist.filter((i) => i !== id);
  if (state.current && state.current.id === id) { stopTimer(); state.audio.pause(); state.current = null; save(); location.reload(); return; }
  save(); renderAll(); listMine(); toast("Song removed");
});
store("readonly", (s) => s.getAll()).then((all) => {
  all.forEach(addToCatalog); renderAll(); listMine();
  const s = byId(saved.current);
  if (s && s.mine && !state.current) {
    state.current = s; state.elapsed = saved.elapsed || 0; state.audio.src = s.src; state.audio.currentTime = state.elapsed;
    showSong(s); syncNow(); updateBar(); renderQueue();
    $("#t-len").textContent = fmt(s.len); $("#lyrics").textContent = LYRICS[s.id];
    $("#mini").hidden = $("#page-now").classList.contains("active");
  }
}).catch(() => {});
$("#cover-pick").addEventListener("change", async (e) => {
  const f = e.target.files[0], id = Number(e.target.dataset.id);
  e.target.value = "";
  if (!byId(id)) return;
  if (!f || !f.type.startsWith("image/")) return toast("Choose an image file");
  try {
    const u = await store("readonly", (s) => s.get(id));
    u.cover = f;
    await store("readwrite", (s) => s.put(u));
  } catch (x) { /* memory only */ }
  byId(id).image = URL.createObjectURL(f);
  renderAll(); syncCurrentCover(id); toast("Cover updated");
});
function syncCurrentCover(id) {
  if (state.current && state.current.id === id) showSong(state.current);
}
