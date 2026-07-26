# Compact Notes Design

## Goal

Reduce the Notes page to a quiet course directory while preserving all six destinations and the user's current masthead.

## Approved Design

- Keep only each course's Chinese title and the existing northeast arrow.
- Remove row numbers, English descriptions, and Local/External labels.
- Replace the now-empty two-column layout with one left-aligned column capped at a readable width.
- Reduce row height and spacing while retaining hairline separators, hover background, arrow motion, focus visibility, and mobile responsiveness.
- Do not change the Photo page or any note link destination.

## Verification

- Static contracts confirm six links remain and removed metadata no longer appears in Notes markup.
- The full site test suite passes.
- Browser inspection confirms no horizontal overflow and a compact layout at desktop and mobile widths.
