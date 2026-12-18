import {
  compareVersions,
  parseVersion,
  prereleaseChannel,
  prereleaseIdentifiers,
} from './release-plan.ts';

/** The published library and its workspace directory. */
export const releasePackage = 'react-native-graph';
export const packageDirectory = 'packages/react-native-graph';

/** Select the channel without moving latest backwards on maintenance releases.
 * Prereleases use their named identifiers without the trailing number, so 2.0.0-beta.2 uses beta.
 * Versions older than latest use maintenance-MAJOR.MINOR.
 * @param version Exact version to publish.
 * @returns The npm distribution tag.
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
  const latest = await registry(`${releasePackage}/latest`, true);
  if (
    typeof latest?.version === 'string' &&
    compareVersions(latest.version, version) > 0
  ) {
    return `maintenance-${major}.${minor}`;
  }
  return 'latest';
}

/** Check whether the version is already on npm, as on a retry.
 * An existing version must record the selected release commit in its gitHead metadata.
 * @throws If the version already exists from another commit, or the registry is unavailable.
 */
export async function isPublished(
  version: string,
  commit: string
): Promise<boolean> {
  parseVersion(version);
  const metadata = await registry(`${releasePackage}/${version}`, true);
  if (!metadata) return false;
  if (metadata.gitHead !== commit)
    throw new Error(
      `${releasePackage}@${version} belongs to a different commit.`
    );
  console.log(
    `${releasePackage}@${version} already published from this commit.`
  );
  return true;
}

/** Check the package's trusted publisher before publishing.
 * The OIDC exchange token is used only for this check and is never logged or stored.
 * @throws If GitHub OIDC or the trusted publisher is unavailable.
 */
export async function checkTrustedPublisher(): Promise<void> {
  const { ACTIONS_ID_TOKEN_REQUEST_URL, ACTIONS_ID_TOKEN_REQUEST_TOKEN } =
    process.env;
  if (!ACTIONS_ID_TOKEN_REQUEST_URL || !ACTIONS_ID_TOKEN_REQUEST_TOKEN)
    throw new Error('GitHub OIDC is unavailable.');
  const url = new URL(ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set('audience', 'npm:registry.npmjs.org');
  const identity = await fetch(url, {
    headers: { Authorization: `Bearer ${ACTIONS_ID_TOKEN_REQUEST_TOKEN}` },
  });
  if (!identity.ok) throw new Error(`OIDC request failed: ${identity.status}`);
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
      releasePackage
    )}`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${data.value}` },
    }
  );
  if (!exchange.ok)
    throw new Error(
      `${releasePackage}: npm OIDC exchange failed (${exchange.status})`
    );
  const result: unknown = await exchange.json();
  if (
    !result ||
    typeof result !== 'object' ||
    !('token' in result) ||
    typeof result.token !== 'string' ||
    !result.token
  )
    throw new Error(`${releasePackage}: npm returned no token.`);
  console.log(`${releasePackage}: trusted publishing is available.`);
}

/** Confirm the published version records the selected commit, allowing approval and registry propagation.
 * Registry and connection errors while waiting are retried until the deadline.
 * @throws After 20 minutes if the version is missing or unreadable, or at once if its commit differs.
 */
export async function verifyPublication(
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
      metadata = await registry(`${releasePackage}/${version}`, true);
    } catch (error) {
      lastError = error;
    }
    if (metadata?.gitHead === commit) return;
    if (metadata)
      throw new Error(
        `${releasePackage}: published commit differs from the release tag.`
      );
    await new Promise((resolve) => setTimeout(resolve, pollMs));
  }
  throw new Error(
    `${releasePackage}: published version could not be verified. Approve its staged version on npmjs.com, then resume with release_tag.`,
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
