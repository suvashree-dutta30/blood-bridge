/**
 * Pure-logic verification of the five demo login paths.
 * Runs without a browser: node scripts/test-demo-login.mjs
 */
import assert from 'node:assert/strict';
import { DEMO_ROLES, buildDemoUser, demoRoleById } from '../src/context/authSession.js';

const EXPECTED = {
  admin: '/dashboard',
  patient: '/patient/dashboard',
  hospital: '/hospital/dashboard',
  govbank: '/bloodbank/dashboard',
  privatebank: '/bloodbank/dashboard',
};

assert.equal(DEMO_ROLES.length, 5, 'exactly five demo roles are expected');

for (const role of DEMO_ROLES) {
  const user = buildDemoUser(role.id, `tester-${role.id}@example.com`);
  assert.ok(user, `${role.id}: a demo session must be created`);
  assert.equal(user.isDemo, true, `${role.id}: labelled as demo`);
  assert.equal(user.isPreview, true, `${role.id}: isolated preview session`);
  assert.equal(user.accessToken, undefined, `${role.id}: no real access token may exist`);
  assert.equal(user.roleKey, role.roleKey, `${role.id}: role key`);
  assert.equal(role.dashboard, EXPECTED[role.id], `${role.id}: dashboard route`);
  assert.match(user.email, /@/, `${role.id}: email recorded`);
  assert.ok(user.roleLabel && user.roleLabel.length > 0, `${role.id}: role label shown`);
  assert.equal(demoRoleById(role.id)?.id, role.id);
}

// Blood-bank variants stay distinguishable while sharing one dashboard.
assert.equal(buildDemoUser('govbank').role, 'GOVERNMENT_BLOOD_BANK');
assert.equal(buildDemoUser('privatebank').role, 'PRIVATE_BLOOD_BANK');
assert.equal(buildDemoUser('govbank').bankType, 'government');
assert.equal(buildDemoUser('privatebank').bankType, 'private');

// Unknown roles are rejected (no accidental admin fallback).
assert.equal(buildDemoUser('unknown-role'), null);

console.log('Demo login logic: 5/5 roles passed (correct dashboards, no access token, demo-labelled).');
