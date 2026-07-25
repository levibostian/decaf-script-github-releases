import type {
  GetLatestReleaseStepInput,
  GetLatestReleaseStepOutput,
  DeployStepInput,
  GitCommit,
} from "@levibostian/decaf-sdk";
import { runDeployScript, runGetLatestReleaseScript } from "@levibostian/decaf-sdk/testing";
import { assertEquals, assertStringIncludes } from "@std/assert"

Deno.test("given no tags on the current branch, expect null for latest release", async () => {
  const input: GetLatestReleaseStepInput = {
    testMode: true,
    gitCurrentBranch: "main",
    gitRepoOwner: "levibostian",
    gitRepoName: "decaf-script-github-releases",
    gitCommitsCurrentBranch: [
      {
        sha: "abc1",
        title: "Initial commit",
        tags: [],
        message: "Initial commit",
      },
      {
        sha: "abc2",
        title: "Add feature",
        tags: [],
        message: "Add feature",
      }
    ] as unknown as GitCommit[],
    gitCommitsAllLocalBranches: {}
  } as unknown as GetLatestReleaseStepInput;

  const { code, output } = await runGetLatestReleaseScript(
    "deno run --allow-all script.ts get",
    input,
    { extraEnvVariables: { MOCK_GITHUB_RELEASES: JSON.stringify([]) } },
  )

  assertEquals(code, 0)
  assertEquals(output, null)
})

Deno.test("given git tags exist and matching GitHub release exists, expect release info", async () => {
  const input: GetLatestReleaseStepInput = {
    testMode: true,
    gitCurrentBranch: "main",
    gitRepoOwner: "levibostian",
    gitRepoName: "decaf-script-github-releases",
    gitCommitsCurrentBranch: [
      {
        sha: "abc1",
        title: "Initial commit",
        tags: [],
        message: "Initial commit",
      },
      {
        sha: "abc2",
        title: "Release v1.0.0",
        tags: ["v1.0.0"],
        message: "Release v1.0.0",
      }
    ] as unknown as GitCommit[],
    gitCommitsAllLocalBranches: {}
  } as unknown as GetLatestReleaseStepInput;

  const mockReleases = [
    { name: "Release v1.0.0", tagName: "v1.0.0" },
    { name: "Release v0.9.0", tagName: "v0.9.0" }
  ];

  const { code, output } = await runGetLatestReleaseScript(
    "deno run --allow-all script.ts get",
    input,
    { extraEnvVariables: { MOCK_GITHUB_RELEASES: JSON.stringify(mockReleases) } },
  )

  assertEquals(code, 0)
  assertEquals(output, {
    versionName: "Release v1.0.0",
    commitSha: "abc2"
  })
})

Deno.test("given multiple commits with tags, should use the first (latest) commit with tags", async () => {
  const input: GetLatestReleaseStepInput = {
    testMode: true,
    gitCurrentBranch: "main",
    gitRepoOwner: "levibostian",
    gitRepoName: "decaf-script-github-releases",
    gitCommitsCurrentBranch: [
      {
        sha: "abc2",
        title: "Release v2.0.0",
        tags: ["v2.0.0"],
        message: "Release v2.0.0",
      },
      {
        sha: "abc3",
        title: "Release v1.0.0",
        tags: ["v1.0.0"],
        message: "Release v1.0.0",
      },
      {
        sha: "abc1",
        title: "Initial commit",
        tags: [],
        message: "Initial commit",
      },
    ] as unknown as GitCommit[],
    gitCommitsAllLocalBranches: {}
  } as unknown as GetLatestReleaseStepInput;

  const mockReleases = [
    { name: "Release v2.0.0", tagName: "v2.0.0" },
    { name: "Release v1.0.0", tagName: "v1.0.0" }
  ];

  const { code, output } = await runGetLatestReleaseScript(
    "deno run --allow-all script.ts get",
    input,
    { extraEnvVariables: { MOCK_GITHUB_RELEASES: JSON.stringify(mockReleases) } },
  )

  assertEquals(code, 0)
  assertEquals(output, {
    versionName: "Release v2.0.0",
    commitSha: "abc2"
  })
})

