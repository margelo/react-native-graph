import {
  compareVersions,
  parseVersion,
  prereleaseChannel,
  prereleaseIdentifiers,
} from './release-plan.ts';

/** Packages published together, in dependency order. Each package lives in packages/<name>. */
export const releasePackages = [
  'react-native-graph-skia',
  'react-native-graph-tgfx',
  'react-native-graph',
  'nitro-ui-graph-tgfx',
  'nitro-ui-graph',
];

/** Select the channel without moving latest backwards on maintenance releases.
 * Prereleases use their named identifiers without the trailing number, so 2.0.0-beta.2 uses beta.
 * Versions older than any package's latest use maintenance-MAJOR.MINOR.
 * @param version Exact version to publish.
 * @returns The distribution tag shared by all packages.
 * @throws If a prerelease has no channel name, or on unavailable or malformed npm registry metadata.
 */
export async function distributionTag(version: string): Promise<string> {
  const [major, minor] = parseVersion(version);
  if (prereleaseIdentifiers(version).length) {
    const name = prereleaseChannel(version);
    if (!name || name === 'latest')
      throw new Error(
        'A prerelease needs a channel name, such as 2.0.0-beta.0.'
      );
    return name;
  }
  for (const name of releasePackages) {
    const latest = await channelVersion(name, 'latest');
    if (latest && compareVersions(latest, version) > 0)
      return `maintenance-${major}.${minor}`;
  }
  return 'latest';
}

/** Read the version an npm channel serves.
 * @returns Undefined when the package has no such channel.
 * @throws On unavailable or malformed npm registry metadata.
 */
export async function channelVersion(
  name: string,
  tag: string
): Promise<string | undefined> {
  const metadata = await registry(`${name}/${tag}`, true);
  return typeof metadata?.version === 'string' ? metadata.version : undefined;
}

/** Check whether a package's latest npm tag points to a stable version.
 * @param name Package name.
 * @returns False when the package has no latest tag, or it points to a prerelease or to 0.0.0, the placeholder that reserved the name.
 * @throws On unavailable or malformed npm registry metadata.
 */
export async function hasStableRelease(name: string): Promise<boolean> {
  const latest = await channelVersion(name, 'latest');
  return (
    !!latest && latest !== '0.0.0' && !prereleaseIdentifiers(latest).length
  );
}

/** Find packages that still need publication after checking existing versions.
 * Existing versions must record the selected release commit in their gitHead metadata.
 * @returns Unpublished package names, in dependency order.
 * @throws If a version already exists from another commit, or the registry is unavailable.
 */
export async function pendingPackages(
  version: string,
  commit: string
): Promise<string[]> {
  parseVersion(version);
  const pending: string[] = [];
  for (const name of releasePackages) {
    const metadata = await registry(`${name}/${version}`, true);
    if (!metadata) {
      pending.push(name);
      continue;
    }
    if (metadata.gitHead !== commit)
      throw new Error(`${name}@${version} belongs to a different commit.`);
    console.log(`${name}@${version} already published from this commit.`);
  }
  return pending;
}

/** Check every pending package's trusted publisher before any package is published.
 * OIDC exchange tokens are used only for this check and are never logged or stored.
 * @throws If GitHub OIDC or a package's trusted publisher is unavailable.
 */
export async function checkTrustedPublishers(
  packages: string[]
): Promise<void> {
  const { ACTIONS_ID_TOKEN_REQUEST_URL, ACTIONS_ID_TOKEN_REQUEST_TOKEN } =
    process.env;
  if (!packages.length) return;
  if (!ACTIONS_ID_TOKEN_REQUEST_URL || !ACTIONS_ID_TOKEN_REQUEST_TOKEN)
    throw new Error('GitHub OIDC is unavailable.');
  for (const name of packages) {
    const url = new URL(ACTIONS_ID_TOKEN_REQUEST_URL);
    url.searchParams.set('audience', 'npm:registry.npmjs.org');
    const identity = await fetch(url, {
      headers: { Authorization: `Bearer ${ACTIONS_ID_TOKEN_REQUEST_TOKEN}` },
    });
    if (!identity.ok)
      throw new Error(`OIDC request failed: ${identity.status}`);
    const data: unknown = await identity.json();
    if (
      !data ||
      typeof data !== 'object' ||
      !('value' in data) ||
      typeof data.value !== 'string' ||
      !data.value
    )
      throw new Error('OIDC returned no token.');
    const exchange = await fetch(
      `https://registry.npmjs.org/-/npm/v1/oidc/token/exchange/package/${encodeURIComponent(
        name
      )}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${data.value}` },
      }
    );
    if (!exchange.ok)
      throw new Error(`${name}: npm OIDC exchange failed (${exchange.status})`);
    const result: unknown = await exchange.json();
    if (
      !result ||
      typeof result !== 'object' ||
      !('token' in result) ||
      typeof result.token !== 'string' ||
      !result.token
    )
      throw new Error(`${name}: npm returned no token.`);
    console.log(`${name}: trusted publishing is available.`);
  }
}

/** Confirm the published version records the selected commit, allowing approval and registry propagation.
 * Registry and connection errors while waiting are retried until the deadline.
 * @throws After 20 minutes if the version is missing or unreadable, or at once if its commit differs.
 */
export async function verifyPublication(
  name: string,
  version: string,
  commit: string,
  pollMs = 5_000
): Promise<void> {
  // A staged version appears after a maintainer approves it, and npm can take several minutes to process it.
  const deadline = Date.now() + 20 * 60_000;
  let lastError: unknown;
  while (Date.now() < deadline) {
    let metadata: Record<string, unknown> | undefined;
    try {
      metadata = await registry(`${name}/${version}`, true);
    } catch (error) {
      lastError = error;
    }
    if (metadata?.gitHead === commit) return;
    if (metadata)
      throw new Error(
        `${name}: published commit differs from the release tag.`
      );
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  throw new Error(
    `${name}: published version could not be verified. Approve its staged version on npmjs.com, then resume with release_tag.`,
    { cause: lastError }
  );
}

async function registry(
  path: string,
  allowMissing = false
): Promise<Record<string, unknown> | undefined> {
  const response = await fetch(`https://registry.npmjs.org/${path}`);
  if (allowMissing && response.status === 404) return undefined;
  if (!response.ok)
    throw new Error(`npm registry request failed: ${response.status}`);
  const data: unknown = await response.json();
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new Error('Invalid npm registry metadata.');
  return Object.fromEntries(Object.entries(data));
}
