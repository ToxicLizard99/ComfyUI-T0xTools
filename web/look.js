// Every T0xTools node keeps the pack's own look: a colour picked in ComfyUI's menu, set by another pack or stored in an old
// workflow has no effect. Muted and bypassed still show, ComfyUI draws those itself.
import { app } from "../../scripts/app.js";

const LOOK = { color: "#2b2f35", bgcolor: "#23262b" };  // title bar, body

app.registerExtension({
    name: "T0xTools.Look",
    beforeRegisterNodeDef(nodeType, nodeData) {
        if (!nodeData.name.startsWith("T0xTools_")) return;
        const proto = nodeType.prototype;
        for (const [key, value] of Object.entries(LOOK)) {
            // ComfyUI keeps a node's colours in a store behind node.color: whatever is set, our colour goes in
            let from = Object.getPrototypeOf(proto), store;
            while (from && !(store = Object.getOwnPropertyDescriptor(from, key))) from = Object.getPrototypeOf(from);
            Object.defineProperty(proto, key, { configurable: true, get: () => value, set() { store?.set?.call(this, value); } });
        }
        for (const event of ["onNodeCreated", "onConfigure"]) {  // new nodes, and nodes loaded from a workflow
            const before = proto[event];
            proto[event] = function () {
                const r = before?.apply(this, arguments);
                for (const key in LOOK) { delete this[key]; this[key] = LOOK[key]; }
                return r;
            };
        }
    },
});
