const API_BASE = "http://127.0.0.1:8765";

document.getElementById("app-root").innerHTML = `
  <main class="app">
    <section class="player-view" id="playerView">
      <div class="panel">
        <div class="jacket" id="jacket">
          <img id="artwork" class="artwork" alt="Artwork" />
          <span id="jacketFallback" class="jacket-fallback">♪</span>
        </div>

        <section class="content">
          <div class="title" id="title">取得待機中</div>

          <button type="button" class="artist artist-button" id="artist">
            Apple Musicで何か再生してください
          </button>

          <div class="album" id="album">Now Playing</div>

          <div class="progress-area">
            <div class="progress-time">
              <span id="positionText">0:00</span>
              <span id="endText">0:00</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" id="progressFill"></div>
            </div>
          </div>

          <div class="controls">
            <button id="volumeToggle" class="icon-button side" title="Volume" aria-label="Volume">
              <span class="icon-mask icon-volume"></span>
            </button>

            <button id="moreToggle" class="icon-button side" title="More" aria-label="More">
              <span class="icon-mask icon-more"></span>
            </button>

            <button id="previous" class="icon-button transport" title="Previous" aria-label="Previous">
              <span class="icon-mask icon-previous"></span>
            </button>

            <button id="playPause" class="icon-button play main" title="Play/Pause" aria-label="Play/Pause">
              <span id="playPauseIcon" class="icon-mask icon-pause"></span>
            </button>

            <button id="next" class="icon-button transport" title="Next" aria-label="Next">
              <span class="icon-mask icon-next"></span>
            </button>

            <button id="lyricsToggle" class="icon-button side" title="Lyrics" aria-label="Lyrics">
              <span class="icon-mask icon-lyrics"></span>
            </button>

            <button id="queueToggle" class="icon-button side" title="Queue" aria-label="Queue">
              <span class="icon-mask icon-queue"></span>
            </button>

            <span class="status" id="status">connecting...</span>
          </div>

          <div class="popover-row">
            <div class="volume-popover" id="volumePopover">
              <input id="volumeSlider" type="range" min="0" max="100" value="50" />
              <div class="volume-text" id="volumeText">50%</div>
            </div>

            <div class="more-popover" id="morePopover">
              <div class="popover-title">More</div>
              <div class="popover-text">追加メニューは今後実装予定です。</div>
            </div>

            <div class="lyrics-popover" id="lyricsPopover">
              <div class="popover-title">Lyrics</div>
              <div class="popover-text">歌詞表示は今後実装予定です。</div>
            </div>

            <div class="queue-popover" id="queuePopover">
              <div class="popover-title">Queue</div>
              <div class="popover-text">現在の構成では Apple Music の再生キュー取得は未対応です。</div>
            </div>
          </div>

          <div class="source" id="source">127.0.0.1:8765</div>
        </section>
      </div>
    </section>

    <section class="artist-view" id="artistView" hidden>
      <div class="artist-page">
        <header class="artist-header">
          <button id="backToPlayer" class="back-button" type="button" aria-label="Back">
            <span class="icon-mask icon-back"></span>
          </button>
          <div class="artist-name" id="artistPageName">Artist</div>
        </header>
        <section class="song-list" id="songList"></section>
      </div>
    </section>
  </main>
`;
const playerView = document.getElementById("playerView");
const artistView = document.getElementById("artistView");

const titleEl = document.getElementById("title");
const artistEl = document.getElementById("artist");
const albumEl = document.getElementById("album");
const statusEl = document.getElementById("status");
const sourceEl = document.getElementById("source");

const previousButton = document.getElementById("previous");
const playPauseButton = document.getElementById("playPause");
const playPauseIcon = document.getElementById("playPauseIcon");
const nextButton = document.getElementById("next");

const volumeToggleButton = document.getElementById("volumeToggle");
const moreToggleButton = document.getElementById("moreToggle");
const lyricsToggleButton = document.getElementById("lyricsToggle");
const queueToggleButton = document.getElementById("queueToggle");

const volumePopover = document.getElementById("volumePopover");
const morePopover = document.getElementById("morePopover");
const lyricsPopover = document.getElementById("lyricsPopover");
const queuePopover = document.getElementById("queuePopover");

