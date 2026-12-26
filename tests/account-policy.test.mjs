import { test } from "node:test";
import assert from "node:assert/strict";
import { canManageAccount } from "../src/lib/account-policy.ts";

const owner = { id: "owner", role: "admin", is_owner: 1 };
const subadmin = { id: "sub", role: "admin", is_owner: 0 };
const otherAdmin = { id: "other", role: "admin", is_owner: 0 };
const member = { id: "member", role: "member", is_owner: 0 };

test("owner cannot be demoted, disabled or reset through delegated account management", () => {
  for (const operation of ["active", "role", "password"]) {
    assert.equal(canManageAccount(subadmin, owner, operation), false);
    assert.equal(canManageAccount(owner, owner, operation), false);
    assert.equal(canManageAccount(member, owner, operation), false);
  }
});
test("only owner manages delegated roles and passwords; subadmin manages ordinary members", () => {
  assert.equal(canManageAccount(owner, subadmin, "active"), true);
  assert.equal(canManageAccount(owner, subadmin, "role"), true);
  assert.equal(canManageAccount(owner, subadmin, "password"), true);
  assert.equal(canManageAccount(owner, member, "password"), false);
  assert.equal(canManageAccount(subadmin, otherAdmin, "active"), false);
  assert.equal(canManageAccount(subadmin, member, "active"), true);
  assert.equal(canManageAccount(subadmin, member, "role"), false);
  assert.equal(canManageAccount(subadmin, member, "password"), false);
  assert.equal(canManageAccount(member, otherAdmin, "active"), false);
});

