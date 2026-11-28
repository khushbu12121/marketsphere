const { test } = require("node:test");
const assert = require("node:assert/strict");

const BASE_URL = "http://localhost:5000";

test("API health endpoint returns 200", async () => {
  const response = await fetch(`${BASE_URL}/api/health`);

  assert.equal(response.status, 200);

  const data = await response.json();

  assert.equal(data.success, true);
  assert.ok(data.message);
  assert.ok(data.timestamp);
});

test("API root endpoint is accessible", async () => {
  const response = await fetch(`${BASE_URL}/`);

  assert.equal(response.status, 200);

  const text = await response.text();

  assert.match(text, /MarketSphere API/i);
});