const volumeSlider = document.getElementById("volumeSlider");
const volumeText = document.getElementById("volumeText");

const positionTextEl = document.getElementById("positionText");
const endTextEl = document.getElementById("endText");
const progressFillEl = document.getElementById("progressFill");
const progressTrackEl = document.querySelector(".progress-track");

const jacketEl = document.getElementById("jacket");
const artworkEl = document.getElementById("artwork");

const artistPageName = document.getElementById("artistPageName");
const songList = document.getElementById("songList");
const backToPlayerButton = document.getElementById("backToPlayer");

let lastArtworkKey = "";
let currentArtistName = "";
let volumeTimer = null;

let latestPositionSeconds = 0;
let latestEndSeconds = 0;
let canSeek = false;
let isSeeking = false;

function bindTap(element, handler) {
  let lastTap = 0;

  const wrapped = event => {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const now = Date.now();
    if (now - lastTap < 220) {
      return;
    }

    lastTap = now;
    handler(event);
  };

  element.addEventListener("pointerdown", wrapped);
  element.addEventListener("click", event => {
    if (window.PointerEvent) return;
    wrapped(event);
  });
  element.addEventListener("touchend", event => {
    if (window.PointerEvent) return;
    wrapped(event);
  }, { passive: false });
}

function hasOpenPopover() {
  return (
    volumePopover.classList.contains("is-open") ||
    morePopover.classList.contains("is-open") ||
    lyricsPopover.classList.contains("is-open") ||
    queuePopover.classList.contains("is-open")
  );
}

function syncPopoverShade() {
  document.body.classList.toggle("has-popover", hasOpenPopover());
}

function closeAllPopovers() {
  volumePopover.classList.remove("is-open");
  morePopover.classList.remove("is-open");
  lyricsPopover.classList.remove("is-open");
  queuePopover.classList.remove("is-open");
  syncPopoverShade();
}

function setButtonEnabled(button, enabled) {
  button.disabled = !enabled;
  button.classList.toggle("is-disabled", !enabled);
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }

    h /= 6;
  }

  return { h, s, l };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function toAccentColor(r, g, b, alpha) {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;
}

function applyArtworkThemeFromImage(img) {
  try {
    if (!img || !img.complete || !img.naturalWidth) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const width = 60;
    const height = 60;
    canvas.width = width;
    canvas.height = height;

    ctx.drawImage(img, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height).data;
    const cols = 3;
    const rows = 3;
    const cellWidth = Math.floor(width / cols);
    const cellHeight = Math.floor(height / rows);
    const cells = [];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const startX = col * cellWidth;
        const startY = row * cellHeight;
        const endX = col === cols - 1 ? width : startX + cellWidth;
        const endY = row === rows - 1 ? height : startY + cellHeight;

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let sSum = 0;
        let lSum = 0;
        let count = 0;

        for (let y = startY; y < endY; y++) {
          for (let x = startX; x < endX; x++) {
            const i = (y * width + x) * 4;
            const r = imageData[i];
            const g = imageData[i + 1];
            const b = imageData[i + 2];
            const a = imageData[i + 3];

            if (a < 128) continue;

            const hsl = rgbToHsl(r, g, b);

            rSum += r;
            gSum += g;
            bSum += b;
            sSum += hsl.s;
            lSum += hsl.l;
            count++;
          }
        }

        if (count === 0) continue;

        const avgR = rSum / count;
        const avgG = gSum / count;
        const avgB = bSum / count;
        const avgS = sSum / count;
        const avgL = lSum / count;

        let lightnessWeight = 1.0;
        if (avgL < 0.12 || avgL > 0.90) {
          lightnessWeight = 0.35;
        } else if (avgL < 0.18 || avgL > 0.82) {
          lightnessWeight = 0.65;
        }

        const centerBoost = row === 1 && col === 1 ? 1.12 : 1.0;
        const score = avgS * 100 * lightnessWeight * centerBoost;

        cells.push({
          r: avgR,
          g: avgG,
          b: avgB,
          s: avgS,
          l: avgL,
          score
        });
      }
    }

    if (cells.length === 0) return;

    cells.sort((a, b) => b.score - a.score);

    const primary = cells[0];
    let secondary = cells.find(cell => {
      const colorDistance =
        Math.abs(cell.r - primary.r) +
        Math.abs(cell.g - primary.g) +
        Math.abs(cell.b - primary.b);

      return colorDistance > 45;
    });

    if (!secondary) {
      secondary = cells[Math.min(1, cells.length - 1)] || primary;
    }

    const p = rgbToHsl(primary.r, primary.g, primary.b);
    const s = rgbToHsl(secondary.r, secondary.g, secondary.b);

    const primaryBoost = {
      r: clamp(primary.r * (1 + p.s * 0.10), 0, 255),
      g: clamp(primary.g * (1 + p.s * 0.10), 0, 255),
      b: clamp(primary.b * (1 + p.s * 0.10), 0, 255)
    };

    const secondaryBoost = {
      r: clamp(secondary.r * (1 + s.s * 0.08), 0, 255),
      g: clamp(secondary.g * (1 + s.s * 0.08), 0, 255),
      b: clamp(secondary.b * (1 + s.s * 0.08), 0, 255)
    };

    document.body.style.setProperty("--bg-accent-1", toAccentColor(primaryBoost.r, primaryBoost.g, primaryBoost.b, 0.46));
    document.body.style.setProperty("--bg-accent-2", toAccentColor(secondaryBoost.r, secondaryBoost.g, secondaryBoost.b, 0.28));
  } catch (error) {
    console.log("theme apply failed", error);
  }
}

