## [0.4.1] - 2026-12-23

### Changed

- Add examples
- Encode empty patterns as `"0"` in `stringifyExtendedWechslerFormat` (`xs0_0`
  roundtrip) and use sparse strip encoding to avoid excessive memory allocation.

### Fixed

- Fix `parseApgcode` multi-digit population/period parsing (`xs12_...`,
  `xp15_...`) and `xp` oscillator type detection.
- Validate `xs` population match, positive `xp`/`xq` period, non-empty Wechsler
  body, and exact unsupported prefix boundaries in `parseApgcode`.

## [0.4.0] - 2025-10-28

### Changed

- Export `stringifyApgcode`
- Export `ApgcodeParseError`

## [0.3.1] - 2025-04-11

### Changed

- Improve performance of `parseApgcode`

## [0.3.0] - 2025-04-05

### Changed

- Improve documentation
