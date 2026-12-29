# Motion and gestures (Raas Paisa)

Adapted from the Apple Design skill (`apple-design`, by Emil Kowalski) for this web app.
DESIGN.md (Calm Default) stays normative. Where this guide and DESIGN.md disagree,
DESIGN.md wins and the conflict is listed under "Conflicts" below.

## Principles, applied

| Skill rule | How this app applies it | Status |
| --- | --- | --- |
| Respond on pointer-down | Buttons use `active:scale-[0.98]` (no delay, no tap-delay). | In place (`ui/index.tsx`). |
| Track the pointer 1:1 | The phone sheet follows the finger from the grab handle using pointer capture. | In place (`useSheetGesture`). |
| Interruptible motion | A new grab reads the live transform (`getComputedStyle`), so a settle in progress is caught without a jump. | In place. |
| Velocity handoff | Release velocity is measured over the last 100 ms and projected with the 0.998 decay before the dismiss decision. | In place. |
| Project momentum, then snap | Dismiss is decided on the projected position (past 40% of sheet height), not the release point. | In place. |
| Behaviour over animation (springs) | Not used. CSS transitions cannot be re-targeted with velocity. | Gap, see Conflicts. |
| Reduced motion | `prefers-reduced-motion` shortens animations and transitions to 0.01 ms (`index.css`). | In place. |
| Restraint | No gradients, no coloured shadows, one accent (tertiary) for interaction. | In place (DESIGN.md). |

## Motion tokens (from DESIGN.md, use these)

- Enter: `220ms`, `cubic-bezier(0.2, 0.8, 0.2, 1)` (`--duration-enter`, `--ease-calm`).
- Exit: `140ms` (`--duration-exit`).
- Use the `motion-enter` class for entrances. Do not put it on an element that is
  also dragged, because its fill mode would override inline transforms.

## Rules for new gesture UI

1. Start from the live transform when a new gesture begins. Never start from the logical value.
2. Track with Pointer Events and `setPointerCapture`. Put `touch-none` on the grab area only, so content still scrolls.
3. Dismiss or commit on the projected position, not the raw release point.
4. Keep gestures to the handle or a clearly marked area. Do not hijack page scroll.
5. Only confirm destructive, irreversible actions. Everything else is undoable or instant.
6. Desktop: no drag. Phone-only affordances are hidden at `sm:` and up.
7. Every gesture needs a button or keyboard path with the same result.

## Conflicts with DESIGN.md (flagged, not applied)

- **Springs.** The skill prefers spring physics for re-targetable motion. CSS can only
  ease between fixed values. A spring library (e.g. `motion`) would add a dependency and
  needs approval. Until then the sheet settles with the Calm ease in 220 ms.
- **Typography.** The skill asks for optical sizing and size-specific tracking. DESIGN.md
  defines only `label-caps` tracking (0.04em). New tracking values are new tokens and need
  a DESIGN.md change first.
- **Translucent materials.** The skill suggests frosted floating bars. DESIGN.md defines no
  translucent surface token, and the rule "never stack light translucent surfaces" needs a
  design decision first.

## Review checklist

- Does the control respond on pointer-down (no waiting for release)?
- Can a moving element be grabbed and reversed mid-flight?
- Does a settle start from where the element is, not where it is going?
- Is `prefers-reduced-motion` honoured for every new transition?
- Is every gesture also reachable by button or keyboard?