Deno.test("given git tags exist but no GitHub releases, expect null", async () => {
  const input: GetLatestReleaseStepInput = {
    testMode: true,
    gitCurrentBranch: "main",
    gitRepoOwner: "levibostian",
    gitRepoName: "decaf-script-github-releases",
    gitCommitsCurrentBranch: [
      {
        sha: "abc1",
        title: "Initial commit",
        tags: [],
        message: "Initial commit",
      },
      {
        sha: "abc2",
        title: "Release v1.0.0",
        tags: ["v1.0.0"],
        message: "Release v1.0.0",
      }
    ] as unknown as GitCommit[],
    gitCommitsAllLocalBranches: {}
  } as unknown as GetLatestReleaseStepInput;

  const { code, output } = await runGetLatestReleaseScript(
    "deno run --allow-all script.ts get",
    input,
    { extraEnvVariables: { MOCK_GITHUB_RELEASES: JSON.stringify([]) } },
  )

  assertEquals(code, 0)
  assertEquals(output, null)
})

Deno.test("given git tags exist and GitHub releases exist but no matching release for latest tag, expect null", async () => {
  const input: GetLatestReleaseStepInput = {
    testMode: true,
    gitCurrentBranch: "main",
    gitRepoOwner: "levibostian",
    gitRepoName: "decaf-script-github-releases",
    gitCommitsCurrentBranch: [
      {
        sha: "abc1",
        title: "Initial commit",
        tags: [],
        message: "Initial commit",
      },
      {
        sha: "abc2",
        title: "Release v2.0.0",
        tags: ["v2.0.0"],
        message: "Release v2.0.0",
      }
    ] as unknown as GitCommit[],
    gitCommitsAllLocalBranches: {}
  } as unknown as GetLatestReleaseStepInput;

  const mockReleases = [
    { name: "Release v1.0.0", tagName: "v1.0.0" },
    { name: "Release v1.1.0", tagName: "v1.1.0" }
  ];

  const { code, output } = await runGetLatestReleaseScript(
    "deno run --allow-all script.ts get",
    input,
    { extraEnvVariables: { MOCK_GITHUB_RELEASES: JSON.stringify(mockReleases) } },
  )

  assertEquals(code, 0)
  assertEquals(output, null)
})

Deno.test("given on a maintenance branch with newer releases available on main branch, expect release matching latest tag on maintenance branch", async () => {
  const input: GetLatestReleaseStepInput = {
    testMode: true,
    gitCurrentBranch: "v1",
    gitRepoOwner: "levibostian",
    gitRepoName: "decaf-script-github-releases",
    gitCommitsCurrentBranch: [
      {
        sha: "abc2",
        title: "Patch release v1.5.1",
        tags: ["v1.5.1"],
        message: "Patch release v1.5.1",
      },
      {
        sha: "abc1",
        title: "Initial v1 branch commit",
        tags: [],
        message: "Initial v1 branch commit",
      },
    ] as unknown as GitCommit[],
    gitCommitsAllLocalBranches: {}
  } as unknown as GetLatestReleaseStepInput;

  // Mock GitHub releases including newer releases (v3.0.0, v2.0.0) but also the one matching our branch (v1.5.1)
  const mockReleases = [
    { name: "Release v3.0.0", tagName: "v3.0.0" }, // Newer release from main branch
    { name: "Release v2.5.0", tagName: "v2.5.0" }, // Another newer release
    { name: "Release v2.0.0", tagName: "v2.0.0" }, // Another newer release
    { name: "Release v1.5.1", tagName: "v1.5.1" }, // The one we want - matches our maintenance branch
    { name: "Release v1.5.0", tagName: "v1.5.0" }, // Older release on v1 branch
    { name: "Release v1.0.0", tagName: "v1.0.0" }  // Even older release
  ];

  const { code, output } = await runGetLatestReleaseScript(
    "deno run --allow-all script.ts get",
    input,
    { extraEnvVariables: { MOCK_GITHUB_RELEASES: JSON.stringify(mockReleases) } },
  )

  assertEquals(code, 0)
  assertEquals(output, {
    versionName: "Release v1.5.1",
    commitSha: "abc2"
  });
});

Deno.test("set command with default arguments should generate correct gh command", async () => {
  const input = {
    testMode: true,
    nextVersionName: "v1.0.0",
    gitCurrentBranch: "foo"
  } as unknown as DeployStepInput;

  const { code, stdout } = await runDeployScript(
    "deno run --allow-all script.ts set",
    input,
  );

  assertEquals(code, 0);
  assertStringIncludes(stdout.join("\n"), "Running in test mode, skipping creating GitHub release.");
  assertStringIncludes(stdout.join("\n"), "gh release create v1.0.0 --generate-notes --latest --target foo");
});

