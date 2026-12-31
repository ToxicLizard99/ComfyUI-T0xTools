"""T0xTools: the T0x node pack, rebuilt node by node in one look. Node ids are T0xTools_<Name>."""
from comfy_api.latest import ComfyExtension, io

import asyncio
import json
import os
import shutil
import subprocess
import sys

import comfy.model_management
import folder_paths
import nodes
import torch

from .rows import parse_state, run_rows
from . import lora as L

WEB_DIRECTORY = "./web"
CATEGORY = "🦎 T0xTools/💬 Prompt & Rows"
CATEGORY_MODELS = "🦎 T0xTools/🧩 Models"
CATEGORY_IMAGE = "🦎 T0xTools/🖼️ Image"
_CACHE = L.LoraCache()


class PromptRows(io.ComfyNode):
    """Families of prompt rows in a cascade, edited in the node's panel (web/prompt_rows.js). Each family is a text box of
    'code | text' lines; a circle by the family runs all of it, a circle by a line runs that row. The panel keeps everything in
    rows_state as JSON. Every checked row comes out as one prompt, in panel order."""

    @classmethod
    def define_schema(cls) -> io.Schema:
        return io.Schema(
            node_id="T0xTools_PromptRows",
            display_name="Prompt Rows",
            category=CATEGORY,
            description="Families of prompt rows. Type one 'code | text' line per row in a family's box; tick the circle by the "
                        "family to run all of it, or the circles by single rows. Every ticked row becomes one prompt.",
            inputs=[io.String.Input("rows_state", default='{"tag": "pose", "families": []}', socketless=True, tooltip="The panel's families as JSON.")],
            outputs=[
                io.String.Output(display_name="prompts", is_output_list=True, tooltip="The text of every ticked row, in order."),
                io.String.Output(display_name="names", is_output_list=True, tooltip="001_code, 002_code… one per prompt, for file names."),
                io.String.Output(display_name="families", is_output_list=True, tooltip="The family each prompt came from, for routing."),
                io.String.Output(display_name="tag", tooltip="The node's tag (the {placeholder} these rows fill)."),
            ],
        )

    @classmethod
    def execute(cls, rows_state) -> io.NodeOutput:
        state = parse_state(rows_state)
        prompts, names, families = run_rows(state)
        return io.NodeOutput(prompts, names, families, state["tag"])


class PromptStack(io.ComfyNode):
    """Rows of prompt text, each with a title and an on circle, joined top to bottom into one text (web/prompt_stack.js).
    Titles are reminders only. The panel keeps the rows in stack_state as JSON."""

    @classmethod
    def define_schema(cls) -> io.Schema:
        return io.Schema(
            node_id="T0xTools_PromptStack",
            display_name="Prompt Stack",
            category=CATEGORY,
            description="Write a prompt in parts: one row per part, each with a title. Rows that are ticked are joined top to "
                        "bottom, with a space, into one text. Titles are only reminders and never reach the prompt.",
            inputs=[io.String.Input("stack_state", default='{"rows": []}', socketless=True, tooltip="The panel's rows as JSON.")],
            outputs=[io.String.Output(display_name="text", tooltip="The ticked rows joined into one prompt.")],
        )

    @classmethod
    def execute(cls, stack_state) -> io.NodeOutput:
        try:
            rows = json.loads(stack_state or "{}").get("rows", [])
        except (ValueError, AttributeError):
            rows = []
        parts = [str(r.get("text", "")).strip() for r in rows if isinstance(r, dict) and r.get("on", True)]
        return io.NodeOutput(" ".join(p for p in parts if p))


