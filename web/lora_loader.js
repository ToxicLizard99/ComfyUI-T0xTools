// LoRA Loader (T0xTools): grown from the old T0x LoRA Stack, plus a tick per row, drag to reorder, a library grouped by
// subfolder, an info panel (trigger words read from the file, optional Civitai lookup with preview), trigger words as
// plain text with the file's words one click away, a memory setting, and pass-through when nothing is ticked.
// Everything lives in the node's lora_state widget as JSON: { rows: [{ id, name, strength, clip_strength, on, triggers,
// open }], memory, strength, step, separate, separator, checked }. Only rows, separate, separator and memory reach the node.
import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

const CSS = `
.t0xt-ls { --acc: #e7e9ec; --on: #8fd694; --acc2: #e7e9ec; --fill: #e7e9ec; --field: #1c1f23; --line: #353a41; --sep: transparent; --muted: #a3a9b1; --dim: #5d646d;
  display: flex; flex-direction: column; gap: 8px; padding: 4px 2px 8px; color: #e7e9ec; font: 12px Inter, "Segoe UI", system-ui, sans-serif; box-sizing: border-box; }
.t0xt-ls * { box-sizing: border-box; }
.t0xt-ls-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.t0xt-ls-sp { flex: 1; }
.t0xt-ls-btn { height: 28px; padding: 0 10px; border-radius: 7px; border: 1px solid #3a3f46; background: #1c1f23; color: #e7e9ec; font: 500 12px Inter, sans-serif; cursor: pointer; white-space: nowrap; }
.t0xt-ls-btn:hover { border-color: #4a5058; }
.t0xt-ls-tb { height: 30px; padding: 0 11px; border-radius: 7px; border: 1px solid #3a3f46; background: #1c1f23; color: #e7e9ec; font: 500 12px Inter, sans-serif;
  display: flex; align-items: center; gap: 7px; cursor: pointer; white-space: nowrap; }
.t0xt-ls-tb:hover { border-color: #4a5058; }
.t0xt-ls-tb.active { border-color: var(--acc); }
.t0xt-ls-tb.primary { border: none; background: var(--fill); color: #16181b; font-weight: 600; }
.t0xt-ls-tb.primary:hover { background: #a6e3aa; }
.t0xt-ls-tb b { font-size: 15px; line-height: 1; font-weight: 600; }
.t0xt-ls-pass { padding: 8px 10px; border-radius: 7px; background: #1c1f23; color: #c4c9cf; font-size: 12px; }
.t0xt-ls-list { display: flex; flex-direction: column; background: #17191c; border: 1px solid #353a41; border-radius: 10px; padding: 4px 0; overflow: hidden; }
.t0xt-ls-row { display: grid; grid-template-columns: 30px 22px minmax(0, 1fr) var(--strw, 64px) 26px 26px 26px; gap: 4px; align-items: center; padding: 4px 10px 4px 0; }
.t0xt-ls-row.on { background: transparent; }
.t0xt-ls-row + .t0xt-ls-row { border-top: 1px solid var(--sep); }
.t0xt-ls-row.dragging { opacity: 0.35; }
.t0xt-ls-row.over { background: #2b2f35; }
.t0xt-ls-row.off .t0xt-ls-name, .t0xt-ls-row.off .t0xt-ls-str { opacity: 0.5; }
.t0xt-ls-grip { color: var(--dim); cursor: grab; user-select: none; font: 12px "JetBrains Mono", Consolas, monospace; text-align: right; padding-right: 6px; }
.t0xt-ls-row:hover .t0xt-ls-grip { color: var(--acc); }
.t0xt-ls-circle { width: 18px; height: 18px; border-radius: 50%; border: 1.5px solid var(--dim); background: transparent; color: #17161c; padding: 0;
  font: 800 10px Inter, sans-serif; line-height: 1; display: flex; align-items: center; justify-content: center; cursor: pointer; flex: none; }
.t0xt-ls-circle.on { background: var(--on); border-color: var(--on); }
.t0xt-ls-circle.part { background: transparent; border-color: #c9ced4; color: #c9ced4; }
.t0xt-ls-tb .t0xt-ls-circle { width: 15px; height: 15px; font-size: 9px; }
.t0xt-ls-name { min-width: 0; border: none; background: transparent; padding: 0; color: #e7e9ec; font: 12.5px Inter, sans-serif; cursor: pointer; text-align: left;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.t0xt-ls-name:hover { color: var(--acc2); }
.t0xt-ls-name.empty { color: var(--muted); font-style: italic; }
.t0xt-ls-name.missing { color: #e8a0a0; }
.t0xt-ls-str { display: grid; grid-template-columns: 13px minmax(0, 1fr); height: 26px; background: var(--field); border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
.t0xt-ls-str:focus-within { border-color: var(--acc); }
.t0xt-ls-arrows { display: flex; flex-direction: column; border-right: 1px solid var(--line); }
.t0xt-ls-arrows button { flex: 1; border: none; background: transparent; color: var(--muted); padding: 0; font: 7px Inter, sans-serif; line-height: 1; cursor: pointer; }
.t0xt-ls-arrows button:hover { color: var(--acc); background: #2b2f35; }
.t0xt-ls-str input { width: 100%; min-width: 0; border: none; background: transparent; padding: 0 6px 0 3px; color: var(--acc2); font: 500 12px "JetBrains Mono", Consolas, monospace;
  text-align: right; outline: none; }
.t0xt-ls-str.hot input { color: #e5c07b; }
.t0xt-ls-str2 { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.t0xt-ls-ic { height: 26px; border-radius: 6px; border: none; background: transparent; color: var(--muted); padding: 0; cursor: pointer;
  display: flex; align-items: center; justify-content: center; font: 700 12px Georgia, serif; }
.t0xt-ls-ic:hover { background: #2b2f35; color: #e7e9ec; }
.t0xt-ls-ic.i { font-style: italic; }
.t0xt-ls-ic.active { color: var(--acc); }
.t0xt-ls-x { font: 12px Inter, sans-serif; color: #7d848d; }
.t0xt-ls-trig { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 6px; padding: 4px 0 2px 36px; }
.t0xt-ls-th { display: flex; align-items: center; gap: 8px; }
.t0xt-ls-th b { font: 600 11px Inter, sans-serif; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; }
.t0xt-ls-badge { font: 500 10.5px Consolas, monospace; padding: 1px 7px; border-radius: 999px; background: #2c2d35; color: #8a8797; }
.t0xt-ls-badge.on { background: #2b2f35; color: var(--acc2); }
.t0xt-ls-chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.t0xt-ls-chips > span { font-size: 11px; color: #7d7a8a; }
.t0xt-ls-chip { font: 11.5px Consolas, monospace; padding: 2px 8px; border-radius: 6px; border: 1px dashed #5d646d; background: transparent; color: var(--acc2); cursor: pointer; }
.t0xt-ls-chip.used { border-color: #3a3b45; color: #7d848d; cursor: default; }
.t0xt-ls-chip.civ { border-style: dotted; }
.t0xt-ls-ta { width: 100%; resize: vertical; min-height: 44px; background: #17191c; color: #e7e9ec; border: 1px solid #353a41; border-radius: 10px;
  padding: 8px 12px; font: 12px/1.6 Consolas, "JetBrains Mono", monospace; outline: none; }
.t0xt-ls-ta:focus { border-color: var(--acc); }
.t0xt-pop { --on: #8fd694; --dim: #5d646d; position: fixed; z-index: 10000; width: 330px; max-height: 80vh; overflow: auto; background: #23262b; border: 1px solid #353a41; border-radius: 10px;
  box-shadow: 0 14px 34px rgba(0,0,0,0.55); color: #e7e9ec; font: 12px Inter, "Segoe UI", sans-serif; }
.t0xt-pop * { box-sizing: border-box; }
.t0xt-pop-h { font: 600 11px Inter, sans-serif; text-transform: uppercase; letter-spacing: 0.08em; color: #a3a9b1; }
.t0xt-pop-search { width: 100%; background: #15161b; border: 1px solid #2c2d35; border-radius: 6px; padding: 6px 8px; color: #e7e9ec; font: 12px Inter, sans-serif; outline: none; }
.t0xt-pop-folder { display: flex; align-items: center; gap: 8px; width: 100%; padding: 6px 12px; border: none; background: transparent; color: #e7e9ec; font: 600 12px Inter, sans-serif; cursor: pointer; text-align: left; }
.t0xt-pop-folder i { color: #7d848d; font-style: normal; font-weight: 500; }
.t0xt-pop-file { display: block; width: 100%; padding: 4px 12px 4px 34px; border: none; background: transparent; color: #c4c9cf; font: 12px Inter, sans-serif; text-align: left;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; }
.t0xt-pop-file:hover, .t0xt-pop-file.cur { background: #2b2f35; color: #fff; }
.t0xt-pop-sec { padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
.t0xt-pop-sec + .t0xt-pop-sec { border-top: 1px solid #2c2d35; }
.t0xt-pop-opt { display: grid; grid-template-columns: 18px 1fr; gap: 8px; align-items: start; width: 100%; padding: 8px 10px; border-radius: 8px; border: 1px solid #2c2d35;
  background: #15161b; color: #e7e9ec; text-align: left; font: 12px Inter, sans-serif; cursor: pointer; }
.t0xt-pop-opt.on { border-color: #e7e9ec; background: transparent; }
.t0xt-pop-opt s { width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid #5d646d; margin-top: 1px; text-decoration: none; }
.t0xt-pop-opt.on s { background: #e7e9ec; border-color: #e7e9ec; }
.t0xt-pop-opt small { display: block; color: #a3a9b1; font-size: 11.5px; margin-top: 2px; }
.t0xt-pop-prev { width: 96px; height: 128px; border-radius: 6px; background: #2a2b33; object-fit: cover; display: flex; align-items: center; justify-content: center;
  font-size: 10.5px; color: #8a8797; text-align: center; cursor: pointer; }
.t0xt-pop-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-bottom: 1px solid #353a41; font: 600 13px Inter, sans-serif; }
.t0xt-pop-head button { width: 26px; height: 26px; border-radius: 6px; border: none; background: transparent; color: #a3a9b1; cursor: pointer; font-size: 14px; }
.t0xt-pop-head button:hover { background: #2b2f35; color: #e7e9ec; }
.t0xt-pop-line { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid #2b2f35; }
.t0xt-pop-line > span { display: flex; flex-direction: column; gap: 2px; font-size: 12.5px; font-weight: 500; }
.t0xt-pop-line small { color: #8b929b; font-size: 11.5px; font-weight: 400; }
.t0xt-pop-line input { width: 60px; text-align: center; background: #17191c; border: 1px solid #353a41; border-radius: 6px; padding: 5px 6px; color: #e7e9ec;
  font: 500 12px "JetBrains Mono", Consolas, monospace; outline: none; }
.t0xt-pop-line input:focus { border-color: #e7e9ec; }
.t0xt-seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border: 1px solid #353a41; border-radius: 8px; overflow: hidden; }
.t0xt-seg button { height: 30px; border: none; background: #17191c; color: #c4c9cf; font: 500 12px Inter, sans-serif; cursor: pointer; }
.t0xt-seg button.on { background: #e7e9ec; color: #16181b; }
.t0xt-pop-foot { display: flex; gap: 8px; padding: 12px 14px; border-top: 1px solid #353a41; background: #1f2226; }
.t0xt-pop-foot .t0xt-ls-tb { flex: 1; justify-content: center; }`;

