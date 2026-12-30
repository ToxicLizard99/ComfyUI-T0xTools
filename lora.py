"""LoRA Loader helpers: reading a LoRA file's own metadata (trigger words, base, rank), the optional Civitai lookup,
and the cache that the memory setting controls. No ComfyUI imports at module level, so it can be tested on its own."""
import hashlib
import json
import os
import struct
import urllib.error
import urllib.parse
import urllib.request

SIDECAR = ".t0xtools.json"


# how a LoRA's weights are named when they belong to the text encoder: the only ones ComfyUI applies a clip strength to
CLIP_PARTS = ("text_encoder", "lora_te", "lora_prior_te")


def read_head(path):
    """The head of a .safetensors file: every weight's name, and __metadata__. Loads no weights."""
    try:
        with open(path, "rb") as f:
            n = struct.unpack("<Q", f.read(8))[0]
            if n <= 0 or n > 100_000_000:
                return {}
            return json.loads(f.read(n))
    except (OSError, ValueError, struct.error):
        return {}


def has_clip_part(head):
    """Whether a clip strength can change anything with this LoRA. None when the file couldn't be read."""
    return any(k.startswith(CLIP_PARTS) for k in head) if head else None


def _split_words(text):
    return [w.strip() for w in str(text).replace("\n", ",").split(",") if w.strip()]


def trigger_words(meta, limit=8):
    """Trigger words stored in the file: the explicit trigger phrase first, then the most frequent training tags."""
    words = []
    for key in ("modelspec.trigger_phrase", "ss_trigger_words", "trigger_words", "trained_words"):
        if meta.get(key):
            words += _split_words(meta[key])
    if not words and meta.get("ss_tag_frequency"):
        try:
            freq = json.loads(meta["ss_tag_frequency"])
            counts = {}
            for tags in freq.values():
                for tag, c in tags.items():
                    counts[tag.strip()] = counts.get(tag.strip(), 0) + int(c)
            words = [t for t, _ in sorted(counts.items(), key=lambda kv: -kv[1])[:3] if t]
        except (ValueError, AttributeError, TypeError):
            pass
    seen, out = set(), []
    for w in words:
        if w.lower() not in seen:
            seen.add(w.lower())
            out.append(w)
    return out[:limit]


def sidecar_path(path):
    return os.path.splitext(path)[0] + SIDECAR


