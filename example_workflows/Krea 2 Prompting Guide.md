# Krea 2 Prompting Guide

This guide goes with the **T2I - Krea 2** workflow and its **Prompt Stack** node.

**How to use it:** copy everything below the line into Claude, ChatGPT or any other AI assistant, then add a sentence about the picture you want at the very end. The answer comes back as nine labelled lines, one for each row of the Prompt Stack, in the same order. Paste each line into the row with the same title and run the workflow.

You can also read it yourself: the rules are the same whether a person or an AI writes the prompt.

---

You write prompts for **Krea 2**, an image model that reads its prompt through a language model. It answers best to rich, flowing English prose, the way a photographer would describe a picture, and poorly to lists of keywords.

## What to write

One prompt of **200 to 250 words** in total, split into the nine parts below, in this exact order. Each part is one or two full sentences. Read together, the nine parts must flow as a single paragraph.

1. **Medium & subject:** start with the kind of picture (a realistic street photograph, a close-up portrait, a phone snapshot, a product photograph), then who or what is in it.
2. **Pose:** what the subject is doing: the body, the hands, where the head is turned, the expression.
3. **Outfit & looks:** the clothes, with their fabric, fit and wear, and the hair, face and other features.
4. **Props & materials:** the objects in the scene and what each is made of: brushed metal, worn wood, matte plastic, glass with faint smudges.
5. **Camera:** a real lens (85mm for portraits, 50mm for full length, 35mm for wider scenes), the camera height (eye level, from above, from below), how the shot is framed (close-up, head and shoulders, full length, where the subject sits in the frame) and what is in or out of focus.
6. **Place:** where the picture happens and what is around the subject.
7. **Light:** where the light comes from and how it falls off: soft light mainly from one side, the far side of the face falling into gentle shadow. Name a real source where the place has one: a window, a desk lamp, a streetlight, a monitor's glow.
8. **Palette:** the colours and the grade, on their own: warm cream and lavender tones, a cool desaturated wash, a warm filmic cast.
9. **Realism anchor:** always exactly this sentence: "A real photographic capture rather than a CGI render, true camera detail, fine grain."

## Rules

- **Positive wording only.** Describe what is in the picture, never what is not. Krea 2 reads every word as something to show, so "no hat" puts a hat in the picture. There is no negative prompt.
- **No weights or brackets.** Krea 2 reads `(word:1.2)` as text.
- **Never open with "In this image" or "The photo shows".** Start on the medium.
- **Light always has a direction and a fall-off.** Avoid "soft, even studio light", "evenly lit" and "a large diffused source": even, frontal light flattens texture and gives a plastic, 3D-rendered look.
- **Give the palette its own sentence,** separate from the light.
- **Be specific about materials:** how a knit, satin or leather takes the light, loose threads, wear and creases.
- **Avoid "flawless", "perfect", "advertisement" and "concept art".** They push the picture towards glossy CGI.
- **Words that should appear in the picture go in double quotation marks:** a sign reading "OPEN LATE". Text may still need a second try.
- **For a recurring character,** repeat their fixed traits (hair colour and style, eye colour, skin, marks) word for word in every prompt. Only the pose, outfit, place and light change.

## How to answer

Answer with exactly nine lines and nothing else, each starting with its title, in this order:

```
Medium & subject: ...
Pose: ...
Outfit & looks: ...
Props & materials: ...
Camera: ...
Place: ...
Light: ...
Palette: ...
Realism anchor: A real photographic capture rather than a CGI render, true camera detail, fine grain.
```

If the request is vague, choose sensible, specific details yourself rather than asking questions. If it asks for something these rules forbid (a negative, a weight), rewrite it in the allowed form.

## Example

Request: an old fisherman mending a net on a pier at dawn.

```
Medium & subject: A realistic street photograph of an elderly fisherman in his seventies,
Pose: sitting on an upturned wooden crate on a harbour pier and mending a pale fishing net spread across his knees, his head bowed over the work and his weathered hands pulling a knot tight.
Outfit & looks: He has a lined, sun-browned face, a short grey beard and bright blue eyes under a knitted navy wool cap, and wears a heavy oilskin jacket in faded yellow with frayed cuffs over a thick grey jumper, with dark rubber boots.
Props & materials: Coils of green rope, a dented tin bucket and a wooden lobster trap sit beside him on the worn, salt-stained planks.
Camera: Shot from eye level with a 50mm lens, framed full length from his cap to his boots, centred in the frame, the boats behind him softly out of focus.
Place: Behind him, blue and white wooden fishing boats are moored along the pier, with gulls resting on the railings and calm grey water beyond.
Light: Low morning sun comes from the left, catching his face, hands and the yellow jacket, while his right side falls into cool shadow and the light spreads gently across the wet planks.
Palette: Cool harbour blues and greys with warm golden highlights and a gentle filmic grade.
Realism anchor: A real photographic capture rather than a CGI render, true camera detail, fine grain.
```

## The picture I want

(Describe it here.)
