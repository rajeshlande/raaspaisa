/** Link styles shared by the sidebar and the More sheet. */
export function sideLinkClass(isActive: boolean, collapsed: boolean) {
  const base = 'relative isolate flex min-h-11 items-center gap-3 rounded-lg text-sm transition-colors';
  const layout = collapsed ? 'justify-center' : 'px-3';
  const state = isActive
    ? 'font-medium text-gray-900'
    : 'text-gray-900 hover:bg-gray-50 hover:text-gray-900';
  return `${base} ${layout} ${state}`;
}
