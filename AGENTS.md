# Repository guide

- `index.html` is the current reality tree; `GUIDE.html` presents the related guide.
- `boxes-and-arrows.html` and `boxes/` are the standalone diagram editor. Read
  `boxes/AGENTS.md` before working there; its behaviour, design, module and testing
  rules apply to editor changes.
- `research/` holds source extracts, transcripts, notes and checking tools. Use
  `research/README.md` to locate material. Check quotations and figures against the
  saved primary source or transcript before carrying them into the tree or guide;
  `research/talks/README.md` records limits of the talk notes.

## Working conventions

- The editor is plain browser JavaScript: classic scripts load in the order listed
  in `boxes-and-arrows.html`, and modules add their API to `window.BA`. There is no
  package manifest, bundler or dependency installation step.
- Keep changes to the tree, guide, editor and research in their respective areas.
  The editor imports and exports diagram JSON; it does not edit `index.html`.
- The documented editor checks, for CI or a development machine, are:

  ```sh
  for f in boxes/*.js; do node --check "$f"; done
  node --test boxes/tests/*.test.mjs
  ```

  Browser flow checks need a disposable Chrome profile and the local server. Follow
  `boxes/AGENTS.md` for those commands and the localStorage precaution. Research
  checking tools have source-specific inputs; see `research/README.md`.