def read_sidecar(path):
    try:
        with open(sidecar_path(path), encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def _civitai_info(path):
    """An existing .civitai.info file next to the LoRA (written by other managers): its trained words, if any."""
    try:
        with open(os.path.splitext(path)[0] + ".civitai.info", encoding="utf-8") as f:
            return [w.strip() for w in json.load(f).get("trainedWords") or [] if w.strip()]
    except (OSError, ValueError, AttributeError):
        return []


def file_info(path):
    head = read_head(path)
    meta = head.get("__metadata__") or {}
    base = meta.get("modelspec.architecture") or meta.get("ss_base_model_version") or ""
    return {
        "base": base,
        "rank": meta.get("ss_network_dim") or "",
        "clip": has_clip_part(head),
        "words": trigger_words(meta),
        "civitai": read_sidecar(path),
        "info_words": _civitai_info(path),
    }


def sha256(path):
    """The file's SHA-256, reused from its sidecar while the file's size and date are unchanged (LoRAs are big)."""
    st = os.stat(path)
    old = read_sidecar(path) or {}
    if old.get("sha256") and old.get("_size") == st.st_size and old.get("_mtime") == int(st.st_mtime):
        return old["sha256"]
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def _adult(img):
    level = img.get("nsfwLevel")
    return img.get("nsfw") in (True, "X", "XXX", "Mature") or (isinstance(level, int) and level >= 4)


class _KeepKeyOnCivitai(urllib.request.HTTPRedirectHandler):
    """Follows redirects, but drops the Authorization header if one leaves Civitai's own sites."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        new = super().redirect_request(req, fp, code, msg, headers, newurl)
        host = urllib.parse.urlparse(newurl).hostname or ""
        if new is not None and not any(host == h or host.endswith("." + h) for h in CIVITAI_HOSTS):
            new.headers.pop("Authorization", None)
            new.unredirected_hdrs.pop("Authorization", None)
        return new


# civitai.red is Civitai's own site for adult models; the key is only ever sent to these two
CIVITAI_HOSTS = ("civitai.com", "civitai.red")


def civitai_lookup(path, key="", red_first=False, timeout=30):
    """Looks the file up on Civitai by its hash and saves what it finds next to the file, so the next look is offline.
    civitai.com and civitai.red are tried in turn (red first when asked); a key lets it see models hidden from
    anonymous lookups. Returns the saved record, or {"found": False}."""
    digest = sha256(path)
    headers = {"User-Agent": "T0xTools-LoraLoader"}
    if key:
        headers["Authorization"] = "Bearer " + key
    hosts = ["civitai.red", "civitai.com"] if red_first else ["civitai.com", "civitai.red"]
    opener = urllib.request.build_opener(_KeepKeyOnCivitai)
    data, last, found_on = None, None, "civitai.com"
    for host in hosts:
        req = urllib.request.Request(f"https://{host}/api/v1/model-versions/by-hash/{digest}", headers=headers)
        try:
            with opener.open(req, timeout=timeout) as r:
                data = json.load(r)
            found_on = host
            break
        except urllib.error.HTTPError as e:
            if e.code != 404:
                last = e
        except urllib.error.URLError as e:
            last = e
    if data is None:
        if last is not None:
            raise last
        rec = {"found": False, "sha256": digest}
        _save_sidecar(path, rec)
        return rec
    images = data.get("images") or []
    safe = next((im for im in images if not _adult(im) and im.get("type", "image") == "image"), None)
    any_img = next((im for im in images if im.get("type", "image") == "image"), None)
    rec = {
        "found": True, "sha256": digest,
        "name": (data.get("model") or {}).get("name", ""),
        "version": data.get("name", ""),
        "base": data.get("baseModel", ""),
        "words": [w.strip() for w in data.get("trainedWords") or [] if w.strip()],
        "url": f"https://{found_on}/models/{data.get('modelId')}?modelVersionId={data.get('id')}",
        "preview": (safe or {}).get("url", ""),
        "preview_adult": (any_img or {}).get("url", "") if not safe else "",
    }
    _save_sidecar(path, rec)
    return rec


def _save_sidecar(path, rec):
    try:
        st = os.stat(path)
        rec = {**rec, "_size": st.st_size, "_mtime": int(st.st_mtime)}
        with open(sidecar_path(path), "w", encoding="utf-8") as f:
            json.dump(rec, f, indent=1)
    except OSError:
        pass


def stamp(path):
    """A file's date and size: another version saved under the same name has another stamp."""
    st = os.stat(path)
    return [st.st_mtime_ns, st.st_size]


class LoraCache:
    """Loaded LoRA files kept between runs, as each node's memory setting says: 'last' keeps its most recent one (like
    ComfyUI's own loader), 'all' keeps every file its stack used, 'none' keeps nothing. Each node keeps its own set, so
    two loaders in one workflow never throw out each other's files; a file goes only when no node keeps it."""

    def __init__(self):
        self.files = {}
        self.keep = {}

    def get(self, path, load):
        mark = stamp(path)
        if path in self.files and self.files[path][0] != mark:
            del self.files[path]  # replaced on disk: let the old one go before loading the new one
        if path not in self.files:
            self.files[path] = (mark, load(path))
        return self.files[path][1]

    def settle(self, node, used, mode):
        if mode == "all":
            self.keep[node] = set(used)
        elif mode == "none":
            self.keep[node] = set()
        else:
            self.keep[node] = {used[-1]} if used else set()
        self._drop(list(self.files))

    def forget(self, prompts, kind):
        """Lets go of the files of every loader that is in none of these jobs: it was deleted, or its workflow is not the
        one running now. A node made while a job runs is named after the node that made it, as in '12.0.0.5'."""
        gone = []
        for node in list(self.keep):
            root = node.split(".")[0]
            if not any(p.get(node, {}).get("class_type") == kind or (root != node and root in p) for p in prompts):
                gone += self.keep.pop(node, ())
        self._drop(gone)

    def _drop(self, paths):
        wanted = set().union(*list(self.keep.values()))
        for p in paths:
            if p not in wanted:
                self.files.pop(p, None)
