import { test } from "node:test";
import assert from "node:assert/strict";
import { isEligibleIdentity, canProvision } from "../src/lib/auth-policy.ts";
test("demo login is exact-address password only and cannot become Super Admin", () => {
  assert.equal(isEligibleIdentity("demo_user@mriyas.com", "email"), true);
  assert.equal(isEligibleIdentity("demo_user@mriyas.com", "google"), false);
  assert.equal(isEligibleIdentity("demo_user@mriyas.com.evil", "email"), false);
  assert.equal(isEligibleIdentity("other@mriyas.com", "email"), false);
  assert.equal(canProvision("super_admin", "demo_user@mriyas.com", "admin"), true);
  assert.equal(canProvision("super_admin", "demo_user@mriyas.com", "super_admin"), false);
  assert.equal(canProvision("admin", "demo_user@mriyas.com", "super_admin"), false);
});
