import request from "supertest";

import app from "../app.js";

import User from "../models/User.js";
import Account from "../models/Account.js";

async function registerAndLogin(
  name,
  email
) {
  await request(app)
    .post("/api/auth/register")
    .send({
      name,
      email,
      password: "new@123456"
    });

  const response =
    await request(app)
      .post("/api/auth/login")
      .send({
        email,
        password: "new@123456"
      });

  return response.body.token;
}


async function createAccount(token) {
  const response =
    await request(app)
      .post("/api/accounts")
      .set(
        "Authorization",
        `Bearer ${token}`
      )
      .send({
        name: "Cash",
        type: "Cash",
        openingBalance: 500
      });

  return response.body._id;
}


describe("Transactions", () => {

  test("should create transaction", async () => {
    const token =
      await registerAndLogin(
        "John",
        "user@dummyinbox.com"
      );

    const account =
      await createAccount(token);

    const response =
      await request(app)
        .post("/api/transactions")
        .set(
          "Authorization",
          `Bearer ${token}`
        )
        .send({
          amount: 80,
          type: "Expense",
          category: "Food",
          account,
          note: "Lunch"
        });

    expect(response.statusCode)
      .toBe(201);

    expect(response.body.amount)
      .toBe(80);

    expect(response.body.type)
      .toBe("Expense");
  });


  test("should list transactions", async () => {
    const token =
      await registerAndLogin(
        "John",
        "user@dummyinbox.com"
      );

    const account =
      await createAccount(token);

    await request(app)
      .post("/api/transactions")
      .set(
        "Authorization",
        `Bearer ${token}`
      )
      .send({
        amount: 80,
        type: "Expense",
        category: "Food",
        account
      });

    const response =
      await request(app)
        .get("/api/transactions")
        .set(
          "Authorization",
          `Bearer ${token}`
        );

    expect(response.statusCode)
      .toBe(200);

    expect(response.body.data)
      .toHaveLength(1);
  });


  test("should update transaction", async () => {
    const token =
      await registerAndLogin(
        "John",
        "user@dummyinbox.com"
      );

    const account =
      await createAccount(token);

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Authorization",
          `Bearer ${token}`
        )
        .send({
          amount: 80,
          type: "Expense",
          category: "Food",
          account
        });

    const response =
      await request(app)
        .put(
          `/api/transactions/${created.body._id}`
        )
        .set(
          "Authorization",
          `Bearer ${token}`
        )
        .send({
          amount: 100
        });

    expect(response.statusCode)
      .toBe(200);

    expect(response.body.amount)
      .toBe(100);
  });


  test("should delete transaction", async () => {
    const token =
      await registerAndLogin(
        "John",
        "user@dummyinbox.com"
      );

    const account =
      await createAccount(token);

    const created =
      await request(app)
        .post("/api/transactions")
        .set(
          "Authorization",
          `Bearer ${token}`
        )
        .send({
          amount: 80,
          type: "Expense",
          category: "Food",
          account
        });

    const response =
      await request(app)
        .delete(
          `/api/transactions/${created.body._id}`
        )
        .set(
          "Authorization",
          `Bearer ${token}`
        );

    expect(response.statusCode)
      .toBe(200);
  });


  test(
    "user cannot access another user's transaction",
    async () => {
      const tokenA =
        await registerAndLogin(
          "User A",
          "a@example.com"
        );

      const tokenB =
        await registerAndLogin(
          "User B",
          "b@example.com"
        );

      const accountA =
        await createAccount(tokenA);

      const created =
        await request(app)
          .post("/api/transactions")
          .set(
            "Authorization",
            `Bearer ${tokenA}`
          )
          .send({
            amount: 80,
            type: "Expense",
            category: "Food",
            account: accountA
          });

      const response =
        await request(app)
          .get(
            `/api/transactions/${created.body._id}`
          )
          .set(
            "Authorization",
            `Bearer ${tokenB}`
          );

      expect(response.statusCode)
        .toBe(404);
    }
  );


  test(
    "user cannot delete another user's transaction",
    async () => {
      const tokenA =
        await registerAndLogin(
          "User A",
          "a@example.com"
        );

      const tokenB =
        await registerAndLogin(
          "User B",
          "b@example.com"
        );

      const accountA =
        await createAccount(tokenA);

      const created =
        await request(app)
          .post("/api/transactions")
          .set(
            "Authorization",
            `Bearer ${tokenA}`
          )
          .send({
            amount: 80,
            type: "Expense",
            category: "Food",
            account: accountA
          });

      const response =
        await request(app)
          .delete(
            `/api/transactions/${created.body._id}`
          )
          .set(
            "Authorization",
            `Bearer ${tokenB}`
          );

      expect(response.statusCode)
        .toBe(404);
    }
  );

});