artworkEl.addEventListener("load", () => {
  applyArtworkThemeFromImage(artworkEl);
});

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }

  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;

  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function updateProgressVisual(positionSeconds, endSeconds) {
  const percent = endSeconds > 0
    ? Math.max(0, Math.min(100, positionSeconds / endSeconds * 100))
    : 0;

  progressFillEl.style.width = `${percent}%`;
  positionTextEl.textContent = formatTime(positionSeconds);
  endTextEl.textContent = formatTime(endSeconds);
}

async function seekTo(positionSeconds) {
  if (!canSeek || latestEndSeconds <= 0) {
    return;
  }

  const clamped = Math.max(0, Math.min(latestEndSeconds, positionSeconds));

  try {
    await fetch(`${API_BASE}/api/seek`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        positionSeconds: clamped
      })
    });

    latestPositionSeconds = clamped;
    updateProgressVisual(latestPositionSeconds, latestEndSeconds);

    setTimeout(refreshNowPlaying, 250);
  } catch (error) {
    console.log(error);
  }
}

function getSeekSecondsFromEvent(event) {
  const rect = progressTrackEl.getBoundingClientRect();

  let clientX = event.clientX;

  if (clientX === undefined && event.touches && event.touches.length > 0) {
    clientX = event.touches[0].clientX;
  }

  if (clientX === undefined && event.changedTouches && event.changedTouches.length > 0) {
    clientX = event.changedTouches[0].clientX;
  }

  if (clientX === undefined || rect.width <= 0) {
    return latestPositionSeconds;
  }

  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));

  return ratio * latestEndSeconds;
}

function beginSeek(event) {
  if (!canSeek || latestEndSeconds <= 0) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();

  isSeeking = true;
  progressTrackEl.classList.add("is-seeking");

  if (event.pointerId !== undefined && progressTrackEl.setPointerCapture) {
    progressTrackEl.setPointerCapture(event.pointerId);
  }

  const seconds = getSeekSecondsFromEvent(event);
  latestPositionSeconds = seconds;
  updateProgressVisual(latestPositionSeconds, latestEndSeconds);
}

function moveSeek(event) {
  if (!isSeeking) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();

  const seconds = getSeekSecondsFromEvent(event);
  latestPositionSeconds = seconds;
  updateProgressVisual(latestPositionSeconds, latestEndSeconds);
}

async function endSeek(event) {
  if (!isSeeking) {
    return;
  }

  event.preventDefault();
  event.stopPropagation();

  isSeeking = false;
  progressTrackEl.classList.remove("is-seeking");

  const seconds = getSeekSecondsFromEvent(event);
  latestPositionSeconds = seconds;
  updateProgressVisual(latestPositionSeconds, latestEndSeconds);

  await seekTo(seconds);
}

