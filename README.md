# Slide Craft

An [ai-space](https://github.com/ericz-lab/ai-space) app that generates polished Gamma-style card presentations from outlines or documents, with live visual editing, full-screen presentation mode, and native `.pptx` / `.html` export.

## Features

- **Outline-to-deck AI workflow**: Generate an editable outline and full slide deck from a brief or pasted/attached notes, plus single-slide AI refinement and optional AI slide visuals.
- **9 structured card layouts**: Hero cover, key bullets, two-column split, KPI stat grid, timeline, before/after comparison, data bar charts, pull quotes, and closing CTA.
- **5 editorial presentation themes**: Editorial Paper, Swiss Bold, Midnight Slate, Botanical Calm, and Warm Studio.
- **Full-screen presenter**: Keyboard navigation (`←` / `→` / `Space` / `Esc`) with slide progress bar and speaker notes drawer.
- **Zero-dependency native exports**: Download real PowerPoint `.pptx` (OOXML) decks or self-contained offline `.html` presentations.

## Install

Install from the ai-space App Store or via CLI:

```sh
space app install slide-craft
```

## Privacy & Online Requirements

Editing decks, presenting full-screen, and exporting `.pptx` / `.html` work completely offline on your machine. AI outline/deck generation, slide refinement, and slide image generation call the text and picture models configured on your Space.

## Development

```sh
bun test
space app build slide-craft
```

## License

MIT
