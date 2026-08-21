import request from "supertest";

import app from "../app.js";

import User from "../models/User.js";

describe("Authentication", () => {

  test("should register a user", async () => {
    const response =
      await request(app)
        .post("/api/auth/register")
        .send({
          name: "John",
          email: "user@dummyinbox.com",
          password: "new@123456"
        });

    expect(response.statusCode)
      .toBe(201);

    expect(response.body)
      .toHaveProperty("user");
  });


  test("should login a user", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({
        name: "John",
        email: "john@example.com",
        password: "Password123"
      });

    const response =
      await request(app)
        .post("/api/auth/login")
        .send({
          email: "john@example.com",
          password: "Password123"
        });

    expect(response.statusCode)
      .toBe(200);

    expect(response.body)
      .toHaveProperty("token");

    expect(response.body)
      .toHaveProperty("user");
  });


  test(
    "should reject protected route without token",
    async () => {
      const response =
        await request(app)
          .get("/api/transactions");

      expect(response.statusCode)
        .toBe(401);
    }
  );

});