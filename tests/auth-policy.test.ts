import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isEligibleIdentity,
  verifiedIdentity,
  canProvision,
} from "../src/lib/auth-policy.ts";
const user = {
  email: "employee@bridgewayconnections.ca",
  email_confirmed_at: "2026-11-10",
  app_metadata: { provider: "email" },
  identities: [
    {
      provider: "email",
      identity_data: {
        email: "employee@bridgewayconnections.ca",
        email_verified: true,
        iss: "unused",
      },
    },
  ],
};
const claims = { sub: "verified-id", amr: [{ method: "password" }] };
test("only approved email domains and designated Google identity are eligible", () => {
  assert.equal(
    isEligibleIdentity("employee@bridgewayconnections.ca", "email"),
    true,
  );
  assert.equal(isEligibleIdentity("m@mriyas.com", "google"), true);
  for (const [email, provider] of [
    ["other@mriyas.com", "google"],
    
    ["employee@bridgewayconnections.ca", "google"],
    ["employee@bridgewayconnections.ca.evil.com", "email"],
    ["a@@bridgewayconnections.ca", "email"],
    ["a b@bridgewayconnections.ca", "email"],
  ])
    assert.equal(isEligibleIdentity(email, provider), false);
});
test("password access requires a signed password AMR and confirmed eligible email", () => {
  assert.ok(verifiedIdentity(user, claims, "verified-id"));
  assert.equal(verifiedIdentity(user, { ...claims, sub: "different" }, "verified-id"), null);
  assert.equal(verifiedIdentity(user, { ...claims, amr: [] }, "verified-id"), null);
  assert.equal(verifiedIdentity({ ...user, email_confirmed_at: undefined }, claims, "verified-id"), null);
  assert.equal(verifiedIdentity({ ...user, email: "outsider@example.com" }, claims, "verified-id"), null);
  assert.equal(verifiedIdentity({ ...user, app_metadata: { provider: "azure" } }, { ...claims, amr: [{ method: "oauth" }] }, "verified-id"), null);
  assert.ok(verifiedIdentity({ ...user, app_metadata: { provider: "azure" } }, claims, "verified-id"));
});
test("Google requires verified designated email and Google issuer", () => {
  const google = {
    ...user,
    email: "m@mriyas.com",
    app_metadata: { provider: "google" },
    identities: [
      {
        provider: "google",
        identity_data: {
          email: "m@mriyas.com",
          email_verified: true,
          iss: "https://accounts.google.com",
        },
      },
    ],
  };
  assert.ok(verifiedIdentity(google, { ...claims, amr: [{ method: "oauth" }] }, "verified-id"));
  assert.equal(
    verifiedIdentity(
      { ...google, email: "other@mriyas.com" },
      { ...claims, amr: [{ method: "oauth" }] },
      "verified-id",
    ),
    null,
  );
});
test("admins may provision ordinary users; only superadmins may provision designated superadmins", () => {
  assert.equal(
    canProvision("super_admin", "staff@bridgewayconnections.ca", "staff"),
    true,
  );
  assert.equal(
    canProvision("admin", "staff@bridgewayconnections.ca", "staff"),
    true,
  );
  assert.equal(
    canProvision("manager", "staff@bridgewayconnections.ca", "staff"),
    false,
  );
  assert.equal(
    canProvision("admin", "mohamed@bridgewayconnections.ca", "viewer"),
    false,
  );
  assert.equal(canProvision("super_admin", "other@mriyas.com", "admin"), false);
  assert.equal(
    canProvision("super_admin", "staff@bridgewayconnections.ca", "super_admin"),
    false,
  );
  assert.equal(
    canProvision("super_admin", "m@mriyas.com", "super_admin"),
    true,
  );
  assert.equal(
    canProvision(
      "super_admin",
      "mohamed@bridgewayconnections.ca",
      "super_admin",
    ),
    true,
  );
  assert.equal(
    canProvision("admin", "mohamed@bridgewayconnections.ca", "super_admin"),
    false,
  );
  assert.equal(
    canProvision(
      "super_admin",
      "mohamed@bridgewayconnections.ca.evil.com",
      "super_admin",
    ),
    false,
  );
  assert.equal(
    canProvision("super_admin", "other@mriyas.com", "super_admin"),
    false,
  );
});
