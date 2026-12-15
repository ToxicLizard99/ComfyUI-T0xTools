# T0xTools

A small set of ComfyUI nodes with one clean look, made to keep everyday workflows tidy: write prompts in parts, stack LoRAs, pick a size in words you know, and see and keep your pictures without leaving the node.

▶️ **[Watch the intro on YouTube](https://www.youtube.com/watch?v=prCiI1VtRw0)**: the nodes, the first workflow and what's next.

## The nodes

All of them are under **🦎 T0xTools** in the node menu.

| Node | What it does |
|---|---|
| **Prompt Stack** | Write one prompt in parts. Each row has a title, an on circle and its own text box; the ticked rows are joined into one prompt, shown live at the bottom. Drag a row's number to reorder it, fold rows you're done with. |
| **LoRA Loader** | Stack LoRAs in one node, applied top to bottom. Tick, set strength, read and pick trigger words, browse your LoRA folders, open a LoRA's folder, look a LoRA up on Civitai (optional), and import the stack from another loader. With nothing ticked, the model passes through untouched. |
| **Resolution Picker** | **Simple:** pick a shape (1:1 to 21:9) and a size people know (240p to 4K). **Pro:** an exact resolution, your own ratio, or megapixels, rounded to 8, 16, 32 or 64. **Batch** sets how many pictures one run makes. Outputs width, height and an empty latent. |
| **Save Image** | **Preview** mode shows the pictures in the node and keeps only the ones you save; **Save** mode keeps every run. Save into the output folder or any folder on your computer. Save Disk, Save Output, Copy and Open act on the selected picture; the folder button opens the save folder. Every kept PNG carries the workflow that made it. |
| **Prompt Rows** | Families of prompt rows (`code \| text`) with tick circles; every ticked row becomes one prompt in a batch. Made for datasets and pose lists. |

## Install

**ComfyUI Manager:** open the Manager, search for **T0xTools** and install.

**By hand:** in `ComfyUI/custom_nodes`, run

```
git clone https://github.com/ToxicLizard99/ComfyUI-T0xTools ComfyUI-T0xTools
```

then restart ComfyUI. The pack has no extra Python requirements.

## Workflows

Workflows built with T0xTools live in their own repositories:

- **[Krea 2 Image Generation](https://github.com/ToxicLizard99/Krea-2-Image-Generation)**: text to image with Krea 2 Turbo, with a prompting guide you can hand to any AI assistant.

## Good to know

- **Civitai lookup:** looking a LoRA up writes a small `.t0xtools.json` file next to it, so the next look works offline. Your API key, if you set one, is kept in ComfyUI's settings and is only sent to civitai.com and civitai.red. On a ComfyUI shared over a network (`--listen`), anyone using that ComfyUI can read its settings, key included.
- **Save Image** can save into ComfyUI's output folder or **any folder on your computer**: Desktop, Downloads and Pictures are in the Folder list, and the folder button picks any other. The folder button is Windows only and opens on the computer running ComfyUI. Save Image only ever writes new numbered PNGs; it never overwrites a file. Pictures saved outside the output folder don't show in ComfyUI's Assets panel.

## Licences

- **T0xTools** (the nodes): [MIT](LICENSE). Free to use, copy, change and share, as long as the copyright notice stays with it. The **T0xTools name, the 🦎 lizard mark and the pack's identity are not covered by the MIT licence**: a changed or forked copy may not be presented as T0xTools or as made by me.

## Thanks

Save Image's preview and buttons and the Prompt Stack's rows follow ideas from [Pixaroma's ComfyUI nodes](https://github.com/pixaroma/ComfyUI-Pixaroma).

## Support

If T0xTools saves you time, you can support the work on [Ko-fi](https://ko-fi.com/toxiclizard).
