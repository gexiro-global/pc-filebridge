# Security and trust signals

Last reviewed: 2026-12-22.

This page is an evidence index, not a certification. Automated checks, attestations, SBOMs, and scores describe observed posture and do not prove that software is vulnerability-free.

## Repository controls

- Canonical source: <https://github.com/gexiro-global/pc-filebridge>
- License: [Apache-2.0](../LICENSE)
- Vulnerability reporting: [SECURITY.md](../SECURITY.md)
- Governance and maintainer scope: [GOVERNANCE.md](../GOVERNANCE.md) and [MAINTAINERS.md](../MAINTAINERS.md)
- Machine-readable project posture: [security-insights.yml](../security-insights.yml)
- Threat model and architecture: [THREAT_MODEL.md](../THREAT_MODEL.md) and [ARCHITECTURE.md](../ARCHITECTURE.md)
- Protected `main`: pull requests required, up-to-date required status checks, resolved conversations, linear history, no administrator bypass, no force pushes, no deletions, and immutable release tag rules.

## Dependencies, container hardening, and static analysis

- The npm lockfile is committed and CI installs dependencies with `npm ci --ignore-scripts`.
- Dependabot, dependency review, and CodeQL are configured in `.github/`.
- GitHub Dependabot alerts, Secret Protection, and Push protection are enabled.
- Container deployments pin Node.js and the tunnel runtime by immutable OCI digest and pass an image vulnerability gate checking unreviewed fixed High/Critical CVEs and reachable Go vulnerabilities (`docs/IMAGE_SECURITY.md`).
- Release archives include CycloneDX SBOMs, `SHA256SUMS`, and GitHub build-provenance attestations (`docs/RELEASE_VERIFICATION.md`).
- Live automated OpenSSF Scorecard results for `main` are published on the [official Scorecard viewer](https://scorecard.dev/viewer/?uri=github.com/gexiro-global/pc-filebridge). OpenSSF Best Practices Passing status is recorded at [project #18528](https://www.bestpractices.dev/projects/18528). No SLSA level claim is made without separate completion and verification.
