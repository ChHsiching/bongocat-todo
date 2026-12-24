export function runInputShortcut(event: KeyboardEvent, action: () => void) {
  // The IME owns Enter and Escape until the user finishes composing text.
  if (event.isComposing)
    return

  event.preventDefault()
  action()
}
