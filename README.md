# T0xTools

A small set of ComfyUI nodes with one clean look, made to keep everyday workflows tidy: write prompts in parts, stack LoRAs, pick a size in words you know, and see and keep your pictures without leaving the node.

The pack ships with its first workflow, **T2I - Krea 2**, and a **Krea 2 Prompting Guide** you can hand to any AI assistant.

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

**ComfyUI Manager:** search for **T0xTools** and install. *(Available once the pack is in the Comfy registry.)*

**By hand:** in `ComfyUI/custom_nodes`, run

```
git clone https://github.com/ToxicLizard99/ComfyUI-T0xTools ComfyUI-T0xTools
```

then restart ComfyUI. The pack has no extra Python requirements.

## The T2I - Krea 2 workflow

Text to image with **Krea 2 Turbo**: Prompt Stack → LoRA Loader → Krea 2 → Save Image, sized by the Resolution Picker. It opens with a worked example prompt, so the first run shows what it can do.

The workflow and the prompting guide are in [`example_workflows`](example_workflows). ComfyUI also lists the workflow in its template browser, under T0xTools.

### Models

From [Comfy-Org/Krea-2](https://huggingface.co/Comfy-Org/Krea-2) on Hugging Face:

| File | Folder | Size |
|---|---|---|
| [krea2_turbo_int8_convrot.safetensors](https://huggingface.co/Comfy-Org/Krea-2/resolve/main/diffusion_models/krea2_turbo_int8_convrot.safetensors) | `models/diffusion_models` | 12.6 GB |
| [qwen3vl_4b_int8_convrot.safetensors](https://huggingface.co/Comfy-Org/Krea-2/resolve/main/text_encoders/qwen3vl_4b_int8_convrot.safetensors) | `models/text_encoders` | 4.9 GB |
| [qwen_image_vae.safetensors](https://huggingface.co/Comfy-Org/Krea-2/resolve/main/vae/qwen_image_vae.safetensors) | `models/vae` | 242 MB |

### LoRAs

The LoRA Loader lists the stack I use, **all switched off**, so the workflow runs even if you have none of them. Download the ones you want into `models/loras/Krea2` and tick them.

| LoRA | Strength | Link |
|---|---|---|
| Head Size Slider | -1.00 | [Civitai](https://civitai.com/models/2785479?modelVersionId=3138325) |
| THE age slider | -1.00 | [Civitai](https://civitai.com/models/2533032?modelVersionId=3067659) |
| Breast Size Slider | 3.10 | [Civitai](https://civitai.com/models/2540187?modelVersionId=3131773) |
| Real / Fake Breast Slider | -2.50 | [Civitai](https://civitai.com/models/2554586?modelVersionId=3192618) |
| Areola Size Slider | -3.45 | [Civitai](https://civitai.com/models/2554618?modelVersionId=3120387) |
| BodyMod - Multiple Body Types (slimthick) | 3.50 | [Civitai](https://civitai.com/models/2941932?modelVersionId=3330897) |
| Skin Tone Slider | -1.05 | [Civitai](https://civitai.com/models/2540631?modelVersionId=3187970) |
| Beauty Enhancer + Realistic eyes | 1.00 | [Civitai](https://civitai.com/models/1397935?modelVersionId=3275295) |
| Hair Volume Slider | 1.00 | [Civitai](https://civitai.com/models/2541071?modelVersionId=3152350) |
| BloomGirls Ultrarealism v1.0 | 0.50 | [Civitai](https://civitai.com/models/2735553?modelVersionId=3191538) |
| Detail Slider | 1.50 | [Civitai](https://civitai.com/models/2772451?modelVersionId=3121642) |

### Settings

8 steps, CFG 1, sampler **er_sde**, scheduler **beta**. Krea 2 Turbo is distilled: keep CFG at 1. Pictures look best at **1080p** in the Resolution Picker; above about 2 megapixels skin can start to look speckled, so generate at 1080p and upscale after.

### Writing prompts

Open **Krea 2 Prompting Guide.md** (in `example_workflows`, next to the workflow). Paste everything below its line into Claude, ChatGPT or any AI assistant, add a sentence about the picture you want, and paste each of the nine lines it answers into the Prompt Stack row with the same title.

## Gallery

Made with the T2I - Krea 2 workflow, straight out of Save Image.

<table>
<tr><td width="33%"><img src="images/gallery/01-mountain-breakfast.jpg" alt="mountain breakfast"></td><td width="33%"><img src="images/gallery/02-rainy-night-cyclist.jpg" alt="rainy night cyclist"></td><td width="33%"><img src="images/gallery/03-potter.jpg" alt="potter"></td></tr>
<tr><td width="33%"><img src="images/gallery/04-fox-in-the-snow.jpg" alt="fox in the snow"></td><td width="33%"><img src="images/gallery/05-skateboarder.jpg" alt="skateboarder"></td><td width="33%"><img src="images/gallery/06-desert-fuel-stop.jpg" alt="desert fuel stop"></td></tr>
<tr><td width="33%"><img src="images/gallery/07-storm-sea-cliffs.jpg" alt="storm sea cliffs"></td><td width="33%"><img src="images/gallery/08-baker.jpg" alt="baker"></td><td width="33%"><img src="images/gallery/09-jazz-trumpet.jpg" alt="jazz trumpet"></td></tr>
</table>

## Good to know

- **Civitai lookup:** looking a LoRA up writes a small `.t0xtools.json` file next to it, so the next look works offline. Your API key, if you set one, is kept in ComfyUI's settings and is only sent to civitai.com and civitai.red. On a ComfyUI shared over a network (`--listen`), anyone using that ComfyUI can read its settings, key included.
- **Save Image** can save into ComfyUI's output folder or **any folder on your computer**: Desktop, Downloads and Pictures are in the Folder list, and the folder button picks any other. The folder button is Windows only and opens on the computer running ComfyUI. Save Image only ever writes new numbered PNGs; it never overwrites a file. Pictures saved outside the output folder don't show in ComfyUI's Assets panel.

## Licences

- **T0xTools** (the nodes and the workflow): [MIT](LICENSE). Free to use, copy, change and share, as long as the copyright notice stays with it. The **T0xTools name, the 🦎 lizard mark and the pack's identity are not covered by the MIT licence**: a changed or forked copy may not be presented as T0xTools or as made by me.
- **Krea 2** is released by Krea under the **Krea 2 Community License**. Read it before using the model or its pictures commercially: [LICENSE.pdf](https://huggingface.co/krea/Krea-2-Turbo/blob/main/LICENSE.pdf).
- Each LoRA has its own licence and terms on its Civitai page.

## Thanks

Save Image's preview and buttons and the Prompt Stack's rows follow ideas from [Pixaroma's ComfyUI nodes](https://github.com/pixaroma/ComfyUI-Pixaroma).

## Support

If T0xTools saves you time, you can support the work on [Ko-fi](https://ko-fi.com/toxiclizard).
