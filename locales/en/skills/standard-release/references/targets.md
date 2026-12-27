# Delivery targets

Use only relevant sections. For shared services, check client release order and interface compatibility while versions coexist.

## Sites and services

- Confirm the domain, environment, base path, build variables, and runtime configuration. Exercise deep links, refresh, static assets, and content types on the production build. Verify that open pages can load assets across a deployment or refresh safely.
- Verify which instance and version serve requests, including dependency health. Confirm representative business reads and writes, using authorized isolated data for writes. Check that caches, background tasks, and message consumers agree on data versions.
- For data changes, confirm recoverable copies and results of a restore rehearsal. Assess duration, locking, mixed-version reads and writes, and resumability. Keep fields and data needed during the rollback window and defer destructive cleanup. Evaluate code rollback and data restoration separately.

## Desktop applications and installers

- Check platform, architecture, runtimes, version, signing, application identity, and install scope against the final payload. Cold-start through the distributed entry point outside the source tree. Check workers, resources, shortcuts, and actual data paths.
- Isolate directories, registration, and profiles for applicable clean install, upgrade, permission denial, cancellation, and uninstall checks. Wait for graceful exit and necessary tasks. If the application cannot exit, restoration fails, or path ownership is uncertain, stop replacement and preserve drafts and recovery files.
- Preserve installation scope, user choices, and data during upgrades. Uninstall only manifest-owned application content. Before replacing a daily installation, verify that the recovery payload matches it. Check data compatibility separately for installer rollback and post-install downgrade.

## Mobile

- Verify channel, package identity, build number, signing identity, and declared permissions. Use a channel-eligible build for installation and upgrade tests. Report emulator, physical-device, and channel review results separately.
- Verify sign-in, persisted data, and affected system entry points after upgrading. If downgrades are restricted, identify a viable fallback such as pausing rollout, disabling the affected feature, or issuing a corrective release.

## Libraries, command-line tools, and skills

- Inspect the final archive's contents, entry points, dependencies, compatibility range, license, and required resources. Exercise public interfaces from a separate temporary consumer project or installation. Verify commands launch from a different working directory and referenced files ship with the package.
- Confirm the registry, namespace, version, and channel tags. After publication verify the version and contents users obtain through the intended channel. For immutable versions, use supported tag changes or a corrective release. Preserve versions still in use.