class LoraLoader(io.ComfyNode):
    """A stack of LoRAs edited in the node's panel (web/lora_loader.js): each row has on/off, a LoRA from the loras
    folder, its strength and its trigger words as plain text. Rows are applied top to bottom. With no row on, the node
    passes the model and clip through untouched. The panel keeps everything in lora_state as JSON."""

    @classmethod
    def define_schema(cls) -> io.Schema:
        return io.Schema(
            node_id="T0xTools_LoraLoader",
            display_name="LoRA Loader",
            category=CATEGORY_MODELS,
            description="Stack LoRAs in one node, applied top to bottom. Tick a row to use it, drag rows by the grip to "
                        "reorder, click the name for the library, i for the file's info and the optional Civitai lookup, "
                        "the arrow for its trigger words. With nothing ticked the node passes the model through.",
            inputs=[
                io.Model.Input("model"),
                io.Clip.Input("clip", optional=True),
                io.String.Input("lora_state", default='{"rows": []}', socketless=True, tooltip="The panel's rows as JSON."),
            ],
            outputs=[io.Model.Output(display_name="MODEL"), io.Clip.Output(display_name="CLIP"),
                     io.String.Output(display_name="triggers", tooltip="The trigger words of every ticked row, joined with commas.")],
            hidden=[io.Hidden.unique_id],
        )

    @classmethod
    def fingerprint_inputs(cls, lora_state="", **kwargs):
        """ComfyUI runs the node again when this changes: a LoRA in use was replaced by another file of the same name."""
        state = json.loads(lora_state or "{}")
        marks = []
        for r in state.get("rows", []):
            sm = float(r.get("strength", 1))
            sc = float(r.get("clip_strength", sm)) if state.get("separate") else sm
            if r.get("on", True) and r.get("name") and (sm or sc):
                path = folder_paths.get_full_path("loras", r["name"])
                marks.append(L.stamp(path) if path else None)
        return json.dumps(marks)

    @classmethod
    def execute(cls, model, lora_state, clip=None) -> io.NodeOutput:
        import comfy.sd
        import comfy.utils
        state = json.loads(lora_state or "{}")
        separate = bool(state.get("separate"))
        sep = state.get("separator", ", ")
        # a row with no "on" field counts as on, as the panel shows it
        rows = [r for r in state.get("rows", []) if r.get("on", True) and r.get("name")]
        triggers = sep.join(t for t in (str(r.get("triggers", "")).strip().strip(",") for r in rows) if t)
        used = []
        for r in rows:
            sm = float(r.get("strength", 1))
            sc = float(r.get("clip_strength", sm)) if separate else sm
            if sm == 0 and sc == 0:
                continue
            path = folder_paths.get_full_path_or_raise("loras", r["name"])
            lora = _CACHE.get(path, lambda p: comfy.utils.load_torch_file(p, safe_load=True))
            model, clip = comfy.sd.load_lora_for_models(model, clip, lora, sm, sc if clip is not None else 0)
            used.append(path)
        _CACHE.settle(str(cls.hidden.unique_id), used, state.get("memory", "last"))
        return io.NodeOutput(model, clip, triggers)


def _output_folders():
    """The output folder and its subfolders two levels deep, as paths relative to it ('/' separated)."""
    root = folder_paths.get_output_directory()
    found = []
    for top in sorted(os.listdir(root), key=str.lower):
        if top.startswith(".") or not os.path.isdir(os.path.join(root, top)):
            continue
        found.append(top)
        found += [top + "/" + sub for sub in sorted(os.listdir(os.path.join(root, top)), key=str.lower)
                  if not sub.startswith(".") and os.path.isdir(os.path.join(root, top, sub))]
    return ["(output)"] + found