async function refreshNowPlaying() {
  try {
    const response = await fetch(`${API_BASE}/api/nowplaying`, { cache: "no-store" });
    const data = await response.json();

    if (!data.hasSession) {
      titleEl.textContent = "未再生";
      artistEl.textContent = "Apple Musicで何か再生してください";
      albumEl.textContent = "No active media session";
      statusEl.textContent = "idle";
      sourceEl.textContent = "";
      positionTextEl.textContent = "0:00";
      endTextEl.textContent = "0:00";
      progressFillEl.style.width = "0%";

      latestPositionSeconds = 0;
      latestEndSeconds = 0;
      canSeek = false;
      isSeeking = false;

      if (progressTrackEl) {
        progressTrackEl.classList.add("is-disabled");
        progressTrackEl.classList.remove("is-seeking");
      }

      jacketEl.classList.remove("has-artwork");
      artworkEl.removeAttribute("src");
      lastArtworkKey = "";
      currentArtistName = "";
      setButtonEnabled(previousButton, false);
      setButtonEnabled(nextButton, false);
      setButtonEnabled(playPauseButton, false);
      return;
    }

    titleEl.textContent = data.title || "Unknown Title";
    artistEl.textContent = data.artist || "Unknown Artist";
    currentArtistName = data.artist || "";
    albumEl.textContent = data.album || "";
    statusEl.textContent = data.playbackStatus || "";
    sourceEl.textContent = data.source || "";

    latestPositionSeconds = Number(data.positionSeconds || 0);
    latestEndSeconds = Number(data.endSeconds || 0);
    canSeek = data.canSeek === true;

    if (progressTrackEl) {
      progressTrackEl.classList.toggle("is-disabled", !canSeek);
    }

    if (!isSeeking) {
      updateProgressVisual(latestPositionSeconds, latestEndSeconds);
    }

    playPauseIcon.classList.toggle("icon-pause", data.playbackStatus === "Playing");
    playPauseIcon.classList.toggle("icon-play", data.playbackStatus !== "Playing");

    setButtonEnabled(previousButton, data.canPrevious !== false);
    setButtonEnabled(nextButton, data.canNext !== false);
    setButtonEnabled(playPauseButton, data.canPlayPause !== false);

    const artworkKey = `${data.title || ""}|${data.artist || ""}`;

    if (data.hasArtwork && artworkKey !== lastArtworkKey) {
      artworkEl.src = `${API_BASE}/api/artwork?key=${encodeURIComponent(artworkKey)}&t=${Date.now()}`;
      jacketEl.classList.add("has-artwork");
      lastArtworkKey = artworkKey;

      if (artworkEl.complete && artworkEl.naturalWidth) {
        applyArtworkThemeFromImage(artworkEl);
      }
    }

    if (!data.hasArtwork) {
      jacketEl.classList.remove("has-artwork");
      artworkEl.removeAttribute("src");
      lastArtworkKey = "";
    }
  } catch (error) {
    titleEl.textContent = "JSエラー";
    artistEl.textContent = String(error);
    albumEl.textContent = "";
    statusEl.textContent = "error";
    sourceEl.textContent = String(error);
    console.error(error);
  }
}

async function postAction(path) {
  await fetch(`${API_BASE}${path}`, { method: "POST" });
  await refreshNowPlaying();
}

async function refreshVolume() {
  try {
    const response = await fetch(`${API_BASE}/api/volume`, { cache: "no-store" });
    const data = await response.json();

    if (!data.ok) return;

    volumeSlider.value = data.volumePercent;
    volumeText.textContent = `${data.volumePercent}%`;
  } catch (error) {
    console.log(error);
  }
}

async function setVolume(percent) {
  const normalized = Math.max(0, Math.min(100, Number(percent))) / 100;

  try {
    const response = await fetch(`${API_BASE}/api/volume`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        volume: normalized
      })
    });

    const data = await response.json();

    if (!data.ok) return;

    volumeSlider.value = data.volumePercent;
    volumeText.textContent = `${data.volumePercent}%`;
  } catch (error) {
    console.log(error);
  }
}

function showPlayerView(push = true) {
  artistView.hidden = true;
  playerView.hidden = false;

  if (push) {
    history.pushState({}, "", "/");
  }
}

