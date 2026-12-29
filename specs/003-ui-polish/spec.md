# Feature Specification: UI polish (unslop, polish mode)

**Feature Branch**: `arena/f3a47dd3-raaspaisa`
**Created**: 2026-12-29
**Status**: Implemented on this branch
**Input**: Audit of the app's screens with the unslop skill (heydamir/unslop), polish mode, against `references/signs.md`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Calm, neutral chrome (Priority: P1)

Navigation, headings, labels, and buttons should read as quiet and neutral. Uppercase tracked section labels, weight 600 on every heading and figure, and six slightly different text greys make the chrome louder than it should be.

**Independent Test**: Search `src/` for the removed patterns; each returns zero matches, and only three text colours are used.

**Acceptance Scenarios**:

1. Given the sidebar, when a section title is shown, then it is in sentence case with normal tracking.
2. Given a heading or figure, when it is shown, then its weight is 500 or lighter.
3. Given body text, labels, and captions, then only `text-gray-900` (primary), `text-gray-600` (secondary), and `text-gray-500` (muted) are used.

### User Story 2 - Still, calm loading (Priority: P2)

Loading placeholders are static blocks. They do not loop.

**Acceptance Scenarios**:

1. Given a list or total that is still loading, when the placeholder shows, then it is a static grey block with an `sr-only` label.

### User Story 3 - Controls match the component style (Priority: P3)

Chips use the control radius (`rounded-lg`) instead of full pills. Circles stay circles: the avatar, the round add button, and the progress bars.

**Acceptance Scenarios**:

1. Given a chip, when it is shown, then its corners use the control radius.
2. Given the avatar or add button, when shown, then they stay circular.

## Requirements *(mandatory)*

- **FR-001**: Sidebar section titles MUST NOT use `uppercase` or wide tracking.
- **FR-002**: Loading placeholders MUST NOT use `animate-pulse`.
- **FR-003**: `font-semibold` MUST NOT be used in `src/`; `font-medium` replaces it.
- **FR-004**: Text colour classes MUST be limited to `text-gray-900`, `text-gray-600`, and `text-gray-500`.
- **FR-005**: Chips MUST use `rounded-lg`.
- **FR-006**: Layout, palette, and system font MUST NOT change.
- **FR-007**: The CHANGELOG MUST record the change under Unreleased.

## Success Criteria *(mandatory)*

- **SC-001**: The greps in tasks T010 to T012 return zero matches for the removed patterns.
- **SC-002**: `npm run typecheck` and `npm run build` pass.
- **SC-003**: Screens checked at 390px and 1280px width in both themes. **Not yet done**: needs a browser and a signed-in account.

## Assumptions

- Red and green remain semantic colours for negative and positive amounts.
- Round elements (avatar, add button, progress bars) are shapes, not pills.
- The Dashboard chart moment from the audit is out of scope; it was not chosen.
