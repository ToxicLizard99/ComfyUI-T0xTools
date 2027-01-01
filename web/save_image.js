// Save Image (T0xTools): Preview | Save switch, Folder (Explorer picker + reload) and Name, then a picture area that fills
// the node at whatever size it is given, and the Save Disk / Save Output / Copy / Open buttons plus "open the save folder".
// The node never resizes itself when pictures arrive: the area repaints inside the same box. Comfy's own preview on the
// node is switched off with its own flag (hideOutputImages), while the pictures are still reported so the jobs list,
// history and assets panel show them.
import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const MIN_H = 300;  // panel minimum: switch, two fields, a usable picture area, the buttons
const ICON_FOLDER = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>`;
const ICON_RELOAD = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>`;
const ICON_OPEN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5 12 11l2.5 2.5"/></svg>`;
const ICON_GRID = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>`;

const CSS = `
.t0xt-si { --acc: #e7e9ec; --muted: #a3a9b1; --line: #353a41; display: flex; flex-direction: column; gap: 10px; padding: 6px 4px 8px;
  height: 100%; min-height: ${MIN_H}px; color: #e7e9ec; font: 12px Inter, "Segoe UI", system-ui, sans-serif; box-sizing: border-box; outline: none; }
.t0xt-si * { box-sizing: border-box; }
.t0xt-si button { cursor: pointer; }
.t0xt-si button:disabled { cursor: default; opacity: .45; }
.t0xt-si-top { display: flex; align-items: center; gap: 10px; flex: none; }
.t0xt-si-pill { display: flex; padding: 3px; background: #1c1f23; border: 1px solid var(--line); border-radius: 999px; flex: none; }
.t0xt-si-pill button { height: 24px; padding: 0 12px; border: none; border-radius: 999px; background: transparent; color: var(--muted); font: 600 12px Inter, sans-serif; }
.t0xt-si-pill button.on { background: var(--acc); color: #16181b; }
.t0xt-si-line { font-size: 11.5px; color: #8b929b; line-height: 1.35; min-width: 0; }
.t0xt-si-fields { display: grid; grid-template-columns: 48px minmax(0, 1fr) 30px 30px; gap: 6px; align-items: center; flex: none; }
.t0xt-si-fields > span { color: var(--muted); }
.t0xt-si select, .t0xt-si input { height: 30px; min-width: 0; width: 100%; background: #1c1f23; border: 1px solid var(--line); border-radius: 7px; padding: 0 8px;
  color: #e7e9ec; font: 12px "JetBrains Mono", Consolas, monospace; outline: none; }
.t0xt-si select:focus, .t0xt-si input:focus { border-color: var(--acc); }
.t0xt-si-name { grid-column: span 3; }
.t0xt-si-icon { height: 30px; border-radius: 7px; border: 1px solid var(--line); background: #1c1f23; padding: 0; color: var(--muted);
  display: flex; align-items: center; justify-content: center; }
.t0xt-si-icon:hover:not(:disabled) { color: #e7e9ec; }
.t0xt-si-note { font-size: 11.5px; color: #e5c07b; flex: none; }
.t0xt-si-area { flex: 1 1 0; min-height: 120px; position: relative; background: #17191c; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.t0xt-si-empty { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #7d848d; text-align: center; padding: 12px; }
.t0xt-si-grid { position: absolute; inset: 8px; display: grid; gap: 6px; grid-auto-rows: minmax(0, 1fr); }
.t0xt-si-cell { min-height: 0; min-width: 0; padding: 0; border: 1px solid var(--line); border-radius: 8px; background: #2b2f35; overflow: hidden;
  display: flex; align-items: center; justify-content: center; }
.t0xt-si-cell.sel { border-color: var(--acc); }
.t0xt-si-cell img, .t0xt-si-big img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
.t0xt-si-big { position: absolute; inset: 8px; padding: 0; border: none; background: transparent; display: flex; align-items: center; justify-content: center; }
.t0xt-si-corner { position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; border-radius: 6px; border: 1px solid var(--line);
  background: rgba(23,25,28,0.85); color: var(--muted); padding: 0; display: flex; align-items: center; justify-content: center; font: 600 12px Inter, sans-serif; }
.t0xt-si-count { position: absolute; left: 8px; bottom: 8px; padding: 2px 8px; border-radius: 999px; background: rgba(23,25,28,0.85);
  font: 11px "JetBrains Mono", Consolas, monospace; color: #c9ced4; }
.t0xt-si-toast { position: absolute; left: 10px; right: 10px; bottom: 10px; width: fit-content; margin: 0 auto; text-align: center; overflow-wrap: anywhere; padding: 5px 12px; border-radius: 7px; background: rgba(0,0,0,0.88);
  border: 1px solid var(--acc); font-size: 11.5px; color: #e7e9ec; pointer-events: none; }
.t0xt-si-btns { display: grid; grid-template-columns: repeat(4, minmax(max-content, 1fr)) 30px; gap: 6px; flex: none; }
.t0xt-si-btn { height: 30px; border-radius: 7px; border: 1px solid var(--line); background: #1c1f23; color: #e7e9ec;
  font: 600 12px Inter, sans-serif; white-space: nowrap; padding: 0 6px; }
.t0xt-si-btn:hover:not(:disabled) { border-color: #4d535c; }
.t0xt-si-btn.main { border-color: var(--acc); background: var(--acc); color: #16181b; }
.t0xt-si-name:disabled { color: #a3a9b1; border-style: dashed; text-overflow: ellipsis; cursor: not-allowed; }
/* belt and braces next to hideOutputImages: no second copy of the pictures from Comfy on this node */
.lg-node[data-node-type="T0xTools_SaveImage"] *:has(> [data-image-preview-grid]) { display: none !important; }`;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const icon = (svg, title) => { const b = el("button", "t0xt-si-icon"); b.type = "button"; b.innerHTML = svg; b.title = title; b.setAttribute("aria-label", title); return b; };
const viewURL = (f) => api.apiURL(`/view?filename=${encodeURIComponent(f.filename)}&subfolder=${encodeURIComponent(f.subfolder || "")}&type=${f.type || "output"}`);

async function getFolders(also) {
    try { const r = await api.fetchApi("/t0xtools/save/folders?also=" + encodeURIComponent(also || ""), { cache: "no-store" }); return r.ok ? await r.json() : ["(output)"]; } catch { return ["(output)"]; }
}
async function post(route, body) {
    const r = await api.fetchApi(route, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return r.json();
}
// whether this server can open Windows' folder picker (asked once per page)
let caps = null;
const getCaps = () => (caps ||= api.fetchApi("/t0xtools/save/caps").then((r) => r.json()).catch(() => ({ browse: false })));

function build(node) {
    const W = (n) => node.widgets.find((w) => w.name === n);
    const wFolder = W("folder"), wName = W("name"), wMode = W("mode");
    for (const w of [wFolder, wName, wMode]) if (w) { w.hidden = true; w.computeSize = () => [0, -4]; }
    node.hideOutputImages = true;

    const root = el("div", "t0xt-si");
    root.tabIndex = 0;
    let folders = ["(output)"], frames = [], sel = 0, big = false, strip = false, note = "", toastTimer = 0, diskOffset = 0, diskKey = "", canBrowse = false;

    const mode = () => (wMode?.value === "save" ? "save" : "preview");
    // a short confirmation over the pictures, added and removed in place (no redraw of the thumbnails)
    const flash = (t) => {
        root.querySelector(".t0xt-si-toast")?.remove();
        const area = root.querySelector(".t0xt-si-area");
        if (area) area.append(el("span", "t0xt-si-toast", t));
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => root.querySelector(".t0xt-si-toast")?.remove(), Math.min(5000, 1800 + Math.max(0, t.length - 40) * 40));  // a long path takes longer to read
    };
    const dirty = () => node.setDirtyCanvas(true, true);
    const current = () => frames[sel];
    // a deleted file's name is used again by the next run: without the time, the browser would show the old picture
    let shownAt = Date.now();
    const picURL = (f) => `${viewURL(f)}&t=${shownAt}`;
    // with a wire on "name", the name is the one the selected picture was made with; without it, what is in the field
    const wired = () => node.inputs?.find((i) => (i.widget?.name || i.name) === "name")?.link != null;
    const nameNow = () => (wired() && current()?.t0xt_name) || wName.value;

    // only ← → and Escape are the panel's; every other key (Ctrl+Enter, Ctrl+S, Delete…) still reaches ComfyUI
    root.addEventListener("keydown", (e) => {
        if (!frames.length || e.target.closest("input, select")) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            sel = (sel + (e.key === "ArrowRight" ? 1 : frames.length - 1)) % frames.length; big = true; render();
            e.preventDefault(); e.stopPropagation();
        } else if (e.key === "Escape" && big) { big = false; render(); e.stopPropagation(); }
    });

    const saveOutput = async () => {
        try {
            const r = await post("/t0xtools/save/keep", { frame: current(), folder: wFolder.value, name: nameNow() });
            flash(r.error || "Saved to " + r.saved);
        } catch { flash("Couldn't reach ComfyUI."); }
    };
    const saveDisk = async () => {
        let blob, suggested = "image.png";
        const key = `${wFolder.value}|${nameNow()}`;
        if (key !== diskKey) { diskKey = key; diskOffset = 0; }  // a new folder or name starts counting again
        try {
            blob = await (await fetch(picURL(current()))).blob();  // the file already carries the run's own workflow
            const q = `?folder=${encodeURIComponent(wFolder.value || "")}&name=${encodeURIComponent(nameNow() || "")}`;
            suggested = (await (await api.fetchApi("/t0xtools/save/next" + q)).json()).name;
            if (diskOffset) suggested = suggested.replace(/_(\d{5})_\.png$/, (m, n) => "_" + String(+n + diskOffset).padStart(5, "0") + "_.png");
        } catch { flash("Couldn't read the picture."); return; }
        if (typeof window.showSaveFilePicker === "function") {
            let handle = null;
            try {
                handle = await window.showSaveFilePicker({ suggestedName: suggested, types: [{ description: "PNG image", accept: { "image/png": [".png"] } }] });
                const w = await handle.createWritable(); await w.write(blob); await w.close();
                diskOffset += 1; flash("Saved: " + handle.name); return;
            } catch (e) {
                if (e?.name === "AbortError") return;
                try { await handle?.remove(); } catch {}
            }
        }
        const url = URL.createObjectURL(blob), a = Object.assign(document.createElement("a"), { href: url, download: suggested });
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1500);
        diskOffset += 1; flash("Saved to Downloads");
    };
    const copy = async () => {
        try {
            const blob = await (await fetch(picURL(current()))).blob();
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            flash("Copied to clipboard");
        } catch { flash("The browser didn't allow copying."); }
    };
    const open = () => window.open(picURL(current()), "_blank");
    const reveal = async () => {
        let r = {};
        try { r = await post("/t0xtools/save/reveal", { folder: wFolder.value }); } catch {}
        flash(r.ok ? "Opened the save folder" : r.elsewhere ? "Folders only open on the computer running ComfyUI" : r.missing ? "That folder doesn't exist" : "Couldn't open the save folder");
    };

    const render = () => {
        root.replaceChildren();
        const m = mode(), cur = wFolder.value || "(output)";

        const top = el("div", "t0xt-si-top"), pill = el("div", "t0xt-si-pill");
        for (const [id, label] of [["preview", "Preview"], ["save", "Save"]]) {
            const b = el("button", id === m ? "on" : "", label); b.type = "button";
            b.onclick = () => { if (wMode) wMode.value = id; dirty(); render(); };
            pill.append(b);
        }
        top.append(pill, el("span", "t0xt-si-line", m === "save" ? "Every run is saved to the folder below." : "Kept only when you press Save Output or Save Disk."));

        const fields = el("div", "t0xt-si-fields");
        // output's folders first, then folders anywhere on the computer (full paths: Desktop, Downloads, picked ones)
        const s = el("select"), list = folders.includes(cur) ? folders : [cur, ...folders];
        const isFull = (v) => /^([A-Za-z]:[\\/]|[\\/]|~)/.test(v);
        let divided = false;
        for (const v of list) {
            if (isFull(v) && !divided) { divided = true; const d = new Option("── on this computer ──", ""); d.disabled = true; s.append(d); }
            s.append(new Option(v + (folders.includes(v) ? "" : "  (not found)"), v, false, v === cur));
        }
        s.onchange = () => { wFolder.value = s.value; dirty(); render(); };
        const browse = icon(ICON_FOLDER, "Pick any folder in Windows' folder picker (you can make a new folder there too)");
        if (!canBrowse) browse.style.display = "none";
        browse.onclick = async () => {
            browse.disabled = true;
            try {
                const r = await post("/t0xtools/save/browse", { current: wFolder.value || "" });
                note = r.error || "";
                if (r.folder) { wFolder.value = r.folder; folders = await getFolders(r.folder); dirty(); }
            } catch { note = "Couldn't open the folder picker."; }
            render();
        };
        const reload = icon(ICON_RELOAD, "Reload the folder list (after making a new folder)");
        reload.onclick = async () => { folders = await getFolders(wFolder.value); flash("Folder list reloaded"); };
        const name = Object.assign(el("input", "t0xt-si-name"), { type: "text", value: wName.value || "image", spellcheck: false });
        const stemShown = (nameNow() || "image").trim() || "image";
        name.title = "Saves to " + (isFull(cur) ? `${cur.replace(/[\\/]+$/, "")}${cur.includes("\\") ? "\\" : "/"}${stemShown}_#####_.png` : `output/${cur === "(output)" ? "" : cur + "/"}${stemShown}_#####_.png`);
        // saved as you type, so a run started from the box uses what is in it; the panel redraws when you leave
        name.oninput = () => { wName.value = name.value.trim() || "image"; dirty(); };
        name.onchange = () => { wName.value = name.value.trim() || "image"; dirty(); render(); };
        if (wired()) {
            const made = current()?.t0xt_name;
            name.disabled = true;
            name.value = made ? `${made} (from the wire)` : "From the wire";
            name.title = (made ? name.title + "\n" : "") + "The name comes from the wire. Unplug it to type your own.";
        }
        fields.append(el("span", "", "Folder"), s, browse, reload, el("span", "", "Name"), name);

        const area = el("div", "t0xt-si-area");
        if (!frames.length) area.append(el("div", "t0xt-si-empty", "Run the workflow to see the pictures here."));
        else if (big) {
            const b = el("button", "t0xt-si-big"); b.type = "button"; b.title = "Click for the next picture";
            b.append(Object.assign(el("img"), { src: picURL(current()), alt: current().filename }));
            b.onclick = () => { sel = (sel + 1) % frames.length; render(); root.focus(); };
            const x = el("button", "t0xt-si-corner", "✕"); x.type = "button"; x.title = "Back to all pictures";
            x.onclick = () => { big = false; render(); };
            area.append(b, x, el("span", "t0xt-si-count", `${sel + 1} / ${frames.length}${frames.length > 1 ? " · ← → to flip" : ""}`));
        } else {
            const g = el("div", "t0xt-si-grid");
            const cols = frames.length === 1 ? 1 : strip ? frames.length : frames.length > 4 ? 3 : 2;
            g.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
            frames.forEach((f, i) => {
                const c = el("button", "t0xt-si-cell" + (i === sel ? " sel" : "")); c.type = "button"; c.title = "Enlarge";
                c.append(Object.assign(el("img"), { src: picURL(f), alt: f.filename, loading: "lazy" }));
                c.onclick = () => { sel = i; big = true; render(); root.focus(); };
                g.append(c);
            });
            area.append(g);
            if (frames.length > 1) {
                const t = icon(ICON_GRID, strip ? "Show as a grid" : "Show as a strip"); t.className = "t0xt-si-corner";
                t.onclick = () => { strip = !strip; render(); };
                area.append(t);
            }
        }

        const btns = el("div", "t0xt-si-btns");
        const defs = [
            ["Save Disk", "Save the selected picture anywhere on your computer, with the workflow inside", saveDisk, false],
            ["Save Output", m === "save" ? "Already saved: Save mode keeps every picture" : "Save the selected picture into the folder above", saveOutput, m === "save"],
            ["Copy", "Copy the selected picture to the clipboard", copy, false],
            ["Open", "Open the selected picture full size in a new tab", open, false],
        ];
        for (const [label, tip, fn, off] of defs) {
            const b = el("button", "t0xt-si-btn" + (label === "Save Output" && m === "preview" ? " main" : ""), label);
            b.type = "button"; b.title = tip; b.disabled = !frames.length || off; b.onclick = fn;
            btns.append(b);
        }
        const rv = icon(ICON_OPEN, "Open the save folder"); rv.onclick = reveal;
        btns.append(rv);

        root.append(top, fields, ...(note ? [el("div", "t0xt-si-note", note)] : []), area, btns);
        if (!canBrowse) fields.style.gridTemplateColumns = "48px minmax(0, 1fr) 30px";
        if (!canBrowse) name.style.gridColumn = "span 2";
    };

    const widget = node.addDOMWidget("save_panel", "t0xt_save_panel", root, { serialize: false, getMinHeight: () => MIN_H });
    widget.serialize = false;  // keeps the panel out of the saved workflow too
    // a flexible row: the panel fills whatever height the node has (Nodes 2.0), so pictures never resize the node
    widget.computeLayoutSize = () => ({ minHeight: MIN_H, minWidth: 320 });
    // on load or when coming back to this tab: the folder list, and the last run's pictures from ComfyUI's own store
    // (results that arrived while another workflow was open never reach onExecuted)
    node.t0xtRender = () => {
        const g = node.graph, inside = g && !(g.isRootGraph ?? g === app.graph);  // ComfyUI keeps a subgraph's results under "<subgraph>:<node>"
        const out = app.nodeOutputs?.[inside ? `${g.id}:${node.id}` : String(node.id)]?.images;
        if (Array.isArray(out) && out.length) { frames = out; shownAt = Date.now(); }
        return getFolders(wFolder.value).then((f) => { folders = f; render(); });
    };
    getCaps().then((c) => { canBrowse = !!c.browse; render(); });
    const plugged = node.onConnectionsChange;
    node.onConnectionsChange = function () { const r = plugged?.apply(this, arguments); requestAnimationFrame(render); return r; };  // once the wire is really in or out
    node.t0xtShow = (items) => { frames = items || []; shownAt = Date.now(); sel = Math.min(sel, Math.max(0, frames.length - 1)); if (!frames.length) big = false; render(); };
    if (node.size[1] < 520) node.setSize([Math.max(node.size[0], 380), 620]);
    getFolders(wFolder.value).then((f) => { folders = f; render(); });
    render();
}

app.registerExtension({
    name: "T0xTools.SaveImage",
    setup() {
        const style = document.createElement("style");
        style.textContent = CSS;
        document.head.append(style);
    },
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "T0xTools_SaveImage") return;
        const created = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            created?.apply(this, arguments);
            build(this);
        };
        const configured = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            configured?.apply(this, arguments);
            this.t0xtRender?.();
        };
        // classic renderer: it ignores hideOutputImages and brings Comfy's own preview back after a run, so drop it
        // every time the node is drawn
        const drawn = nodeType.prototype.onDrawBackground;
        nodeType.prototype.onDrawBackground = function () {
            this.imgs = null;
            const i = this.widgets?.findIndex((w) => w.name === "$$canvas-image-preview") ?? -1;
            if (i >= 0) this.widgets.splice(i, 1);
            return drawn?.apply(this, arguments);
        };
        const executed = nodeType.prototype.onExecuted;
        nodeType.prototype.onExecuted = function (output) {
            executed?.apply(this, arguments);
            this.imgs = null;  // classic renderer: no built-in preview over the panel either
            this.t0xtShow?.(output?.images);
        };
    },
});
