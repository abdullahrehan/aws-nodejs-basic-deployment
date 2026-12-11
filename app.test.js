const { test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("./app");

test("Homepage returns 200", async () => {
  const response = await request(app).get("/");

  assert.equal(response.status, 200);
  assert.equal(response.body.message, "AWS DevOps CI/CD Project");
});

test("Health endpoint returns healthy status", async () => {
  const response = await request(app).get("/health");

  assert.equal(response.status, 200);
  assert.equal(response.body.status, "healthy");
});