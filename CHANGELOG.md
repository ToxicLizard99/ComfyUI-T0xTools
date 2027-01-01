# Changelog

## 1.0.1 (1 January 2027)

A bug fix release for all five nodes. There are no new nodes.

### Before you update

- **Node colours:** T0xTools nodes now always keep their own look, so a colour you gave one no longer shows. Colours may come back with the new designs planned for 2.0. Muted and bypassed nodes still look muted and bypassed.
- **First run:** the first run of a saved workflow is a full one, because the nodes now send less to ComfyUI. The pictures stay the same.
- **LoRA strengths:** a workflow saved with two strength boxes per LoRA goes back to one when the second box does nothing. Save the workflow to keep that.

### All nodes

- Text is used as you type it, so Ctrl+Enter runs what is on the screen.
- Edits that don't change the result, such as an empty LoRA row or an unticked prompt, no longer run the sampler again.
- Nodes keep the height you give them.

### LoRA Loader

- Importing LoRAs no longer turns on a second strength box that does nothing.
- Picking another LoRA for a row clears the old one's trigger words.
- A LoRA file replaced under the same name is loaded again, and shows its own trigger words.
- LoRAs of deleted loaders no longer stay in memory.
- The ↑ and ↓ keys step a strength as often as you press them, and strengths always show two decimals.
- Turning on "Separate model / clip" starts both strengths at the same value.
- The tick in Settings is visible.

### Prompt Rows

- Deleting a family asks first, in the node itself, also when you have only just typed it.
- Clicking a line puts the cursor on that line.
- Renaming a ticked row's code keeps its tick.

### Prompt Stack

- A row always shows all of its text, also after you make the node narrower.
- Saving the workflow right after typing keeps every letter.

### Resolution Picker

- Looking at another tab in Pro no longer changes the size.
- Going back to Simple keeps your shape and size selected.
- Simple and each Pro tab have their own height.
- Very extreme ratios no longer give a side of 1024 by mistake.

### Save Image

- A name that comes from a wire is shown, and the save buttons use it.
- Long messages wrap, so the file name can always be read.
- Opening a save folder that doesn't exist says so, instead of opening the output folder.
- A new picture is shown even when it reuses a deleted file's name, and pictures come back inside subgraphs.

## 1.0.0

The first release: Prompt Stack, LoRA Loader, Resolution Picker, Save Image and Prompt Rows.
