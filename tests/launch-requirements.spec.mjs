import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";

const root = join(import.meta.dirname, "..");

function read(path) {
  return readFileSync(join(root, path), "utf8");
}

test("Search surfaces launch requirements before using declared permissions", () => {
  const api = read("src/lib/api/index.ts");
  const layout = read("src/app/(app)/layout.tsx");
  const banner = read("src/components/launch-requirements-banner.tsx");
  const types = read("src/lib/types/index.ts");

  assert.match(api, /getLaunchRequirements\(userId: string, returnTo\?: string\)/);
  assert.ok(api.includes('process.env.YOUEYE_APP_ID || appId'));
  assert.ok(api.includes('appServiceHeaders(options.headers, userId)'));
  assert.match(api, /launch-requirements/);
  assert.ok(api.includes("encodeURIComponent(platformAppId)"));
  assert.match(layout, /api\.getLaunchRequirements\(session\.userId, process\.env\.SEARCH_EXTERNAL_URL/);
  assert.match(layout, /LaunchRequirementsBanner/);
  assert.match(banner, /approval_url_absolute/);
  assert.match(banner, /translateInterface\("m228319327656"\)/);
  const english = JSON.parse(read("messages/en.json"));
  assert.equal(english.interface.m228319327656, "Search needs permission to finish setup");
  assert.match(types, /export interface LaunchRequirements/);
});
