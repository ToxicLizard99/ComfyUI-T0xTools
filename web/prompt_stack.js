// Prompt Stack (T0xTools): rows of prompt text, each with an on circle, a title, a word count, a fold arrow and ✕, and the
// row's mono text box underneath (its number is the drag handle). "+ row" adds one; the ticked rows are joined with a space
// into the text output, shown live at the bottom of the node. Titles are reminders only. State lives in stack_state (JSON).
import { app } from "../../scripts/app.js";

// the worked example the T2I - Krea 2 workflow ships with (kept here for reference)
export const DEFAULT_ROWS = [
    ["Medium & subject", "A realistic street photograph of an elderly fisherman in his seventies,"],
    ["Pose", "sitting on an upturned wooden crate on a harbour pier and mending a pale fishing net spread across his knees, his head bowed over the work and his weathered hands pulling a knot tight."],
    ["Outfit & looks", "He has a lined, sun-browned face, a short grey beard and bright blue eyes under a knitted navy wool cap, and wears a heavy oilskin jacket in faded yellow with frayed cuffs over a thick grey jumper, with dark rubber boots."],
    ["Props & materials", "Coils of green rope, a dented tin bucket and a wooden lobster trap sit beside him on the worn, salt-stained planks."],
    ["Camera", "Shot from eye level with a 50mm lens, framed full length from his cap to his boots, centred in the frame, the boats behind him softly out of focus."],
    ["Place", "Behind him, blue and white wooden fishing boats are moored along the pier, with gulls resting on the railings and calm grey water beyond."],
    ["Light", "Low morning sun comes from the left, catching his face, hands and the yellow jacket, while his right side falls into cool shadow and the light spreads gently across the wet planks."],
    ["Palette", "Cool harbour blues and greys with warm golden highlights and a gentle filmic grade."],
    ["Realism anchor", "A real photographic capture rather than a CGI render, true camera detail, fine grain."],
].map(([title, text]) => ({ title, text, on: true, open: true }));

const CSS = `
.t0xt-ps { --line: #353a41; --muted: #a3a9b1; --dim: #5d646d; display: flex; flex-direction: column; gap: 12px; padding: 6px 4px 10px;
  color: #e7e9ec; font: 12px Inter, "Segoe UI", system-ui, sans-serif; box-sizing: border-box; }
.t0xt-ps * { box-sizing: border-box; }
.t0xt-ps button { cursor: pointer; }
.t0xt-ps-row { display: flex; flex-direction: column; gap: 6px; }
.t0xt-ps-row.off { opacity: .5; }
.t0xt-ps-row.over .t0xt-ps-box { border-color: #e7e9ec; }
.t0xt-ps-head { display: flex; align-items: center; gap: 8px; }
.t0xt-ps-circle { flex: none; width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid var(--dim); background: transparent; padding: 0;
  color: #16181b; font: 800 10px Inter, sans-serif; display: flex; align-items: center; justify-content: center; }
.t0xt-ps-circle.on { background: #8fd694; border-color: #8fd694; }
.t0xt-ps-title { flex: 1; min-width: 0; background: transparent; border: none; padding: 0; color: #e7e9ec; font: 600 13px Inter, sans-serif; outline: none; }
.t0xt-ps-title::placeholder { color: var(--dim); }
.t0xt-ps-wc { font-size: 12px; color: #7d848d; white-space: nowrap; }
.t0xt-ps-ic { border: none; background: transparent; color: #7d848d; padding: 0 2px; font: 13px Inter, sans-serif; line-height: 1; }
.t0xt-ps-ic:hover { color: #e7e9ec; }
.t0xt-ps-ic.folded { transform: rotate(-90deg); }
.t0xt-ps-box { display: grid; grid-template-columns: 30px minmax(0, 1fr); background: #17191c; border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px 8px 0; }
.t0xt-ps-num { font: 12px/1.6 "JetBrains Mono", Consolas, monospace; color: var(--dim); text-align: right; padding-right: 8px; cursor: grab; user-select: none; }
.t0xt-ps-num:hover { color: #e7e9ec; }
.t0xt-ps-text { width: 100%; resize: none; overflow: hidden; background: transparent; border: none; padding: 0; color: #c9ced4;
  font: 12px/1.6 "JetBrains Mono", Consolas, monospace; outline: none; min-height: 19px; }
.t0xt-ps-add { align-self: flex-start; height: 28px; padding: 0 12px; border: 1px dashed #4a5059; border-radius: 7px; background: transparent;
  color: var(--muted); font: 600 12px Inter, sans-serif; }
.t0xt-ps-add:hover { color: #e7e9ec; border-color: #c9ced4; }
.t0xt-ps-out { display: flex; flex-direction: column; gap: 6px; padding-top: 12px; border-top: 1px solid var(--line); }
.t0xt-ps-outh { display: flex; align-items: center; justify-content: space-between; }
.t0xt-ps-outh b { font: 600 11px Inter, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
.t0xt-ps-outh i { font: 12px "JetBrains Mono", Consolas, monospace; color: var(--muted); font-style: normal; }
.t0xt-ps-outbox { background: #17191c; border: 1px solid var(--line); border-radius: 10px; padding: 10px 12px; font: 12px/1.65 "JetBrains Mono", Consolas, monospace;
  color: #c9ced4; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; }
.t0xt-ps-outbox.empty { color: var(--dim); }`;

