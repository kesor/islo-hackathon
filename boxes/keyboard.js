(function (BA) {
/* Keyboard dispatcher. Keybindings live in commands.js; this file only
   handles context: editable fields, panel undo/redo, overlays and preventDefault.
   No graph modes. */
const { findCommandBinding } = BA;

function createKeyboard({ commands, isBlocked, onCloseOverlay, onEscape }) {
  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const editable = isEditable(target);
    const inPanel = !!(target && target.closest && target.closest("#panel"));

    // Panel fields: app-level undo/redo should still work while the cursor is in the field.
    if (editable && inPanel && (event.ctrlKey || event.metaKey)) {
      const match = findCommandBinding(commands, event);
      if (match && (match.command.id === "undo" || match.command.id === "redo")) {
        event.preventDefault();
        match.command.run();
      }
      return;
    }

    if (editable) {
      // Escape from a field leaves the field only; the next Escape acts on
      // the canvas (overlay, isolation, selection).
      if (event.key === "Escape") target.blur();
      return;
    }

    if (isBlocked?.()) {
      if (event.key === "Escape" || event.key === "?" || event.key === "F1") {
        event.preventDefault();
        onCloseOverlay?.();
      }
      return;
    }

    // A focused button or <summary> owns Enter/Space activation (toolbar,
    // view strip, tools, the panel's Actions and section toggles).
    if (target && (target.tagName === "BUTTON" || target.tagName === "SUMMARY") &&
      (event.key === "Enter" || event.key === " ")) return;

    const match = findCommandBinding(commands, event);
    if (!match) return;
    const result = match.command.run(match.binding.arg);
    if (result !== false) event.preventDefault();
  });
}

function isEditable(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}
Object.assign(BA, { createKeyboard });
})(window.BA = window.BA || {});
