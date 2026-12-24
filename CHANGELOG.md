# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An error of Gladys right after the connection (restart, too many requests) no longer stops the integration.

## [1.1.0] - 2026-12-05

### Added

- Owlet Smart Sock devices read from the Owlet cloud: heart rate, oxygen, movement, battery, charging, sock connected, and a base station switch.
- Scene triggers `alert_raised` and `sock_connection_changed`, scene actions `refresh_sock` and `set_base_station`, and the `sock_status` dashboard widget.
- Configuration with region, email, password and refresh interval, and a "Test the Owlet account" button.
- Manifest texts and documentation in English, French, German and Spanish.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The demo devices, the weather example and their manifest entries, tests and documentation from the template.

[Unreleased]: https://github.com/gboulvin/gladys-owlet/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-owlet/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-owlet/releases/tag/v1.1.0