// the LoRAs in the loras folders: read once per page, again whenever a library opens; a failed read is never kept
let loraList = null;
async function getLoras(fresh) {
    if (!loraList || fresh) {
        try {
            const r = await api.fetchApi("/t0xtools/lora/list", { cache: "no-store" });
            if (r.ok) loraList = await r.json();
        } catch {}
    }
    return loraList || [];
}
// what the LoRA files say about themselves. Forgotten after a run, and read again when you open a row's info or trigger words,
// so a file replaced under the same name shows its own words
const infoCache = {};
api.addEventListener("execution_success", () => { for (const k of Object.keys(infoCache)) delete infoCache[k]; });
async function getInfo(name, fresh) {
    if (!fresh && infoCache[name]) return infoCache[name];
    try {
        const r = await api.fetchApi("/t0xtools/lora/info?name=" + encodeURIComponent(name), { cache: "no-store" });
        infoCache[name] = r.ok ? await r.json() : { words: [], info_words: [] };
    } catch { infoCache[name] = { words: [], info_words: [] }; }
    return infoCache[name];
}

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const split = (name) => { const i = Math.max(name.lastIndexOf("/"), name.lastIndexOf("\\")); return i < 0 ? ["", name] : [name.slice(0, i), name.slice(i + 1)]; };
const stem = (n) => n.replace(/\.(safetensors|pt|ckpt|bin)$/i, "");
const words = (text) => (text || "").split(",").map((w) => w.trim()).filter(Boolean);
// strengths show two decimals, or three when the value has them, so the panel never rounds what the node will use
const fmt = (v) => { const t = Math.round(Number(v) * 1000) / 1000; return Math.abs(Math.round(t * 100) - t * 100) < 1e-6 ? t.toFixed(2) : String(t); };
// the trigger separator as typed in its field: \n and \t stand for a new line and a tab
const sepShow = (v) => String(v).replace(/\n/g, "\\n").replace(/\t/g, "\\t");
const sepRead = (v) => String(v).replace(/\\n/g, "\n").replace(/\\t/g, "\t");
let uid = 0;
const PREFS = { strength: 1, step: 0.05, separate: false, separator: ", ", memory: "last" };
const setting = (id) => app.ui.settings.getSettingValue("T0xTools." + id);
// per-node preferences new nodes start from: the built-in ones, overridden by "Set as default"
const defaults = () => { try { return { ...PREFS, ...JSON.parse(setting("LoraLoader.Defaults") || "{}") }; } catch { return { ...PREFS }; } };
const newId = () => "r" + Date.now().toString(36) + (uid++);


