# Dark palette proposal (for review, not applied)

DESIGN.md (Calm Default) defines light values only. These dark values are derived from the light token roles. They are a proposal. They are not part of DESIGN.md and are not applied to the app until you approve them. If approved, DESIGN.md should gain a dark section so the values are documented in the source of truth.

| Token | Light (DESIGN.md) | Dark (proposed) |
| --- | --- | --- |
| background | #f7f7f5 | #0f141c |
| surface | #ffffff | #171d27 |
| surface-muted | #f2f4f6 | #1f2734 |
| on-surface | #111827 | #f3f4f6 |
| primary | #111827 | #f3f4f6 |
| on-primary | #ffffff | #111827 |
| secondary | #475569 | #a3aebd |
| muted | #737373 | #9ca3af |
| tertiary | #2563eb | #60a5fa |
| on-tertiary | #ffffff | #0f141c |
| field-border | #6b7280 | #6b7280 |
| border-subtle | rgba(17,24,39,0.08) | rgba(243,244,246,0.08) |

## Contrast (WCAG AA, computed from the hex values)

| Pair | Ratio | Needed | Result |
| --- | --- | --- | --- |
| on-surface on surface | 15.37 | 4.5 | pass |
| on-surface on background | 16.78 | 4.5 | pass |
| on-surface on surface-muted | 13.65 | 4.5 | pass |
| on-primary on primary (button) | 16.12 | 4.5 | pass |
| on-tertiary on tertiary (hover button) | 7.26 | 4.5 | pass |
| secondary on surface | 7.53 | 4.5 | pass |
| muted on surface | 6.66 | 4.5 | pass |
| muted on surface-muted | 5.92 | 4.5 | pass |
| tertiary on surface (focus ring, links) | 6.65 | 3.0 | pass |
| field-border on surface (non-text) | 3.50 | 3.0 | pass |

Note: the light `muted` gap (4.3 to 4.4:1 on light grey surfaces) does not occur in this proposal. On dark surfaces the proposed `muted` passes.

## Decision needed

Approve these values, change them, or keep the dark toggle light-only. Until then the app remains light only, as you chose. The Settings toggle still offers "Dark", which uses the provisional values in `src/index.css`.
