---
name: cgi-deck
description: Build an animated slide deck in the CGI design (purple, magenta and red gradients, logo, chapter dividers, counting numbers) as one HTML file from a JSON description. Start it yourself for a CGI-style deck.
risk_level: low
writes_files: true
requires_tools: [node]
disable-model-invocation: true
argument-hint: "[topic or audience]"
---

# cgi-deck

Write a deck as `deck.json`. A script puts it in the CGI template and writes one self-contained `.html` file in `{{SLIDES_DIR}}/`.
Use `slide-deck` for a deck in any other style. The template is the CGI brand: change the content, not the styling.
The template comes from the CGI deck template that built the "AI Academy" plaquette.

## Steps

1. Write the story first: hook, problem, idea, numbers, plan, ask. One message per slide. Ask one question at a time, only for what is missing: topic, audience, language.
2. Write `{{SLIDES_DIR}}/<kebab-name>.json`. Take the types from [references/slide-types.md](references/slide-types.md). Copy the structure from [references/example-deck-fr.json](references/example-deck-fr.json).
3. Build: `node .agents/skills/cgi-deck/scripts/build.mjs {{SLIDES_DIR}}/<name>.json {{SLIDES_DIR}}/<name>.html`
4. Check: `node .agents/skills/cgi-deck/scripts/check.mjs {{SLIDES_DIR}}/<name>.json {{SLIDES_DIR}}/<name>.html`. Fix each error. Read each warning.
5. Look at the deck. Open the `.html` file in a browser and go to `#1`, `#2` and so on. Fix overflow, clipped labels and empty slides.
6. Give the path of the `.html` file. Say that the keys are the arrows, a click and `F` for full screen. List each `[À compléter ...]` placeholder.

## Deck rules

- The first slide is a `hero` (cover). A chapter divider is a `hero` with `block: 1`, `2`, `3`. The last slide is a `hero` with `closing: true`.
- Write in the language of the audience. Default: the language of the user.
- Do not invent a fact or a number. Give a source for each figure. Mark an assumption as an assumption on the slide.
- A metric value is short, for example "5,3 k€" or "128". Put the unit in the label. Use four metrics on one slide only when each value is short.
- Mark a missing fact as `[À compléter ...]`. The template shows it in red.
- Keep each slide light. The template shrinks a slide that overflows, but a shrunk slide is hard to read.
- Do not use the em dash character when the user asked for none: run the check with `--no-em-dash`.

## Template

- The template is one file with no network call, no storage and no font URL. It runs in a sandboxed frame with no origin.
- Do not edit `references/template.html` for one deck. The logo is the CSS variable `--cgi-logo`.
- The template renders about 55 slide types. [references/slide-types.md](references/slide-types.md) lists the common ones. For another type, read the function with the same name in the template.
- The template has two fixes over the original: `history.replaceState` is in a try/catch, and `metrics` slides render `callout`.

## Report

Give the path of the deck, the number of slides, the result of the check, and the placeholders to complete.