// ---- import from other LoRA loaders (this workflow or a saved one) ----
const parseMaybe = (v) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return null; } };
const joinWords = (...lists) => [...new Set(lists.flat().filter((w) => typeof w === "string" && w.trim()).map((w) => w.trim()))].join(", ");
function loadersIn(graph) {
    const nodes = [...(graph?.nodes || [])];
    for (const sg of graph?.definitions?.subgraphs || []) nodes.push(...(sg.nodes || []));
    const out = [], core = [];
    for (const n of nodes) {
        const t = n.type || "", wv = n.widgets_values || [], off = n.mode === 2 || n.mode === 4;
        let rows = null;
        if (t === "PixaromaLoraLoader") {
            const st = parseMaybe(n.properties?.loraLoaderState) || n.widgets_values_named?.loras_ui || (Array.isArray(wv) ? wv.find((v) => v && v.loras) : null);
            rows = (st?.loras || []).map((l) => ({ name: l.name, strength: l.sm ?? 1, clip_strength: l.sc ?? l.sm ?? 1, on: l.on !== false && !off, triggers: joinWords(l.triggers || [], l.custom || []) }));
        } else if (t === "T0xTools_LoraLoader" || t === "T0x_LoraStack") {
            const st = (Array.isArray(wv) ? wv : []).map(parseMaybe).find((v) => v && (v.rows || v.loras));
            const one = st?.separate === false;  // one strength per row: a clip strength still in the file isn't used
            rows = (st?.rows || st?.loras || []).map((l) => ({ name: l.name, strength: l.strength ?? 1, clip_strength: (one ? null : l.clip_strength) ?? l.strength ?? 1, on: l.on !== false && !off, triggers: l.triggers || "" }));
        } else if (/power lora loader/i.test(t)) {
            rows = wv.filter((v) => v && typeof v === "object" && v.lora).map((v) => ({ name: v.lora, strength: v.strength ?? 1, clip_strength: v.strengthTwo ?? v.strength ?? 1, on: v.on !== false && !off, triggers: "" }));
        } else if (t === "LoraLoader" || t === "LoraLoaderModelOnly") {
            const r = { name: wv[0], strength: wv[1] ?? 1, clip_strength: t === "LoraLoader" ? wv[2] ?? wv[1] ?? 1 : null, on: !off, triggers: "" };  // model only: no clip strength at all, not 0
            core.push(r);
            rows = [r];
        }
        if (rows && rows.length) out.push({ label: (n.title || t) + "  #" + n.id, type: t, rows: rows.filter((r) => r.name) });
    }
    if (core.length > 1) out.push({ label: `Every core LoRA loader (${core.length})`, type: "LoraLoader", rows: core });
    return out.filter((o) => o.rows.length);
}
async function workflowFiles() {
    try {
        const r = await api.fetchApi("/userdata?dir=workflows&recurse=true&split=false", { cache: "no-store" });
        return r.ok ? (await r.json()).filter((f) => f.endsWith(".json")).sort((a, b) => a.localeCompare(b)) : [];
    } catch { return []; }
}
async function workflowJson(file) {
    const r = await api.fetchApi("/userdata/" + encodeURIComponent("workflows/" + file), { cache: "no-store" });
    return r.ok ? await r.json() : null;
}

// ---- floating panels (library, info, settings) ----
// one floating panel at a time, for all LoRA Loaders; it remembers which node and which kind it is
let pop = null;
function closePop() { pop?.remove(); pop = null; document.removeEventListener("pointerdown", outside, true); document.removeEventListener("keydown", esc, true); }
function outside(e) { if (pop && !pop.contains(e.target) && !e.target.closest?.(".t0xt-ls-keep")) closePop(); }
function esc(e) { if (e.key === "Escape") closePop(); }
function openPop(anchor, build, side, owner, kind) {
    closePop();
    const p = pop = el("div", "t0xt-pop");
    p.t0xtOwner = owner; p.t0xtKind = kind;
    // on the left of the node, so it never covers the outputs; on the right only when there is no room on the left.
    // Placed again once async content has arrived, so a long list never hangs off the screen.
    const place = () => {
        if (pop !== p) return;
        const r = anchor.getBoundingClientRect(), n = (side || anchor).getBoundingClientRect();
        let x = n.left - p.offsetWidth - 12;
        if (x < 8) x = Math.min(n.right + 12, window.innerWidth - p.offsetWidth - 8);
        const y = Math.max(8, Math.min(r.top, window.innerHeight - p.offsetHeight - 8));
        Object.assign(p.style, { left: x + "px", top: y + "px" });
    };
    document.body.append(p);
    const done = build(p);
    place();
    if (done?.then) done.then(place);
    setTimeout(() => { document.addEventListener("pointerdown", outside, true); document.addEventListener("keydown", esc, true); }, 0);
}