async function showArtistView(artistName, push = true) {
  if (!artistName) {
    return;
  }

  playerView.hidden = true;
  artistView.hidden = false;
  artistPageName.textContent = artistName;
  songList.innerHTML = `<div class="empty">読み込み中...</div>`;

  if (push) {
    history.pushState({}, "", `/artist?name=${encodeURIComponent(artistName)}`);
  }

  try {
    const response = await fetch(`${API_BASE}/api/artist-songs?name=${encodeURIComponent(artistName)}`, { cache: "no-store" });
    const data = await response.json();

    if (!data.ok || !data.songs || data.songs.length === 0) {
      songList.innerHTML = `
        <div class="empty">
          曲一覧を取得できませんでした。<br>
          アーティスト名の表記ゆれ、またはiTunes Search API側の検索結果不足の可能性があります。
        </div>
      `;
      return;
    }

    songList.innerHTML = data.songs.map(song => `
      <button type="button" class="song-card" data-url="${escapeHtml(song.url || "")}">
        <img src="${escapeHtml(song.artwork || "")}" alt="" />
        <div class="song-info">
          <div class="song-title">${escapeHtml(song.title || "Unknown Title")}</div>
          <div class="song-album">${escapeHtml(song.album || "")}</div>
        </div>
      </button>
    `).join("");

    document.querySelectorAll(".song-card").forEach(card => {
      bindTap(card, () => openSong(card));
    });
  } catch (error) {
    songList.innerHTML = `<div class="empty">曲一覧の取得に失敗しました。</div>`;
  }
}

async function openSong(card) {
  const url = card.dataset.url;

  if (!url || url === "#") {
    return;
  }

  try {
    await fetch(`${API_BASE}/api/open-url`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ url })
    });
  } catch (error) {
    console.log(error);
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

bindTap(previousButton, () => postAction("/api/previous"));
bindTap(playPauseButton, () => postAction("/api/playpause"));
bindTap(nextButton, () => postAction("/api/next"));

progressTrackEl.addEventListener("pointerdown", beginSeek);
progressTrackEl.addEventListener("pointermove", moveSeek);
progressTrackEl.addEventListener("pointerup", endSeek);
progressTrackEl.addEventListener("pointercancel", endSeek);

progressTrackEl.addEventListener("click", event => {
  if (window.PointerEvent) {
    return;
  }

  const seconds = getSeekSecondsFromEvent(event);
  seekTo(seconds);
});

bindTap(artistEl, () => {
  if (!currentArtistName) {
    return;
  }

  showArtistView(currentArtistName);
});

bindTap(volumeToggleButton, async () => {
  const willOpen = !volumePopover.classList.contains("is-open");
  closeAllPopovers();

  if (willOpen) {
    volumePopover.classList.add("is-open");
    syncPopoverShade();
    await refreshVolume();
  }
});

bindTap(moreToggleButton, () => {
  const willOpen = !morePopover.classList.contains("is-open");
  closeAllPopovers();

  if (willOpen) {
    morePopover.classList.add("is-open");
    syncPopoverShade();
  }
});

bindTap(lyricsToggleButton, () => {
  const willOpen = !lyricsPopover.classList.contains("is-open");
  closeAllPopovers();

  if (willOpen) {
    lyricsPopover.classList.add("is-open");
    syncPopoverShade();
  }
});

bindTap(queueToggleButton, () => {
  const willOpen = !queuePopover.classList.contains("is-open");
  closeAllPopovers();

  if (willOpen) {
    queuePopover.classList.add("is-open");
    syncPopoverShade();
  }
});

bindTap(backToPlayerButton, () => showPlayerView());

volumeSlider.addEventListener("input", () => {
  volumeText.textContent = `${volumeSlider.value}%`;

  clearTimeout(volumeTimer);
  volumeTimer = setTimeout(() => {
    setVolume(volumeSlider.value);
  }, 80);
});

volumeSlider.addEventListener("change", () => {
  setVolume(volumeSlider.value);
});

window.addEventListener("popstate", () => {
  const url = new URL(location.href);

  if (url.pathname === "/artist") {
    showArtistView(url.searchParams.get("name") || "", false);
  } else {
    showPlayerView(false);
  }
});

const initialUrl = new URL(location.href);
if (initialUrl.pathname === "/artist") {
  showArtistView(initialUrl.searchParams.get("name") || "", false);
}

refreshNowPlaying();
refreshVolume();
setInterval(refreshNowPlaying, 1000);