class SaveImage(io.ComfyNode):
    """Shows the pictures in the node and keeps them. Preview mode writes them to Comfy's temp folder (kept only when
    Save Output or Save Disk is pressed); Save mode writes every run into the chosen folder of the output folder. The
    panel (web/save_image.js) holds the picture area and the Save Disk / Save Output / Copy / Open buttons."""

    @classmethod
    def define_schema(cls) -> io.Schema:
        return io.Schema(
            node_id="T0xTools_SaveImage",
            display_name="Save Image",
            category=CATEGORY_IMAGE,
            description="Preview mode: the pictures show in the node and are kept only when you press Save Output or Save "
                        "Disk. Save mode: every run is saved as PNG, with the workflow inside, into the folder you pick: one "
                        "of ComfyUI's output folder, or any folder on the computer (Desktop, Downloads…).",
            inputs=[
                io.Image.Input("images"),
                io.String.Input("folder", default="(output)", tooltip="A folder of the output folder, (output) itself, or a full path to any folder."),
                io.String.Input("name", default="image", tooltip="The file name; a five-digit counter is added."),
                # last, so workflows saved before it existed keep their folder and name; the panel opens those in Save mode, as before
                io.Combo.Input("mode", options=["preview", "save"], default="preview",
                               tooltip="preview: kept only when you press a save button. save: every run is saved."),
            ],
            outputs=[],
            is_output_node=True,
            hidden=[io.Hidden.prompt, io.Hidden.extra_pnginfo],
        )

    @classmethod
    def execute(cls, images, mode, folder, name) -> io.NodeOutput:
        prompt, extra = cls.hidden.prompt, cls.hidden.extra_pnginfo
        if mode == "save" and not _is_outside(folder):
            saved = nodes.SaveImage().save_images(images, _save_prefix(folder, name), prompt=prompt, extra_pnginfo=extra)["ui"]["images"]
        else:
            if mode == "save":
                # a folder anywhere on the computer (Desktop, Downloads…): the files are written there, and the node
                # shows preview copies, because ComfyUI can only display pictures from its own folders
                from PIL import Image
                info = _png_info(prompt, extra)
                for img in images:
                    pil = Image.fromarray((255.0 * img.cpu().numpy()).clip(0, 255).astype("uint8"))
                    _write_new_png(_outside_dir(folder), _stem(name), pil, info)
            saved = nodes.PreviewImage().save_images(images, "t0xt_preview", prompt=prompt, extra_pnginfo=extra)["ui"]["images"]
        # "images" lets Comfy's queue, jobs and history show the pictures; the panel hides Comfy's own node preview.
        # Each picture carries its name: the panel can't read a wired one by itself, and a list gives every picture its own
        return io.NodeOutput(ui={"images": [{**f, "t0xt_name": name} for f in saved]})


def _rel_folder(folder):
    return "" if folder in (None, "", "(output)") else str(folder).replace("\\", "/").strip("/")


def _stem(name):
    """The file name, with characters Windows can't use replaced (so a ':' can't write an alternate data stream)."""
    return "".join("_" if c in '<>:"|?*\\/' or ord(c) < 32 else c for c in (name or "").strip()).strip(" .") or "image"


def _is_outside(folder):
    """A full path (C:\\Users\\…\\Desktop, /home/…) means a folder anywhere on the computer; anything else is a folder
    of the output folder."""
    return bool(folder) and folder != "(output)" and os.path.isabs(os.path.expanduser(str(folder)))


def _outside_dir(folder):
    full = os.path.realpath(os.path.expanduser(str(folder)))
    os.makedirs(full, exist_ok=True)
    return full


def _save_prefix(folder, name):
    """output-relative prefix for a folder of the output folder + name. A relative folder may not climb out of output
    (a folder elsewhere is given as a full path instead)."""
    rel = _rel_folder(folder)
    root = folder_paths.get_output_directory()
    if not folder_paths.is_within_directory(root, os.path.join(root, rel)):
        raise ValueError("Save Image: pick the folder with the folder button, or give its full path.")
    return (rel + "/" if rel else "") + _stem(name)


def _png_info(prompt, extra):
    """The same text chunks ComfyUI's own Save Image writes, so a saved PNG dragged into ComfyUI opens its workflow."""
    from PIL.PngImagePlugin import PngInfo
    info = PngInfo()
    if prompt is not None:
        info.add_text("prompt", json.dumps(prompt))
    for k, v in (extra or {}).items():
        info.add_text(k, json.dumps(v))
    return info


def _next_counter(folder, stem):
    """The next free number for stem_#####_.png in a folder (1 if the folder doesn't exist yet)."""
    try:
        names = os.listdir(folder)
    except OSError:
        return 1
    best, pre = 0, stem.lower() + "_"
    for n in names:
        low = n.lower()
        if low.startswith(pre) and low.endswith("_.png") and low[len(pre):-5].isdigit():
            best = max(best, int(low[len(pre):-5]))
    return best + 1