const MIN_W = 320;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const words = (t) => (t || "").split(/\s+/).filter(Boolean).length;

function contentHeight(root) {
    const kids = root.children;
    if (!kids.length) return 40;
    const first = kids[0], last = kids[kids.length - 1], cs = getComputedStyle(root);
    return Math.ceil(last.offsetTop + last.offsetHeight - first.offsetTop + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom));
}

function build(node) {
    const widget = node.widgets.find((w) => w.name === "stack_state");
    widget.hidden = true;
    widget.computeSize = () => [0, -4];
    const root = el("div", "t0xt-ps");

    // the state is held in memory while you type and written to the widget a moment later (or at once when queued)
    let cache = null, timer = 0;
    const read = () => {
        if (cache) return cache;
        try { const s = JSON.parse(widget.value || "{}"); if (Array.isArray(s.rows)) return (cache = s); } catch {}
        return (cache = { rows: [] });
    };
    const flush = () => { clearTimeout(timer); timer = 0; if (cache) widget.value = JSON.stringify(cache); };
    const save = (s, later) => { cache = s; clearTimeout(timer); if (later) timer = setTimeout(flush, 250); else flush(); node.setDirtyCanvas(true, true); };
    // only the ticked rows with text go into the queued job, so a title, a fold or an unticked row never makes the sampler run again
    widget.serializeValue = () => { flush(); return JSON.stringify({ rows: read().rows.filter((r) => r.on !== false && (r.text || "").trim()).map((r) => ({ text: r.text.trim() })) }); };
    const joined = (s) => s.rows.filter((r) => r.on !== false).map((r) => (r.text || "").trim()).filter(Boolean).join(" ");

    // ComfyUI can show the panel far too narrow for a moment, before it has its real width (a new or copied node with Nodes 2.0
    // off). Text measured then takes thousands of pixels, so the last good height stands until the real width is there.
    let width = 0, good = 40;
    const ready = () => width > 0 && root.clientWidth === width && width > node.size[0] - 80;
    const height = () => (ready() ? (good = contentHeight(root)) : good);
    let outBox = null, outCount = null, drag = -1;
    const fit = () => requestAnimationFrame(() => {
        if (root.offsetParent === null || !ready()) return;  // hidden (off screen, zoomed out): nothing to measure
        const h = node.computeSize()[1];
        if (h - node.size[1] > 2) node.setSize([Math.max(node.size[0], MIN_W), h]);  // grows when the content needs room, never shrinks: the height is the user's
        node.setDirtyCanvas(true, true);
    });
    const grow = (ta) => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; };
    // text wraps differently when the panel gets another width, or comes back after the node was collapsed (its width was 0)
    new ResizeObserver(() => {
        if (root.clientWidth !== width) requestAnimationFrame(() => { width = root.clientWidth; if (width) { root.querySelectorAll(".t0xt-ps-text").forEach(grow); fit(); } });
    }).observe(root);
    const showOutput = (s) => {
        const t = joined(s);
        outBox.textContent = t || "Tick a row to add it to the prompt.";
        outBox.classList.toggle("empty", !t);
        outCount.textContent = `${words(t)} words`;
    };

    const render = () => {
        clearTimeout(timer); cache = null;  // re-read the widget: a loaded workflow may have replaced it (own edits are already saved)
        const s = read();
        root.replaceChildren();
        s.rows.forEach((r, i) => {
            const row = el("div", "t0xt-ps-row" + (r.on === false ? " off" : ""));
            const head = el("div", "t0xt-ps-head");
            const on = r.on !== false;
            const circle = el("button", "t0xt-ps-circle" + (on ? " on" : ""), on ? "✓" : "");
            circle.type = "button"; circle.title = on ? "In the prompt: click to leave it out" : "Left out: click to use it";
            circle.onclick = () => { const t = read(); t.rows[i].on = !on; save(t); render(); };
            const title = Object.assign(el("input", "t0xt-ps-title"), { type: "text", value: r.title || "", placeholder: "Row title", spellcheck: false });
            title.title = "A reminder for you; it never reaches the prompt";
            title.oninput = () => { const t = read(); t.rows[i].title = title.value; save(t, true); };
            const wc = el("span", "t0xt-ps-wc", `${words(r.text)} w`);
            const fold = el("button", "t0xt-ps-ic" + (r.open === false ? " folded" : ""), "⌄");
            fold.type = "button"; fold.title = r.open === false ? "Show the prompt" : "Hide the prompt";
            fold.onclick = () => { const t = read(); t.rows[i].open = r.open === false; save(t); render(); };
            const del = el("button", "t0xt-ps-ic", "✕");
            del.type = "button"; del.title = "Delete this row";
            del.onclick = () => { const t = read(); t.rows.splice(i, 1); save(t); render(); };
            head.append(circle, title, wc, fold, del);
            row.append(head);

            if (r.open !== false) {
                const box = el("div", "t0xt-ps-box");
                const num = el("span", "t0xt-ps-num", String(i + 1));
                num.title = "Drag to move this row";
                num.draggable = true;
                num.ondragstart = (e) => { drag = i; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); };
                num.ondragend = () => { drag = -1; root.querySelectorAll(".over").forEach((x) => x.classList.remove("over")); };
                const ta = Object.assign(el("textarea", "t0xt-ps-text"), { value: r.text || "", placeholder: "Type this part of the prompt…", spellcheck: false, rows: 1 });
                ta.oninput = () => { const t = read(); t.rows[i].text = ta.value; save(t, true); wc.textContent = `${words(ta.value)} w`; grow(ta); showOutput(t); fit(); };
                box.append(num, ta);
                row.append(box);
                requestAnimationFrame(() => grow(ta));
            }
            row.ondragover = (e) => { if (drag < 0 || drag === i) return; e.preventDefault(); row.classList.add("over"); };
            row.ondragleave = () => row.classList.remove("over");
            row.ondrop = (e) => {
                e.preventDefault();
                if (drag < 0 || drag === i) return;
                const t = read(); const [m] = t.rows.splice(drag, 1); t.rows.splice(i, 0, m); drag = -1; save(t); render();
            };
            root.append(row);
        });

        const add = el("button", "t0xt-ps-add", "+ row");
        add.type = "button";
        add.onclick = () => { const t = read(); t.rows.push({ title: "", text: "", on: true, open: true }); save(t); render(); };
        root.append(add);

        const out = el("div", "t0xt-ps-out"), oh = el("div", "t0xt-ps-outh");
        outCount = el("i", "");
        oh.append(el("b", "", "Text output"), outCount);
        outBox = el("div", "t0xt-ps-outbox");
        out.append(oh, outBox);
        root.append(out);
        showOutput(s);
        fit();
    };

    const panel = node.addDOMWidget("stack_panel", "t0xt_prompt_stack", root, { serialize: false, getMinHeight: height });
    panel.serialize = false;  // keeps the panel out of the saved workflow too
    node.t0xtRender = render;
    // a new node opens with one empty row (the T2I - Krea 2 workflow ships with the nine Krea 2 rows filled in)
    if (!read().rows.length) save({ rows: [{ title: "", text: "", on: true, open: true }] });
    render();
}

app.registerExtension({
    name: "T0xTools.PromptStack",
    setup() {
        const style = document.createElement("style");
        style.textContent = CSS;
        document.head.append(style);
    },
    async beforeRegisterNodeDef(nodeType, nodeData) {
        if (nodeData.name !== "T0xTools_PromptStack") return;
        const created = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            created?.apply(this, arguments);
            build(this);
        };
        const resized = nodeType.prototype.onResize;
        nodeType.prototype.onResize = function (size) {
            if (size[0] < MIN_W) size[0] = MIN_W;
            return resized?.apply(this, arguments);
        };
        const configured = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function () {
            configured?.apply(this, arguments);
            this.t0xtRender?.();
        };
    },
});
