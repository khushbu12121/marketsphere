const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest")("http://localhost:5000");

// 1. Health check
test("Health endpoint returns 200", async () => {
  const res = await request.get("/api/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
});

// 2. API root
test("API root endpoint works", async () => {
  const res = await request.get("/");
  assert.equal(res.status, 200);
});

// 3. Products API
test("Products endpoint returns a successful response", async () => {
  const res = await request.get("/api/products");
  assert.ok([200, 304].includes(res.status));
});

// 4. Login validation
test("Login rejects empty credentials", async () => {
  const res = await request.post("/api/auth/login").send({});
  assert.ok([400, 401, 422].includes(res.status));
});

// 5. Protected admin route
test("Admin dashboard rejects unauthenticated requests", async () => {
  const res = await request.get("/api/admin/dashboard");
  assert.equal(res.status, 401);
});

// 6. Protected seller route
test("Seller dashboard rejects unauthenticated requests", async () => {
  const res = await request.get("/api/sellers/dashboard");
  assert.ok([401, 403, 404].includes(res.status));
});

// 7. Cart route
test("Cart endpoint handles request", async () => {
  const res = await request.get("/api/cart/test-user");
  assert.ok([200, 400, 401, 404].includes(res.status));
});