def _write_new_png(folder, stem, pil, info):
    """Writes a new numbered PNG and never touches an existing file. Returns its file name."""
    counter = _next_counter(folder, stem)
    for _ in range(10000):
        out = f"{stem}_{counter:05}_.png"
        try:
            with open(os.path.join(folder, out), "xb") as fh:
                pil.save(fh, "PNG", pnginfo=info, compress_level=4)
            return out
        except FileExistsError:
            counter += 1
    raise OSError("no free file name")


class ResolutionPicker(io.ComfyNode):
    """Width, height and an empty latent from the panel (web/resolution_picker.js). Simple: a shape and a size in words
    people know (240p to 4K, the short side). Pro: Resolution, Ratio or Megapixels, rounded to 8/16/32/64.
    The panel works the size out and keeps it in res_state; this node reads it back."""

    @classmethod
    def define_schema(cls) -> io.Schema:
        return io.Schema(
            node_id="T0xTools_ResolutionPicker",
            display_name="Resolution Picker",
            category=CATEGORY_IMAGE,
            description="Pick a shape and a size (1080p, 4K…) in Simple, or switch to Pro for an exact size, your own ratio or "
                        "megapixels. Batch sets how many pictures one run makes. Outputs width, height and an empty latent at that size.",
            inputs=[io.String.Input("res_state", default='{"w": 1088, "h": 1920}', socketless=True, tooltip="The panel's choice as JSON.")],
            outputs=[io.Int.Output(display_name="width"), io.Int.Output(display_name="height"),
                     io.Latent.Output(display_name="LATENT", tooltip="An empty latent at this size and batch, like Empty Latent Image.")],
        )

    @classmethod
    def execute(cls, res_state) -> io.NodeOutput:
        state = json.loads(res_state or "{}")
        w = max(16, min(16384, int(state.get("w", 1024))))
        h = max(16, min(16384, int(state.get("h", 1024))))
        batch = max(1, min(64, int(state.get("batch", 1))))
        latent = torch.zeros([batch, 4, h // 8, w // 8], device=comfy.model_management.intermediate_device(), dtype=comfy.model_management.intermediate_dtype())
        return io.NodeOutput(w, h, {"samples": latent, "downscale_ratio_spacial": 8})


def _routes():
    try:
        from aiohttp import web
        from server import PromptServer
    except ImportError:
        return
    from PIL import Image
    from PIL.PngImagePlugin import PngInfo

    browse_lock = asyncio.Lock()

    def _forget_loaders(data):
        """Each time a job is queued, frees the LoRAs of loaders that are in no job: not this one, nor any running or waiting."""
        if isinstance(data.get("prompt"), dict):
            running, waiting = PromptServer.instance.prompt_queue.get_current_queue_volatile()
            _CACHE.forget([data["prompt"]] + [job[2] for job in running + waiting], "T0xTools_LoraLoader")
        return data

    PromptServer.instance.add_on_prompt_handler(_forget_loaders)

    def _path(request):
        name = request.query.get("name", "")
        path = folder_paths.get_full_path("loras", name) if name else None
        if not path:
            raise web.HTTPNotFound(text="no such LoRA")
        return path

    def _in_output(rel):
        """The folder's real path if it is inside the output folder and exists, else None."""
        root = folder_paths.get_output_directory()
        full = os.path.realpath(os.path.join(root, _rel_folder(rel)))
        return full if folder_paths.is_within_directory(root, full) and os.path.isdir(full) else None

    def _open_folder(path, select=False):
        """Opens a folder (or a file's folder with the file selected) in the system's file manager. True if launched."""
        try:
            if sys.platform == "win32":
                if select:
                    subprocess.Popen(["explorer", "/select,", os.path.normpath(path)])
                else:
                    os.startfile(path)
            elif sys.platform == "darwin":
                subprocess.Popen(["open", "-R", path] if select else ["open", path])
            else:
                subprocess.Popen(["xdg-open", os.path.dirname(path) if select else path])
            return True
        except OSError:
            return False

    @PromptServer.instance.routes.get("/t0xtools/save/caps")
    async def save_caps(request):
        # what this server can do for the Save Image panel
        return web.json_response({"browse": sys.platform == "win32"})

    def _shortcuts():
        """The user's Desktop, Downloads and Pictures folders, where they exist."""
        home = os.path.expanduser("~")
        return [p for p in (os.path.join(home, d) for d in ("Desktop", "Downloads", "Pictures")) if os.path.isdir(p)]

    @PromptServer.instance.routes.get("/t0xtools/save/folders")
    async def save_folders(request):
        found = _output_folders()
        also = request.query.get("also", "")  # a folder picked with the folder button stays listed while it exists
        if also and also not in found and (_in_output(also) or (_is_outside(also) and os.path.isdir(also))):
            found.append(also)
        return web.json_response(found + [p for p in _shortcuts() if p not in found])

    def _frame_path(f):
        """A {filename, subfolder, type} picture from this node as a real path, only inside temp or output."""
        if not isinstance(f, dict) or f.get("type") not in ("temp", "output"):
            return None
        base = folder_paths.get_directory_by_type(f["type"])
        full = os.path.realpath(os.path.join(base, str(f.get("subfolder") or ""), os.path.basename(str(f.get("filename") or ""))))
        return full if folder_paths.is_within_directory(base, full) and os.path.isfile(full) else None

    def _keep(src, folder, name):
        """Writes the picture as a new numbered PNG (never over an existing file), re-encoded at Comfy's usual
        compression, with its workflow and prompt text kept. Returns where it went, for the confirmation."""
        if _is_outside(folder):
            target, shown = _outside_dir(folder), os.path.realpath(os.path.expanduser(folder))
        else:
            prefix = _save_prefix(folder, name)
            target = os.path.join(folder_paths.get_output_directory(), os.path.dirname(prefix))
            os.makedirs(target, exist_ok=True)
            shown = "output/" + os.path.dirname(prefix) if os.path.dirname(prefix) else "output"
        with Image.open(src) as im:
            im.load()
            info = PngInfo()
            for k, v in (im.text or {}).items():
                info.add_text(k, v)
            out = _write_new_png(target, _stem(name), im, info)
        return shown.rstrip("/\\") + "/" + out

    @PromptServer.instance.routes.post("/t0xtools/save/keep")
    async def save_keep(request):
        # Save Output: the picture (it already carries the run's workflow) into the folder with the next number
        body = await request.json()
        src = _frame_path(body.get("frame"))
        if not src:
            return web.json_response({"error": "That picture is no longer there. Run again."})
        try:
            saved = await asyncio.to_thread(_keep, src, body.get("folder", ""), body.get("name", ""))
        except Exception as e:
            return web.json_response({"error": f"Couldn't save it: {e}"})
        return web.json_response({"saved": saved})

    @PromptServer.instance.routes.get("/t0xtools/save/next")
    async def save_next(request):
        # the name Save Disk suggests: the next free number for this name. Never creates the folder.
        folder = request.query.get("folder", "")
        if _is_outside(folder):
            stem = _stem(request.query.get("name", ""))
            return web.json_response({"name": f"{stem}_{_next_counter(os.path.expanduser(folder), stem):05}_.png"})
        try:
            prefix = _save_prefix(request.query.get("folder", ""), request.query.get("name", ""))
        except ValueError:
            prefix = "image"
        sub = os.path.dirname(prefix)
        if sub and not os.path.isdir(os.path.join(folder_paths.get_output_directory(), sub)):
            return web.json_response({"name": f"{os.path.basename(prefix)}_00001_.png"})
        _, fname, counter, _, _ = folder_paths.get_save_image_path(prefix, folder_paths.get_output_directory())
        return web.json_response({"name": f"{fname}_{counter:05}_.png"})

    @PromptServer.instance.routes.post("/t0xtools/save/reveal")
    async def save_reveal(request):
        # opens the save folder in the file manager, or says it's missing: never another folder in its place
        body = await request.json()
        folder = body.get("folder", "")
        outside = os.path.realpath(os.path.expanduser(folder)) if _is_outside(folder) else None
        full = (outside if os.path.isdir(outside) else None) if outside else _in_output(folder)
        if not full:
            return web.json_response({"ok": False, "missing": True})
        return web.json_response({"ok": _open_folder(full)})

    @PromptServer.instance.routes.post("/t0xtools/save/browse")
    async def save_browse(request):
        # Windows' folder picker, opened on this computer, starting in the current folder; any folder can be picked.
        # One dialog at a time, only for a browser on this same computer (the dialog opens on its desktop).
        if sys.platform != "win32":
            return web.json_response({"error": "The folder picker is only available on Windows."})
        if request.remote not in ("127.0.0.1", "::1", "localhost"):
            return web.json_response({"error": "The folder picker opens on the computer running ComfyUI, so it only works from that computer."})
        if browse_lock.locked():
            return web.json_response({"error": "A folder picker is already open."})
        body = await request.json()
        root = os.path.realpath(folder_paths.get_output_directory())
        cur = body.get("current", "")
        start = (os.path.realpath(cur) if _is_outside(cur) and os.path.isdir(cur) else None) or _in_output(cur) or root
        ps = ("[Console]::OutputEncoding=[System.Text.Encoding]::UTF8;"
              "Add-Type -AssemblyName System.Windows.Forms;"
              "$o=New-Object System.Windows.Forms.Form -Property @{TopMost=$true;ShowInTaskbar=$false};"
              "$d=New-Object System.Windows.Forms.FolderBrowserDialog;"
              "$d.Description='Pick the folder to save into';$d.ShowNewFolderButton=$true;"
              "$d.SelectedPath=$env:T0XT_START;"
              "if($d.ShowDialog($o) -eq 'OK'){[Console]::Out.Write($d.SelectedPath)}")

        def run():
            # PowerShell 7 (.NET) shows the real Explorer "Select folder" window; Windows PowerShell 5 only has the old tree box
            shell = shutil.which("pwsh") or "powershell"
            try:
                r = subprocess.run([shell, "-NoProfile", "-STA", "-Command", ps], capture_output=True, encoding="utf-8",
                                   errors="replace", timeout=600, env={**os.environ, "T0XT_START": start},
                                   creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            except subprocess.TimeoutExpired:
                return ""
            return (r.stdout or "").strip()

        async with browse_lock:
            picked = await asyncio.to_thread(run)
        if not picked:
            return web.json_response({"cancelled": True})
        full = os.path.realpath(picked)
        if not folder_paths.is_within_directory(root, full):
            return web.json_response({"folder": full})  # anywhere on the computer: kept as its full path
        rel = os.path.relpath(full, root).replace("\\", "/")
        return web.json_response({"folder": "(output)" if rel == "." else rel})

    @PromptServer.instance.routes.get("/t0xtools/lora/list")
    async def lora_list(request):
        return web.json_response(folder_paths.get_filename_list("loras"))

    @PromptServer.instance.routes.get("/t0xtools/lora/info")
    async def lora_info(request):
        path = _path(request)
        return web.json_response({**L.file_info(path), "dir": os.path.dirname(path)})

    @PromptServer.instance.routes.post("/t0xtools/lora/reveal")
    async def lora_reveal(request):
        # opens the file's folder on this computer with the file selected; only for files in the loras folders
        return web.json_response({"ok": _open_folder(_path(request), select=True)})

    @PromptServer.instance.routes.post("/t0xtools/lora/civitai")
    async def lora_civitai(request):
        # a POST: it hashes the file, asks Civitai and writes the answer next to the LoRA
        path = _path(request)
        try:
            rec = await asyncio.to_thread(L.civitai_lookup, path, request.headers.get("X-Civitai-Key", "").strip(), request.query.get("red_first") == "1")
        except Exception as e:
            return web.json_response({"error": f"Civitai lookup failed: {e}"}, status=502)
        return web.json_response(rec)


_routes()


class T0xToolsExtension(ComfyExtension):
    async def get_node_list(self) -> list[type[io.ComfyNode]]:
        return [PromptRows, PromptStack, LoraLoader, SaveImage, ResolutionPicker]


async def comfy_entrypoint() -> T0xToolsExtension:
    return T0xToolsExtension()
