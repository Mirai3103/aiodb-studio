# aiodb-studio - Deployment Guide

**Date:** 2026-03-21
**Status:** packaging scaffolding exists, product release setup is not complete

## Overview

The repository already includes substantial cross-platform packaging scaffolding because it was created from a Wails starter. That scaffolding is useful, but it is not yet productized. Release metadata, company information, identifiers, and descriptions still contain starter values.

## Current Packaging Surface

### Shared packaging configuration

- [build/config.yml](/home/laffy/Desktop/aiodb-studio/build/config.yml)
- [build/Taskfile.yml](/home/laffy/Desktop/aiodb-studio/build/Taskfile.yml)

### Platform-specific directories

- `build/darwin/`
- `build/windows/`
- `build/linux/`
- `build/android/`
- `build/ios/`

### Linux packaging files

- [build/linux/nfpm/nfpm.yaml](/home/laffy/Desktop/aiodb-studio/build/linux/nfpm/nfpm.yaml)
- [build/linux/aiodb-studio.desktop](/home/laffy/Desktop/aiodb-studio/build/linux/aiodb-studio.desktop)

### Windows metadata

- [build/windows/info.json](/home/laffy/Desktop/aiodb-studio/build/windows/info.json)
- `build/windows/nsis/`

## Current Build / Package Commands

- `task build`
- `task package`
- `task build:server`
- `task build:docker`
- `task run:docker`

Platform-specific task files provide more detailed packaging behavior for signing, installers, app bundles, and package formats.

## Current Gaps Before Real Releases

- product name and company metadata are placeholders
- bundle IDs / package identifiers are placeholders
- app descriptions and comments are placeholders
- homepage and vendor fields are starter values
- Linux package description is generic
- Windows version metadata still references `My Company` and `My Product`

## What Must Change Before Shipping a Desktop DB Client

### Product identity

- replace placeholder metadata in `build/config.yml`
- align Windows, Linux, and macOS product names and versions
- normalize company/vendor/homepage/license values

### Security and trust

- define actual signing strategy per platform
- decide on update/distribution channels
- ensure any stored credentials rely on OS-backed secure storage

### Runtime dependencies

- confirm supported OS matrix for MVP
- validate platform-specific WebView/WebKit prerequisites
- test packaging after real DB drivers are added

### Data and upgrade behavior

- define local app data directory strategy
- define settings migration strategy
- define what happens to stored connections and secrets across upgrades

## MVP Recommendation

For the MVP, treat deployment as a packaging readiness concern rather than a full release engineering problem:

- focus on one or two desktop targets first
- keep packaging local/manual until the core app exists
- delay advanced signing/notarization polish until connection/query flows are stable

## Notes for Future Roadmap Features

Features like connection sync, AI assistance, and NoSQL support will affect deployment and packaging:

- sync may introduce cloud configuration and auth flows
- AI features may introduce model/runtime/service dependencies
- additional drivers may change binary size and platform support

Those should remain out of the MVP release shape unless explicitly prioritized.

---

_Generated using BMAD Method `document-project` workflow_
