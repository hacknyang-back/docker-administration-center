import { EditorView } from '@codemirror/view';
// Follows the app tokens so the editor matches light/dark themes.
export const oneDarkish = EditorView.theme({
  '&': { height: '100%', backgroundColor: 'var(--surface)', color: 'var(--text)' },
  '.cm-scroller': { overflow: 'auto' },
  '.cm-gutters': { backgroundColor: 'var(--surface-2)', color: 'var(--muted)', borderRight: '1px solid var(--border)' },
  '.cm-activeLine': { backgroundColor: 'color-mix(in srgb, var(--dac-primary) 7%, transparent)' },
  '.cm-activeLineGutter': { backgroundColor: 'color-mix(in srgb, var(--dac-primary) 14%, transparent)' },
  '.cm-cursor': { borderLeftColor: 'var(--text)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'color-mix(in srgb, var(--dac-primary) 25%, transparent) !important' },
});

import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';
// colors come from CSS vars so both themes keep readable contrast
export const dacHighlight = syntaxHighlighting(HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword], color: 'var(--hl-kw)', fontWeight: '650' },
  { tag: [t.string, t.special(t.string)], color: 'var(--hl-str)' },
  { tag: [t.comment], color: 'var(--hl-cm)', fontStyle: 'italic' },
  { tag: [t.number, t.bool, t.null, t.atom], color: 'var(--hl-num)' },
  { tag: [t.propertyName, t.definition(t.propertyName), t.variableName], color: 'var(--hl-prop)' },
]));
