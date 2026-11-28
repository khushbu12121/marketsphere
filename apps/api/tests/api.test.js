const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");

const app = require("../src/app").default;

// 1. Health check
test("Health endpoint returns 200", async () => {
  const res = await request(app).get("/api/health");

  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});

// 2. API root
test("API root endpoint works", async () => {
  const res = await request(app).get("/");

  assert.equal(res.status, 200);
});

// 3. Login validation
test("Login rejects empty credentials", async () => {
  const res = await request(app)
    .post("/api/auth/login")
    .send({});

  assert.ok([400, 401, 422].includes(res.status));
});

// 4. Protected admin route
test("Admin dashboard rejects unauthenticated requests", async () => {
  const res = await request(app).get("/api/admin/dashboard");

  assert.equal(res.status, 401);
});

// 5. Protected seller route
test("Seller dashboard rejects unauthenticated requests", async () => {
  const res = await request(app).get("/api/sellers/dashboard");

  assert.ok([401, 403, 404].includes(res.status));
});

// 6. Unknown route
test("Unknown API route returns 404", async () => {
  const res = await request(app).get("/api/unknown-test-route");

  assert.equal(res.status, 404);
});