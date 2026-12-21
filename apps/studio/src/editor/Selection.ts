export function toggleSelection(ids: string[], id: string) {
  return ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id];
}

export function extendSelection(event: MouseEvent) {
  return event.ctrlKey || event.shiftKey || event.metaKey;
}
