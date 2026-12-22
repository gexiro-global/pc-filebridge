import * as fc from "fast-check";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import { FileBridgePolicy, type FileBridgeConfig, PolicyError } from "../src/filePolicy.js";

const cleanup: string[] = [];

afterEach(async () => {
  await Promise.all(cleanup.splice(0).map((target) => rm(target, { recursive: true, force: true })));
});

async function fixture() {
  const base = await mkdtemp(path.join(process.cwd(), ".pc-filebridge-fuzz-"));
  cleanup.push(base);
  const root = path.join(base, "allowed");
  await mkdir(root);
  const config: FileBridgeConfig = {
    version: 1,
    roots: [{ id: "test", label: "Test root", path: root, read: true, create: true }],
    limits: {
      maxReadBytes: 4096,
      maxWriteBytes: 4096,
      maxDirectoryEntries: 50,
      maxSearchResults: 20,
      maxSearchEntries: 100,
    },
  };
  return FileBridgePolicy.fromConfig(config);
}

const segmentArb = fc
  .stringMatching(/^[A-Za-z0-9_-]{1,12}$/)
  .filter((s) => !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(s));

describe("path containment property fuzzing", () => {
  test("blocks generated traversal, rooted, UNC, ADS, and reserved device paths", async () => {
    const policy = await fixture();
    const deviceBase = fc.constantFrom("CON", "PRN", "AUX", "NUL", "COM1", "COM9", "LPT1", "LPT9");
    const adversarialPath = fc.oneof(
      fc.tuple(segmentArb, segmentArb).map(([a, b]) => `${a}/../../${b}`),
      segmentArb.map((a) => `/${a}/file.txt`),
      segmentArb.map((a) => `\\${a}\\file.txt`),
      fc.tuple(segmentArb, segmentArb).map(([s, f]) => `\\\\${s}\\share\\${f}`),
      segmentArb.map((a) => `\\\\?\\C:\\${a}`),
      segmentArb.map((a) => `C:${a}.txt`),
      fc.tuple(segmentArb, segmentArb).map(([a, stream]) => `${a}.txt:${stream}`),
      fc.tuple(deviceBase, fc.boolean()).map(([dev, withExt]) => (withExt ? `${dev.toLowerCase()}.txt` : dev)),
      fc.tuple(segmentArb, segmentArb).map(([a, b]) => `${a}//${b}`),
      fc.tuple(segmentArb, segmentArb).map(([a, b]) => `${a}/${b}\\mixed.txt`),
    );

    await fc.assert(
      fc.asyncProperty(adversarialPath, async (candidate) => {
        await expect(policy.statPath("test", candidate)).rejects.toBeInstanceOf(PolicyError);
      }),
      { numRuns: 100 },
    );
  });

  test("blocks generated sensitive dotfiles and key material paths", async () => {
    const policy = await fixture();
    const sensitivePath = fc.oneof(
      fc.constantFrom(".env", ".env.local", ".env.production"),
      segmentArb.map((k) => `.ssh/${k}`),
      segmentArb.map((f) => `.git/${f}`),
      segmentArb.map((name) => `nested/${name}.pem`),
      segmentArb.map((name) => `keys/${name}.ppk`),
      segmentArb.map((name) => `backup/id_rsa_${name}`),
    );

    await fc.assert(
      fc.asyncProperty(sensitivePath, async (candidate) => {
        await expect(policy.statPath("test", candidate)).rejects.toMatchObject({
          code: "SENSITIVE_PATH_BLOCKED",
        });
      }),
      { numRuns: 60 },
    );
  });
});
