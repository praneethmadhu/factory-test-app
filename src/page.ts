/** The one page of the app: pick a clip, read its notes, add a note, mark notes resolved. */
export const PAGE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Clip Notes</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 720px; margin: 2rem auto; padding: 0 1rem; color: #1c1c1c; }
  h1 { font-size: 1.4rem; }
  form { display: grid; gap: .5rem; margin: 1rem 0; }
  label { display: grid; gap: .2rem; font-size: .9rem; }
  input, textarea, button { font: inherit; padding: .4rem .6rem; }
  ul { list-style: none; padding: 0; }
  li { border-top: 1px solid #ddd; padding: .6rem 0; display: flex; gap: .8rem; align-items: baseline; }
  li.resolved .text { text-decoration: line-through; color: #777; }
  .tc { font-family: ui-monospace, monospace; }
  #status { min-height: 1.5rem; color: #a40000; }
</style>
</head>
<body>
<h1>Clip Notes</h1>
<form id="clip-form">
  <label>Clip name <input id="clip" name="clip" required value="scene-01"></label>
  <button type="submit">Show notes</button>
</form>
<p id="summary"></p>
<ul id="notes"></ul>
<form id="note-form">
  <label>Timecode (HH:MM:SS:FF) <input id="timecode" name="timecode" required placeholder="00:00:10:00"></label>
  <label>Note <textarea id="text" name="text" required rows="2"></textarea></label>
  <button type="submit">Add note</button>
</form>
<p id="status" role="status"></p>
<script>
const clipInput = document.getElementById("clip");
const list = document.getElementById("notes");
const summary = document.getElementById("summary");
const status = document.getElementById("status");

async function load() {
  const clip = encodeURIComponent(clipInput.value);
  const [notesRes, statsRes] = await Promise.all([fetch("/notes?clip=" + clip), fetch("/stats?clip=" + clip)]);
  const data = await notesRes.json();
  const stats = await statsRes.json();
  summary.textContent = stats.total + " notes, " + stats.open + " open";
  list.replaceChildren(...data.notes.map(renderNote));
}

function renderNote(note) {
  const item = document.createElement("li");
  if (note.resolved) item.className = "resolved";
  const tc = document.createElement("span");
  tc.className = "tc";
  tc.textContent = note.timecode;
  const text = document.createElement("span");
  text.className = "text";
  text.textContent = note.text;
  const button = document.createElement("button");
  button.textContent = note.resolved ? "Reopen" : "Resolve";
  button.addEventListener("click", async () => {
    await fetch("/notes/" + note.id, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ resolved: !note.resolved }),
    });
    load();
  });
  item.append(tc, text, button);
  return item;
}

document.getElementById("clip-form").addEventListener("submit", (event) => { event.preventDefault(); load(); });
document.getElementById("note-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  status.textContent = "";
  const res = await fetch("/notes", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      clip: clipInput.value,
      timecode: document.getElementById("timecode").value,
      text: document.getElementById("text").value,
    }),
  });
  if (!res.ok) { status.textContent = (await res.json()).error; return; }
  document.getElementById("text").value = "";
  load();
});
load();
</script>
</body>
</html>`;
