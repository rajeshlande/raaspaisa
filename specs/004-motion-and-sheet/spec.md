# Feature Specification: Motion and the More sheet (emil-design-eng, apple-design, pick-ui-library)

**Feature Branch**: `arena/f3a47dd3-raaspaisa`
**Created**: 2026-12-29
**Status**: Implemented on this branch
**Input**: Apply three skills from emilkowalski/skills: `emil-design-eng` (motion and invisible details), `apple-design` (fluid, interruptible motion), and `pick-ui-library` (library choice from a curated list).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The More sheet is a real dialog (Priority: P1)

On a phone, "More" opens a sheet with the screens that don't fit in the bottom bar. It is currently a plain `div` with `role="dialog"`: it does not trap focus, does not return focus to the More button, and does not lock page scroll. The pick-ui-library skill names this as a mismatch and recommends Base UI's Drawer (`@base-ui/react`) for bottom sheets.

**Independent Test**: Open More with the keyboard, Tab through (focus stays inside), press Escape (focus returns to More), and check the page does not scroll behind it.

**Acceptance Scenarios**:

1. Given the More button, when activated, then the sheet opens and focus moves into it.
2. Given the sheet is open, when Tab is pressed repeatedly, then focus stays inside it.
3. Given the sheet is open, when Escape is pressed or the backdrop tapped, then it closes and focus returns to the More button.
4. Given the sheet is open, when the page behind is scrolled, then it does not move.
5. Given a menu link is chosen, when the route changes, then the sheet closes.

### User Story 2 - The sheet moves the way a sheet should (Priority: P1)

The sheet rises from the bottom with a strong ease-out curve over 250ms and falls over 200ms, so it leaves the way it entered (emil-design-eng). The backdrop fades. It can be dragged down to dismiss, and a drag can be grabbed and reversed mid-motion (apple-design). Base UI's Drawer provides both with `swipeDirection="down"`.

**Acceptance Scenarios**:

1. Given the sheet opens, then it translates from `100%` to `0` with `ease-out` over 250ms, and the backdrop fades.
2. Given the sheet closes, then it translates back down over 200ms with the same curve.
3. Given the sheet is open, when dragged down past the threshold and released, then it closes.
4. Given the sheet is closing, when More is tapped again, then it reopens from its current position without a jump.

### User Story 3 - Press feedback on controls (Priority: P2)

Buttons and chips respond when pressed: they scale to 0.97 on `:active` over 160ms with `ease-out`, transitioning only named properties (`transform`, `background-color`, `color`, `border-color`). The bottom Add button already scales to 0.95 and is left alone.

**Acceptance Scenarios**:

1. Given a primary or ghost button, when pressed, then it scales to 0.97 within 160ms.
2. Given a chip, when pressed, then it scales to 0.97 within 160ms.
3. Given these controls, then `transition-all` is not used.

### User Story 4 - Reduced motion is respected (Priority: P2)

Users who set reduced motion get gentler motion, not none. The sheet keeps its fade and drops the slide. Press scale is removed.

**Acceptance Scenarios**:

1. Given reduced motion is on, when More opens, then the sheet fades and does not translate.
2. Given reduced motion is on, when a button is pressed, then it does not scale.

### User Story 5 - Frequent actions stay instant (Priority: P3)

Bottom tabs and sidebar links are used many times a day. Emil's gate says no motion beyond a colour change, so this story adds none to them. Chips are used tens of times a day, which Emil's gate allows as fast and subtle, so they keep the press feedback from US3 and nothing more.

**Acceptance Scenarios**:

1. Given the bottom tab bar and the sidebar, then `BottomTab` and `sideLinkClass` are unchanged.

## Requirements *(mandatory)*

- **FR-001**: The More sheet MUST use Base UI's Drawer (`@base-ui/react`), not a hand-built dialog.
- **FR-002**: The More sheet MUST trap focus, return focus to the More trigger on close, lock background scroll, and close on Escape and backdrop click.
- **FR-003**: The sheet MUST enter with `ease-out` over 250ms and exit over 200ms, animating `transform` and `opacity` only.
- **FR-004**: The sheet MUST be dismissible by a downward swipe.
- **FR-005**: A strong ease-out curve MUST be defined once as a theme token.
- **FR-006**: Buttons and chips MUST scale to 0.97 on `:active` over 160ms, naming their transitioned properties.
- **FR-007**: Under `prefers-reduced-motion: reduce`, the sheet MUST NOT translate and press scale MUST be off. Opacity changes stay.
- **FR-008**: Bottom tabs and sidebar links, used many times a day, MUST NOT gain transform or animation classes. Chips get only the subtle press feedback from US3, which emil-design-eng allows at tens-per-day frequency.
- **FR-009**: No new toast, command menu, chart, state, or motion library is added. Each is not needed by current screens (see the plan).

## Success Criteria *(mandatory)*

- **SC-001**: `npm run typecheck` and `npm run build` pass.
- **SC-002**: `npm audit` reports 0 vulnerabilities after adding `@base-ui/react`.
- **SC-003**: Focus trap, Escape focus return, swipe dismiss, and reduced motion checked in a browser. **Not yet done**: needs a browser.
- **SC-004**: The sidebar's width and padding transitions are kept and listed as a documented exception.

## Assumptions

- The More sheet only exists below the `md` breakpoint.
- Base UI is the library the curated list picks for drawers.