Deno.test("set command with custom arguments should override defaults", async () => {
  const input = {
    testMode: true,
    nextVersionName: "v2.0.0"
  } as unknown as DeployStepInput;

  const { code, stdout } = await runDeployScript(
    'deno run --allow-all script.ts set --draft --notes Custom release notes',
    input,
  );

  assertEquals(code, 0);
  assertStringIncludes(stdout.join("\n"), "Running in test mode, skipping creating GitHub release.");
  assertStringIncludes(stdout.join("\n"), "gh release create v2.0.0 --draft --notes Custom release notes");
});

Deno.test("set command with GitHub release assets should include them in command", async () => {
  const tempDir = await Deno.makeTempDir();
  const linuxBinary = `${tempDir}/binary-linux`;
  const macBinary = `${tempDir}/binary-mac`;

  await Deno.writeTextFile(linuxBinary, "linux binary content");
  await Deno.writeTextFile(macBinary, "mac binary content");

  await runDeployScript(
    `deno run --allow-all script.ts set-assets '${linuxBinary}#Linux Binary' '${macBinary}#Mac Binary'`,
    { testMode: true } as unknown as DeployStepInput,
  );

  const input = {
    testMode: true,
    nextVersionName: "v1.2.0",
    gitCurrentBranch: "develop"
  } as unknown as DeployStepInput;

  const { code, stdout } = await runDeployScript(
    "deno run --allow-all script.ts set",
    input,
  );

  assertEquals(code, 0);
  assertStringIncludes(stdout.join("\n"), "Running in test mode, skipping creating GitHub release.");
  assertStringIncludes(stdout.join("\n"), `gh release create v1.2.0 --generate-notes --latest --target develop ${linuxBinary}#Linux Binary ${macBinary}#Mac Binary`);
});

Deno.test("set-latest-release alias should work the same as set", async () => {
  const input = {
    testMode: true,
    nextVersionName: "v1.0.0",
    gitCurrentBranch: "main"
  } as unknown as DeployStepInput;

  const { stdout: setOutput } = await runDeployScript(
    "deno run --allow-all script.ts set",
    input,
  );

  const { stdout: aliasOutput } = await runDeployScript(
    "deno run --allow-all script.ts set-latest-release",
    input,
  );

  assertEquals(setOutput, aliasOutput);
});

Deno.test("no command specified should default to get behavior", async () => {
  const input: GetLatestReleaseStepInput = {
    testMode: true,
    gitCurrentBranch: "main",
    gitRepoOwner: "levibostian",
    gitRepoName: "decaf-script-github-releases",
    gitCommitsCurrentBranch: [
      {
        sha: "abc2",
        title: "Release v1.0.0",
        tags: ["v1.0.0"],
        message: "Release v1.0.0",
      }
    ] as unknown as GitCommit[],
    gitCommitsAllLocalBranches: {}
  } as unknown as GetLatestReleaseStepInput;

  const mockReleases = [
    { name: "Release v1.0.0", tagName: "v1.0.0" }
  ];

  const { code, stdout } = await runGetLatestReleaseScript(
    "deno run --allow-all script.ts",
    input,
    { extraEnvVariables: { MOCK_GITHUB_RELEASES: JSON.stringify(mockReleases) } },
  );

  assertEquals(code, 0);
  assertStringIncludes(stdout.join("\n"), "Latest git tag on the current branch is: v1.0.0");
  assertStringIncludes(stdout.join("\n"), "latest release found: Release v1.0.0 (v1.0.0)");
});

Deno.test("set-assets command should save assets to temp file", async () => {
  const tempDir = await Deno.makeTempDir();
  const linuxBinary = `${tempDir}/binary-linux`;
  const macBinary = `${tempDir}/binary-mac`;

  await Deno.writeTextFile(linuxBinary, "linux binary content");
  await Deno.writeTextFile(macBinary, "mac binary content");

  const { code, stdout } = await runDeployScript(
    `deno run --allow-all script.ts set-assets '${linuxBinary}#Linux Binary' '${macBinary}#Mac Binary'`,
    { testMode: true } as unknown as DeployStepInput,
  );

  assertEquals(code, 0);
  assertStringIncludes(stdout.join("\n"), "GitHub Release assets:");
  assertStringIncludes(stdout.join("\n"), `${linuxBinary}#Linux Binary`);
  assertStringIncludes(stdout.join("\n"), `${macBinary}#Mac Binary`);
});

