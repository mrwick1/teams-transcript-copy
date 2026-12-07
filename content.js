// Adds "Copy transcript" and "Download transcript" buttons to SharePoint Stream recording pages.
// The page URL holds the file path in the "id" query parameter. The shares API resolves it to
// the drive item, and the media/transcripts API returns the transcript JSON with speaker names.

// Firefox: content.fetch sends the request as the page, so SharePoint cookies apply.
const pageFetch = globalThis.content?.fetch ? (...a) => content.fetch(...a) : fetch;

async function getJson(url) {
  const res = await pageFetch(url, { credentials: "include", headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function loadTranscript() {
  const path = new URLSearchParams(location.search).get("id");
  if (!path) throw new Error("No recording id in the page URL.");
  const share = "u!" + btoa(unescape(encodeURIComponent(location.origin + path)))
    .replace(/=+$/, "").replace(/\//g, "_").replace(/\+/g, "-");
  const item = await getJson(`${location.origin}/_api/v2.1/shares/${share}/driveItem?$select=id,name,parentReference`);
  const list = await getJson(
    `${location.origin}/_api/v2.1/drives/${item.parentReference.driveId}/items/${item.id}/media/transcripts`
  );
  const t = list.value.find((x) => x.isDefault) || list.value[0];
  if (!t) throw new Error("This recording has no transcript.");
  const data = await getJson(t.temporaryDownloadUrl + "&format=json");

  // Join consecutive entries from the same speaker into one paragraph.
  const blocks = [];
  for (const e of data.entries) {
    const speaker = e.speakerDisplayName || "Unknown";
    const last = blocks[blocks.length - 1];
    if (last && last.speaker === speaker) last.text.push(e.text);
    else blocks.push({ speaker, text: [e.text] });
  }
  const text = blocks.map((b) => `${b.speaker}: ${b.text.join(" ")}`).join("\n\n") + "\n";
  return { text, name: item.name.replace(/\.[^.]+$/, "") };
}

async function run(button, action) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Loading…";
  try {
    const { text, name } = await loadTranscript();
    if (action === "copy") {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied ✓";
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
      a.download = `${name} - transcript.txt`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      button.textContent = "Downloaded ✓";
    }
  } catch (err) {
    console.error("[Teams Transcript Copy]", err);
    alert(`Transcript failed: ${err.message}`);
  }
  setTimeout(() => { button.textContent = label; button.disabled = false; }, 2000);
}

const bar = document.createElement("div");
bar.style.cssText =
  "position:fixed;bottom:16px;right:16px;z-index:2147483647;display:flex;gap:8px;font:14px Segoe UI,sans-serif";
for (const [label, action] of [["Copy transcript", "copy"], ["Download transcript", "download"]]) {
  const b = document.createElement("button");
  b.textContent = label;
  b.style.cssText =
    "padding:8px 12px;border:0;border-radius:6px;background:#5b5fc7;color:#fff;cursor:pointer;box-shadow:0 2px 6px #0004";
  b.onclick = () => run(b, action);
  bar.append(b);
}
document.body.append(bar);