// The panel's own content height: from the top of the first child to the bottom of the last, plus the panel's padding.
// Never the panel's scroll height: Comfy stretches the panel to the node, so that would always ask for more than it has
// and the node would grow every frame.
function contentHeight(root) {
    const kids = root.children;
    if (!kids.length) return 40;
    const first = kids[0], last = kids[kids.length - 1];
    const cs = getComputedStyle(root);
    return Math.ceil(last.offsetTop + last.offsetHeight - first.offsetTop + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
}

function build(node) {
    const widget = node.widgets.find((w) => w.name === "lora_state");
    widget.hidden = true;
    widget.computeSize = () => [0, -4];
    const root = el("div", "t0xt-ls");
    const read = () => {
        try {
            const s = JSON.parse(widget.value || "{}");
            const d = defaults();
            const rows = (Array.isArray(s.rows) ? s.rows : []).map((r) => ({ id: r.id || newId(), name: r.name || "", strength: r.strength ?? 1,
                clip_strength: r.clip_strength ?? r.strength ?? 1, on: r.on !== false, triggers: r.triggers || "", open: !!r.open }));
            return { rows, memory: s.memory ?? d.memory, strength: s.strength ?? d.strength, step: s.step ?? d.step,
                separate: s.separate ?? d.separate, separator: s.separator ?? d.separator,
                checked: s.checked ?? !("separate" in s) };
        } catch { return { rows: [], ...defaults() }; }
    };
    const save = (s) => { widget.value = JSON.stringify(s); node.setDirtyCanvas(true, true); };
    // only what changes the result goes into the queued job, so an empty or unticked row, an open drawer, or trigger words
    // and clip strengths that nothing uses never make the sampler run again. The memory setting has to go: the node acts on it
    widget.serializeValue = () => {
        const s = read(), rows = s.rows.filter((r) => r.on && r.name);
        const clipWired = !!node.inputs?.some((i) => i.name === "clip" && i.link != null);
        const triggersWired = !!node.outputs?.some((o) => o.name === "triggers" && o.links?.length);
        const separate = s.separate && clipWired && rows.some((r) => r.clip_strength !== r.strength);
        return JSON.stringify({ rows: rows.map(({ name, strength, clip_strength, triggers }) => ({ name, strength, ...(separate && { clip_strength }), ...(triggersWired && { triggers }) })),
            separate, ...(triggersWired && { separator: s.separator }), memory: s.memory });
    };
    const change = (fn) => { const s = read(); fn(s); save(s); render(); };
    // Importing used to turn on two strengths per row for LoRAs that only have a model part. A workflow saved that way goes
    // back to one the first time it opens, only when no LoRA in it can use a clip strength, so the picture stays the same
    node.t0xtOneStrength = async () => {
        const s = read();
        if (!s.separate || s.checked) return;
        const uses = await Promise.all(s.rows.filter((r) => r.name && r.clip_strength !== r.strength).map((r) => getInfo(r.name).then((i) => i.clip)));
        if (uses.some((u) => typeof u !== "boolean")) return;  // a file is missing: leave it, and look again next time
        const now = read();
        if (!now.separate || now.checked) return;
        change((t) => { t.checked = true; if (!uses.includes(true)) t.separate = false; });
    };
    let dragFrom = null;
    let gearBtn = null;
    const openSide = (anchor, fill, kind) => openPop(anchor, fill, root, node, kind);

    // the library always opens where the settings do: on the left of the node, level with its top, whatever row asked
    const pickerFor = (anchor, index) => openSide(gearBtn || root, async (p) => {
        const list = await getLoras(true);
        const cur = read().rows[index]?.name;
        const head = el("div", "t0xt-pop-sec");
        head.append(el("div", "t0xt-pop-h", `Library · row ${index + 1}`));
        const search = Object.assign(el("input", "t0xt-pop-search"), { placeholder: "Search LoRAs…" });
        head.append(search);
        const body = el("div");
        body.style.padding = "4px 0 10px";
        p.append(head, body);
        const open = { [split(cur || "")[0] || ""]: true };
        const draw = () => {
            body.replaceChildren();
            const q = search.value.trim().toLowerCase();
            const groups = {};
            for (const n of list) { if (q && !n.toLowerCase().includes(q)) continue; const [f] = split(n); (groups[f] ||= []).push(n); }
            for (const f of Object.keys(groups).sort((a, b) => a.localeCompare(b))) {
                const isOpen = q || open[f];
                const fb = el("button", "t0xt-pop-folder");
                fb.append(el("span", "", isOpen ? "▾" : "▸"), el("span", "", f || "(loras)"), el("i", "", String(groups[f].length)));
                fb.onclick = () => { open[f] = !open[f]; draw(); };
                body.append(fb);
                if (!isOpen) continue;
                for (const n of groups[f]) {
                    const b = el("button", "t0xt-pop-file" + (n === cur ? " cur" : ""), stem(split(n)[1]));
                    b.title = n;
                    b.onclick = () => { change((s) => { const r = s.rows[index]; if (r.name && r.name !== n) r.triggers = ""; r.name = n; }); closePop(); };  // the old LoRA's words leave with it
                    body.append(b);
                }
            }
            if (!body.children.length) body.append(el("div", "t0xt-pop-sec", list.length ? "No LoRA matches." : "Couldn't read the LoRA list. Is ComfyUI running?"));
        };
        search.oninput = draw;
        draw();
        setTimeout(() => { render(); search.focus(); }, 0);  // the list may have changed: refresh the "(not found)" marks
    }, "library");

    const infoFor = (anchor, index) => openSide(anchor, async (p) => {
        const row = read().rows[index];
        if (!row?.name) { p.append(el("div", "t0xt-pop-sec", "Pick a LoRA first.")); return; }
        const info = await getInfo(row.name, true);
        const [folder, file] = split(row.name);
        const top = el("div", "t0xt-pop-sec");
        top.append(el("div", "t0xt-pop-h", "LoRA info"));
        const nm = el("div", "", stem(file)); nm.style.cssText = "font: 600 13.5px Inter, sans-serif; word-break: break-all";
        const sub = el("div", "", [info.base && "base: " + info.base, info.rank && "rank " + info.rank].filter(Boolean).join(" · ") || "no base or rank in the file");
        sub.style.cssText = "color:#a3a9b1;font-size:11.5px";
        const where = el("div"); where.style.cssText = "display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;margin-top:4px";
        const dir = el("span", "", info.dir || folder || "loras");
        dir.title = info.dir || "";
        dir.style.cssText = "font:11px Consolas,monospace;color:#c4c9cf;background:#15161b;border:1px solid #2c2d35;border-radius:6px;padding:4px 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;direction:rtl;text-align:left";
        const openDir = el("button", "t0xt-ls-btn", "Open folder");
        openDir.title = "Open this folder with the file selected";
        openDir.onclick = async () => {
            let ok = false;
            try { const r = await api.fetchApi("/t0xtools/lora/reveal?name=" + encodeURIComponent(row.name), { method: "POST" }); ok = r.ok && (await r.json()).ok; } catch {}
            openDir.textContent = ok ? "Opened" : "Couldn't open";
            setTimeout(() => (openDir.textContent = "Open folder"), 1500);
        };
        where.append(dir, openDir);
        top.append(nm, sub, where);
        const fw = el("div", "t0xt-pop-sec");
        const all = [...new Set([...(info.words || []), ...(info.info_words || [])])];
        fw.append(el("div", "", "Trigger words · read from the file"));
        fw.firstChild.style.fontWeight = 600;
        const chips = el("div", "t0xt-ls-chips");
        if (!all.length) chips.append(el("span", "", "this file has no trigger words"));
        all.forEach((w) => chips.append(chipFor(index, w, false)));
        fw.append(chips);
        if (!setting("Civitai.Lookup")) { p.append(top, fw); return; }
        const civ = el("div", "t0xt-pop-sec");
        const ch = el("div"); ch.style.cssText = "display:flex;align-items:center;justify-content:space-between";
        const lab = el("span", "", "Civitai · optional"); lab.style.fontWeight = 600;
        const btn = el("button", "t0xt-ls-btn", info.civitai ? "Look up again" : "Look up on Civitai");
        ch.append(lab, btn);
        const res = el("div");
        const showCiv = (c) => {
            res.replaceChildren();
            if (!c) return;
            if (c.error) { res.append(el("div", "", c.error)); return; }
            if (!c.found) { res.append(el("div", "", "Not on Civitai (no file with this hash).")); return; }
            const g = el("div"); g.style.cssText = "display:grid;grid-template-columns:96px 1fr;gap:10px;align-items:start";
            let prev;
            if (!setting("Civitai.Previews")) prev = el("div", "t0xt-pop-prev", "previews off");
            else if (c.preview) { prev = Object.assign(el("img", "t0xt-pop-prev"), { src: c.preview, alt: "preview" }); }
            else if (c.preview_adult && setting("Civitai.Adult")) { prev = Object.assign(el("img", "t0xt-pop-prev"), { src: c.preview_adult, alt: "preview" }); }
            else if (c.preview_adult) {
                prev = el("div", "t0xt-pop-prev", "adult preview hidden · click to show");
                prev.onclick = () => prev.replaceWith(Object.assign(el("img", "t0xt-pop-prev"), { src: c.preview_adult, alt: "preview" }));
            } else prev = el("div", "t0xt-pop-prev", "no preview");
            const meta = el("div"); meta.style.cssText = "display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:#c4c9cf";
            const t = el("span", "", c.name); t.style.cssText = "font-weight:600;color:#e7e9ec";
            const link = Object.assign(el("a", "", "open on " + (String(c.url).includes("civitai.red") ? "civitai.red" : "civitai.com")), { href: c.url, target: "_blank", rel: "noopener" }); link.style.color = "#e7e9ec";
            meta.append(t, el("span", "", c.version + (c.base ? " · " + c.base : "")), link);
            if (c.words?.length) { const cc = el("div", "t0xt-ls-chips"); c.words.forEach((w) => cc.append(chipFor(index, w, true))); meta.append(cc); }
            g.append(prev, meta);
            res.append(g);
        };
        showCiv(info.civitai);
        btn.onclick = async () => {
            btn.textContent = "Looking up…"; btn.disabled = true;
            try {
                const key = (setting("Civitai.Key") || "").trim();
                const r = await api.fetchApi("/t0xtools/lora/civitai?name=" + encodeURIComponent(row.name) + (setting("Civitai.Site") === "civitai.red first" ? "&red_first=1" : ""),
                    { method: "POST", cache: "no-store", headers: key ? { "X-Civitai-Key": key } : {} });
                const c = await r.json(); infoCache[row.name] = { ...info, civitai: c.error ? info.civitai : c }; showCiv(c);
            } catch (e) { showCiv({ error: "Couldn't reach Civitai." }); }
            btn.textContent = "Look up again"; btn.disabled = false;
            render();
        };
        civ.append(ch, res);
        p.append(top, fw, civ);
    }, "info");


    const importFor = (anchor) => openSide(anchor, async (p) => {
        const sec = el("div", "t0xt-pop-sec");
        sec.append(el("div", "t0xt-pop-h", "Import LoRAs"));
        const src = el("select", "t0xt-pop-search");
        src.append(new Option("This workflow", ""));
        (await workflowFiles()).forEach((f) => src.append(new Option(f.replace(/\.json$/, ""), f)));
        const mode = el("div"); mode.style.cssText = "display:flex;gap:6px";
        let append = false;
        const mb = (label, v) => { const b = el("button", "t0xt-ls-btn", label); b.onclick = () => { append = v; [...mode.children].forEach((c) => (c.style.borderColor = "#3a3f46")); b.style.borderColor = "#e7e9ec"; }; return b; };
        const rep = mb("Replace my rows", false), app_ = mb("Add to the end", true);
        rep.style.borderColor = "#e7e9ec";
        mode.append(rep, app_);
        const list = el("div"); list.style.cssText = "display:flex;flex-direction:column;gap:6px";
        sec.append(src, mode, list);
        p.append(sec);
        const show = async () => {
            list.replaceChildren(el("div", "", "Reading…"));
            const g = src.value ? await workflowJson(src.value) : app.graph.serialize();
            const found = loadersIn(g).filter((o) => !(src.value === "" && o.label.endsWith("#" + node.id)));
            list.replaceChildren();
            if (!found.length) { list.append(el("div", "", "No LoRA loader in this workflow.")); return; }
            found.forEach((o) => {
                const b = el("button", "t0xt-pop-opt");
                const txt = el("span", "", o.label);
                txt.append(el("small", "", `${o.rows.length} LoRAs · ` + o.rows.map((r) => stem(split(r.name)[1]) + " " + r.strength).join(", ")));
                b.append(el("s"), txt);
                b.onclick = async () => {
                    b.disabled = true;
                    // a clip strength counts only when this node's clip input is wired and the LoRA has a text encoder part;
                    // otherwise the row gets one strength. A loader without a clip strength (model only) never touched the clip: 0
                    const clipWired = !!node.inputs?.some((i) => i.name === "clip" && i.link != null);
                    const rows = await Promise.all(o.rows.map(async (r) => {
                        const strength = Number(r.strength) || 0, clip = r.clip_strength == null ? 0 : Number(r.clip_strength) || 0;
                        const two = clipWired && clip !== strength && (await getInfo(r.name)).clip === true;
                        return { id: newId(), name: r.name, strength, clip_strength: two ? clip : strength, on: !!r.on, triggers: r.triggers || "", open: false };
                    }));
                    change((t) => {
                        t.rows = append ? t.rows.concat(rows) : rows;
                        if (rows.some((r) => r.strength !== r.clip_strength)) t.separate = t.checked = true;
                    });
                    closePop();
                };
                list.append(b);
            });
        };
        src.onchange = show;
        return show();
    }, "import");

    const gearFor = (anchor) => openSide(anchor, (p) => {
        const st = read();
        const head = el("div", "t0xt-pop-head", "Settings");
        const close = el("button", "", "✕"); close.title = "Close"; close.onclick = closePop; head.append(close);
        const body = el("div"); body.style.padding = "4px 14px 12px";
        const line = (label, hint, control) => {
            const l = el("div", "t0xt-pop-line"), t = el("span", "", label);
            if (hint) t.append(el("small", "", hint));
            l.append(t, control); body.append(l);
        };
        const num = (v, old) => { const n = parseFloat(String(v).replace(",", ".")); return isNaN(n) ? old : n; };
        const field = (key, parse) => {
            const f = Object.assign(el("input"), { value: key === "separator" ? sepShow(st[key]) : st[key] });
            f.onchange = () => change((s) => { s[key] = parse(f.value, s[key]); });
            return f;
        };
        const reopen = () => { closePop(); gearFor(anchor); };
        line("Default strength", "for new LoRAs", field("strength", num));
        line("Strength step", "the ▲ ▼ arrows", field("step", (v, old) => Math.abs(num(v, old)) || old));
        const tick = el("button", "t0xt-ls-circle" + (st.separate ? " on" : ""), st.separate ? "✓" : "");
        // turned on, the clip strengths start equal to the model's, so the picture stays the same until you change one
        tick.onclick = () => { change((s) => { s.separate = !s.separate; s.checked = true; if (s.separate) s.rows.forEach((r) => { r.clip_strength = r.strength; }); }); reopen(); };
        line("Separate model / clip", "two strengths per row", tick);
        line("Trigger separator", "joins the triggers output; \\n is a new line", field("separator", (v) => sepRead(v) || ", "));
        const mem = el("div"); mem.style.cssText = "display:flex;flex-direction:column;gap:6px;padding-top:12px";
        const ml = el("span", "", "LoRA memory use"); ml.style.cssText = "font-size:12.5px;font-weight:500";
        const seg = el("div", "t0xt-seg");
        const hints = { last: "Keeps the last used LoRA in memory, like ComfyUI", all: "Keeps the whole stack in memory: quickest re-runs, most RAM", none: "Re-reads the files every run: lowest RAM" };
        [["last", "Standard"], ["all", "Fast"], ["none", "Lowest"]].forEach(([v, label]) => {
            const b = el("button", st.memory === v ? "on" : "", label);
            b.onclick = () => { change((s) => { s.memory = v; }); reopen(); };
            seg.append(b);
        });
        const mh = el("small", "", hints[st.memory]); mh.style.cssText = "color:#8b929b;font-size:11.5px";
        mem.append(ml, seg, mh); body.append(mem);
        const foot = el("div", "t0xt-pop-foot");
        const imp = el("button", "t0xt-ls-tb", "Import from…");
        imp.title = "Copy the LoRAs of another loader, from this workflow or a saved one";
        imp.onclick = () => importFor(anchor);
        const def = el("button", "t0xt-ls-tb", "Set as default");
        def.title = "New LoRA Loaders start with these settings";
        def.onclick = async () => {
            const { strength, step, separate, separator, memory } = read();
            await app.ui.settings.setSettingValueAsync("T0xTools.LoraLoader.Defaults", JSON.stringify({ strength, step, separate, separator, memory }));
            def.textContent = "Saved";
        };
        foot.append(imp, def);
        p.append(head, body, foot);
    }, "settings");

    // a chip that adds a word to a row's trigger text
    function chipFor(index, w, fromCiv) {
        const has = words(read().rows[index]?.triggers).some((x) => x.toLowerCase() === w.toLowerCase());
        const c = el("button", "t0xt-ls-chip" + (has ? " used" : "") + (fromCiv ? " civ" : ""), (has ? "✓ " : "+ ") + w);
        c.title = fromCiv ? "from Civitai" : "from the file";
        c.onclick = () => {
            if (has) return;
            change((s) => { const t = s.rows[index].triggers.trim().replace(/,\s*$/, ""); s.rows[index].triggers = t ? t + ", " + w : w; s.rows[index].open = true; });
            if (pop) { const a = c.closest(".t0xt-pop"); if (a) c.replaceWith(chipFor(index, w, fromCiv)); }
        };
        return c;
    }

    // the strength column fits the longest number in the stack: arrows + its digits (7 px each at 12 px) + padding
    const fitStrengths = (s) => {
        const chars = Math.max(4, ...s.rows.flatMap((r) => [r.strength, s.separate ? r.clip_strength : 0].map((v) => fmt(v).length)));
        const boxW = 13 + 1 + chars * 7.3 + 11;
        const strW = s.separate ? boxW * 2 + 4 : boxW;
        root.style.setProperty("--strw", strW + "px");
        return strW;
    };
    const render = () => {
        const s = read(), strW = fitStrengths(s);
        // narrowest the node may get: every fixed part of a row (grip, tick, strength, i, arrow, x, the gaps and paddings),
        // with the name column at zero; the name is the only thing allowed to disappear
        node.t0xtMinW = 30 + 22 + strW + 3 * 26 + 6 * 4 + 10 + 2 + 4 + 30;
        root.replaceChildren();
        const anyOn = s.rows.some((r) => r.on && r.name);

        const bar = el("div", "t0xt-ls-bar");
        const nOn = s.rows.filter((r) => r.on && r.name).length, allOn = s.rows.length > 0 && nOn === s.rows.length;
        const all = el("button", "t0xt-ls-tb");
        const dot = el("span", "t0xt-ls-circle" + (allOn ? " on" : anyOn ? " part" : ""), allOn ? "✓" : (anyOn ? "–" : ""));
        all.append(dot, document.createTextNode(allOn ? "All on" : anyOn ? `${nOn} of ${s.rows.length} on` : "All off"));
        all.title = anyOn ? "Turn every LoRA off" : "Turn every LoRA on";
        all.onclick = () => change((t) => t.rows.forEach((r) => { r.on = !anyOn; }));
        const gear = el("button", "t0xt-ls-tb t0xt-ls-keep" + (pop ? " active" : ""));
        gear.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>Settings`;
        gear.onclick = () => (pop?.t0xtOwner === node && pop.t0xtKind === "settings" ? closePop() : gearFor(gear));
        gearBtn = gear;
        const add = el("button", "t0xt-ls-tb primary t0xt-ls-keep");
        add.append(el("b", "", "+"), document.createTextNode("Add LoRA"));
        add.onclick = () => {
            change((t) => { t.rows.push({ id: newId(), name: "", strength: t.strength, clip_strength: t.strength, on: true, triggers: "", open: false }); });
            const names = root.querySelectorAll(".t0xt-ls-name");
            pickerFor(names[names.length - 1] || add, read().rows.length - 1);
        };
        bar.append(all, gear, el("span", "t0xt-ls-sp"), add);
        root.append(bar);
        if (!anyOn) root.append(el("div", "t0xt-ls-pass", s.rows.length ? "Nothing is on, so the model and clip pass through unchanged." : "No LoRAs yet: the model and clip pass through unchanged."));
        const list = el("div", "t0xt-ls-list");
        if (s.rows.length) root.append(list);

        s.rows.forEach((r, i) => {
            const row = el("div", "t0xt-ls-row" + (r.on ? " on" : " off"));
            const grip = el("span", "t0xt-ls-grip", String(i + 1));
            grip.title = "Drag the number to move this LoRA";
            grip.onpointerdown = () => { row.draggable = true; };
            row.ondragstart = (e) => { dragFrom = i; row.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); };
            row.ondragend = () => { row.draggable = false; dragFrom = null; render(); };
            row.ondragover = (e) => { if (dragFrom === null) return; e.preventDefault(); row.classList.add("over"); };
            row.ondragleave = () => row.classList.remove("over");
            row.ondrop = (e) => {
                e.preventDefault();
                const from = dragFrom; dragFrom = null;
                if (from === null || from === i) return render();
                change((t) => { const [m] = t.rows.splice(from, 1); t.rows.splice(i, 0, m); });
            };
            const circle = el("button", "t0xt-ls-circle" + (r.on ? " on" : ""), r.on ? "✓" : "");
            circle.title = r.on ? "On: click to turn off" : "Off: click to turn on";
            circle.onclick = () => change((t) => { t.rows[i].on = !t.rows[i].on; });
            const file = split(r.name)[1];
            const missing = r.name && loraList?.length && !loraList.includes(r.name);
            const name = el("button", "t0xt-ls-name t0xt-ls-keep" + (missing ? " missing" : "") + (r.name ? "" : " empty"),
                r.name ? stem(file) + (missing ? "  (not found)" : "") : "Pick a LoRA…");
            name.title = r.name ? r.name + "\nclick to change" : "Pick a LoRA";
            name.onclick = () => pickerFor(name, i);
            // strength: arrows on the left, the number on the right, one box; two boxes (model, clip) when separate
            const box = (key, tip) => {
                const b = el("div", "t0xt-ls-str" + (Math.abs(r[key]) > 2 ? " hot" : ""));
                const arrows = el("div", "t0xt-ls-arrows");
                const step = (d) => change((t) => { t.rows[i][key] = Math.round((Number(t.rows[i][key]) + d * t.step) * 1000) / 1000; });
                const up = el("button", "", "▲"), down = el("button", "", "▼");
                up.title = `+${s.step}`; down.title = `-${s.step}`;
                up.onclick = () => step(1); down.onclick = () => step(-1);
                arrows.append(up, down);
                const num = Object.assign(el("input"), { type: "text", inputMode: "decimal", value: fmt(r[key]) });
                num.title = tip;
                num.onfocus = () => num.select();
                num.onchange = () => change((t) => { const v = parseFloat(num.value.replace(",", ".")); if (!isNaN(v)) t.rows[i][key] = v; });
                // the arrow keys step from the number in the field, without a redraw, so the cursor stays in it
                const nudge = (d) => {
                    const t = read(), typed = parseFloat(num.value.replace(",", "."));
                    const v = t.rows[i][key] = Math.round(((isNaN(typed) ? Number(t.rows[i][key]) : typed) + d * t.step) * 1000) / 1000;
                    save(t);
                    num.value = fmt(v);
                    b.classList.toggle("hot", Math.abs(v) > 2);
                    fitStrengths(t);
                };
                num.onkeydown = (e) => { if (e.key === "ArrowUp") { e.preventDefault(); nudge(1); } else if (e.key === "ArrowDown") { e.preventDefault(); nudge(-1); } else if (e.key === "Enter") num.blur(); };
                b.append(arrows, num);
                return b;
            };
            const str = s.separate ? el("div", "t0xt-ls-str2") : box("strength", "Strength: type any value, negative too");
            if (s.separate) str.append(box("strength", "Model strength"), box("clip_strength", "Clip strength"));
            const info = el("button", "t0xt-ls-ic i t0xt-ls-keep", "i");
            info.title = "Info, trigger words, Civitai";
            info.onclick = () => infoFor(info, i);
            const arrow = el("button", "t0xt-ls-ic" + (r.open ? " active" : ""));
            arrow.innerHTML = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${r.open ? 180 : 0}deg)"><path d="M6 9l6 6 6-6"/></svg>`;
            arrow.title = "Trigger words";
            arrow.onclick = () => { if (!r.open) delete infoCache[r.name]; change((t) => { t.rows[i].open = !t.rows[i].open; }); };
            const x = el("button", "t0xt-ls-ic t0xt-ls-x", "✕");
            x.title = "Remove";
            x.onclick = () => change((t) => { t.rows.splice(i, 1); });
            row.append(grip, circle, name, str, info, arrow, x);

            if (r.open) {
                const trig = el("div", "t0xt-ls-trig");
                const th = el("div", "t0xt-ls-th");
                const n = words(r.triggers).length;
                th.append(el("b", "", "Trigger words"), el("span", "t0xt-ls-badge" + (n ? " on" : ""), `${n} words`));
                const chips = el("div", "t0xt-ls-chips");
                chips.append(el("span", "", "from the file:"));
                trig.append(th, chips);
                if (r.name) getInfo(r.name).then((inf) => {
                    const file = [...new Set([...(inf.words || []), ...(inf.info_words || [])])];
                    const civ = (inf.civitai?.words || []).filter((w) => !file.some((f) => f.toLowerCase() === w.toLowerCase()));
                    if (!file.length && !civ.length) chips.append(el("span", "", "none in this file"));
                    file.forEach((w) => chips.append(chipFor(i, w, false)));
                    civ.forEach((w) => chips.append(chipFor(i, w, true)));
                    fit();
                });
                const ta = Object.assign(el("textarea", "t0xt-ls-ta"), { value: r.triggers, spellcheck: false, placeholder: "type trigger words, separated by commas", rows: 2 });
                // saved as you type, so a run started from the box uses what is in it; the panel redraws when you leave
                ta.oninput = () => { const t = read(); t.rows[i].triggers = ta.value; save(t); };
                ta.onchange = () => change((t) => { t.rows[i].triggers = ta.value; });
                trig.append(ta);
                row.append(trig);
            }
            list.append(row);
        });

        fit();
    };
    // ComfyUI can show the panel far too narrow for a moment, before it has its real width (a new or copied node with Nodes 2.0
    // off). Text measured then takes thousands of pixels, so the last good height stands until the real width is there.
    let width = 0, good = 40;
    const ready = () => width > 0 && root.clientWidth === width && width > node.size[0] - 80;
    const height = () => (ready() ? (good = contentHeight(root)) : good);
    new ResizeObserver(() => {
        if (root.clientWidth !== width) requestAnimationFrame(() => { width = root.clientWidth; if (width) fit(); });
    }).observe(root);
    const fit = () => requestAnimationFrame(() => {
        if (root.offsetParent === null || !ready()) return;  // hidden (off screen, zoomed out): nothing to measure
        const h = node.computeSize()[1], w = Math.max(node.size[0], node.t0xtMinW || 0);
        if (h - node.size[1] > 2 || w !== node.size[0]) node.setSize([w, Math.max(node.size[1], h)]);  // grows when the content needs room, never shrinks: the height is the user's
        node.setDirtyCanvas(true, true);
    });
    // the user can drag the node as narrow as they like, down to the minimum and no further
    const resized = node.onResize;
    node.onResize = function (size) {
        if (node.t0xtMinW && size[0] < node.t0xtMinW) size[0] = node.t0xtMinW;
        return resized?.apply(this, arguments);
    };

    const panel = node.addDOMWidget("lora_panel", "t0xt_lora_panel", root, { serialize: false, getMinHeight: height });
    panel.serialize = false;  // keeps the panel out of the saved workflow too
    const removed = node.onRemoved;
    node.onRemoved = function () { if (pop?.t0xtOwner === node) closePop(); return removed?.apply(this, arguments); };
    node.t0xtRender = render;
    getLoras().then(render);
    render();
}