Deno.test("set-github-release-assets alias should work the same as set-assets", async () => {
  const tempDir = await Deno.makeTempDir();
  const testFile = `${tempDir}/test`;

  await Deno.writeTextFile(testFile, "test content");

  const { code: code1, stdout: stdout1 } = await runDeployScript(
    `deno run --allow-all script.ts set-assets '${testFile}#Test File'`,
    { testMode: true } as unknown as DeployStepInput,
  );
  const { code: code2, stdout: stdout2 } = await runDeployScript(
    `deno run --allow-all script.ts set-github-release-assets '${testFile}#Test File'`,
    { testMode: true } as unknown as DeployStepInput,
  );

  assertEquals(code1, 0);
  assertEquals(code2, 0);
  assertStringIncludes(stdout1.join("\n"), "GitHub Release assets:");
  assertStringIncludes(stdout2.join("\n"), "GitHub Release assets:");
});

Deno.test("set-assets command should require at least one asset", async () => {
  const { code, stdout } = await runDeployScript(
    "deno run --allow-all script.ts set-assets",
    { testMode: true } as unknown as DeployStepInput,
  );

  assertEquals(code, 1);
  assertStringIncludes(stdout.join("\n"), "Error: set-assets command requires at least one asset argument");
});

Deno.test("set-assets should verify asset files exist before saving", async () => {
  const tempDir = await Deno.makeTempDir();
  const validFile1 = `${tempDir}/valid-file-1.txt`;
  const validFile2 = `${tempDir}/valid-file-2.bin`;
  const nonExistentFile = `${tempDir}/non-existent.txt`;

  await Deno.writeTextFile(validFile1, "test content 1");
  await Deno.writeTextFile(validFile2, "test content 2");

  const { code: validCode, stdout: validStdout } = await runDeployScript(
    `deno run --allow-all script.ts set-assets '${validFile1}' '${validFile2}#Binary File'`,
    { testMode: true } as unknown as DeployStepInput,
  );

  assertEquals(validCode, 0);
  assertStringIncludes(validStdout.join("\n"), "GitHub Release assets:");
  assertStringIncludes(validStdout.join("\n"), validFile1);
  assertStringIncludes(validStdout.join("\n"), `${validFile2}#Binary File`);

  const { code: invalidCode, stdout: invalidStdout } = await runDeployScript(
    `deno run --allow-all script.ts set-assets ${nonExistentFile}`,
    { testMode: true } as unknown as DeployStepInput,
  );

  assertEquals(invalidCode, 1);
  assertStringIncludes(invalidStdout.join("\n"), `Given asset, ${nonExistentFile}, file does not exist. Cannot proceed.`);

  const { code: dirCode, stdout: dirStdout } = await runDeployScript(
    `deno run --allow-all script.ts set-assets ${tempDir}`,
    { testMode: true } as unknown as DeployStepInput,
  );

  assertEquals(dirCode, 1);
  assertStringIncludes(dirStdout.join("\n"), `Given asset, ${tempDir}, is not a file. Cannot proceed.`);
});

Deno.test("set-assets should handle mixed asset formats (with and without hash)", async () => {
  const tempDir = await Deno.makeTempDir();
  const binaryFile = `${tempDir}/app.exe`;
  const docFile = `${tempDir}/readme.txt`;
  const configFile = `${tempDir}/config.json`;

  await Deno.writeTextFile(binaryFile, "binary content");
  await Deno.writeTextFile(docFile, "documentation");
  await Deno.writeTextFile(configFile, '{"version": "1.0"}');

  const { code, stdout } = await runDeployScript(
    `deno run --allow-all script.ts set-assets '${binaryFile}' '${docFile}#Documentation' '${configFile}' '${configFile}#Configuration File'`,
    { testMode: true } as unknown as DeployStepInput,
  );

  assertEquals(code, 0);
  assertStringIncludes(stdout.join("\n"), "GitHub Release assets:");
  assertStringIncludes(stdout.join("\n"), binaryFile);
  assertStringIncludes(stdout.join("\n"), `${docFile}#Documentation`);
  assertStringIncludes(stdout.join("\n"), configFile);
  assertStringIncludes(stdout.join("\n"), `${configFile}#Configuration File`);
});
