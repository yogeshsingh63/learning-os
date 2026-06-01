import { useEffect } from "react";

export function useKeyboardShortcut(
  keys: string[],
  callback: (e: KeyboardEvent) => void,
  deps: any[] = []
) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Check input elements to avoid triggering shortcuts while user is typing
      const activeEl = document.activeElement;
      const isTyping =
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.getAttribute("contenteditable") === "true");

      // Exception: Ctrl+Enter is allowed to trigger while typing (e.g. to save notes)
      const isCtrlEnter = keys.includes("Ctrl") && keys.includes("Enter");
      const isEscape = keys.length === 1 && keys[0] === "Escape";

      if (isTyping && !isCtrlEnter && !isEscape) {
        return;
      }

      const match = keys.every((key) => {
        if (key === "Ctrl" || key === "Control") return event.ctrlKey || event.metaKey;
        if (key === "Shift") return event.shiftKey;
        if (key === "Alt") return event.altKey;
        return event.key.toLowerCase() === key.toLowerCase();
      });

      if (match) {
        if (
          (keys.includes("Ctrl") && event.key.toLowerCase() === "k") ||
          (keys.includes("Ctrl") && event.key.toLowerCase() === "enter")
        ) {
          event.preventDefault();
        }
        callback(event);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [keys, callback, ...deps]);
}