app.registerExtension({
    name: "T0xTools.LoraLoader",
    settings: [
        { id: "T0xTools.Civitai.Lookup", category: ["🦎 T0xTools", "Civitai", "Lookup"], name: "Civitai lookup button",
          tooltip: "Show the optional online lookup in the LoRA info panel.", type: "boolean", defaultValue: true },
        { id: "T0xTools.Civitai.Previews", category: ["🦎 T0xTools", "Civitai", "Previews"], name: "Show preview thumbnails",
          tooltip: "Show the model's preview picture in the info panel.", type: "boolean", defaultValue: true },
        { id: "T0xTools.Civitai.Adult", category: ["🦎 T0xTools", "Civitai", "Adult"], name: "Allow adult preview images",
          tooltip: "Off: an adult preview stays hidden until you click it.", type: "boolean", defaultValue: false },
        { id: "T0xTools.Civitai.Site", category: ["🦎 T0xTools", "Civitai", "Site"], name: "Ask this site first",
          tooltip: "Which Civitai site the lookup tries first; the other is the backup.", type: "combo",
          options: ["civitai.com first", "civitai.red first"], defaultValue: "civitai.com first" },
        { id: "T0xTools.Civitai.Key", category: ["🦎 T0xTools", "Civitai", "Key"], name: "Civitai API key",
          tooltip: "Optional. Lets the lookup see models Civitai hides from anonymous requests. Kept in your Comfy settings on this computer, never in a workflow.",
          type: "text", defaultValue: "" },
        { id: "T0xTools.LoraLoader.Defaults", category: ["🦎 T0xTools", "LoRA Loader", "Defaults"], name: "LoRA Loader defaults",
          tooltip: "Written by Set as default in a LoRA Loader's settings.", type: "hidden", defaultValue: "{}" },
    ],
    setup() {
        const style = document.createElement("style");
        style.textContent = CSS;
        document.head.append(style);
    },
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "T0xTools_LoraLoader") return;
        const created = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            created?.apply(this, arguments);
            build(this);
        };
        const configured = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            configured?.apply(this, arguments);
            this.t0xtRender?.();
            this.t0xtOneStrength?.();
        };
    },
});
