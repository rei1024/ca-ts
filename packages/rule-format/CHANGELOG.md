## [0.3.1] - 2026-12-23

### Added

- Support `symmetries:permute` in `resolveTable`.

### Fixed

- Validate `n_states` is an integer in `2..=256`.
- Reject unbound output variables and variables declared after transitions in
  `resolveTable`.
- Support tabs and multiple spaces in `@NAMES` and `var` lines.

## [0.3.0] - 2025-10-07

### Changed

- Support for `@NAMES` section

## [0.2.0] - 2025-05-29

### Changed

- `resolveTable` support `symmetries:none`

## [0.1.0] - 2025-04-30

### Changed

- Added `parseRuleFormat`.
