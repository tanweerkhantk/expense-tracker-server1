import mongoose from "mongoose";
import Account from "../models/Account.js";
import Transaction from "../models/Transaction.js";

// GET /api/accounts
export async function listAccounts(req, res, next) {
  try {
    const userId = req.user.id;

    const accounts = await Account.find({
      user: userId,
    })
      .lean();

    const totals = await Transaction.aggregate([
      {
        $match: {
          user: new mongoose.Types.ObjectId(userId),
        },
      },
      {
        $group: {
          _id: {
            account: "$account",
            type: "$type",
          },
          total: {
            $sum: "$amount",
          },
        },
      },
    ]);

    const result = accounts.map((account) => {
      let income = 0;
      let expenses = 0;

      for (const row of totals) {
        if (String(row._id.account) !== String(account._id)) {
          continue;
        }

        if (row._id.type === "Income") {
          income = row.total;
        }

        if (row._id.type === "Expense") {
          expenses = row.total;
        }
      }

      // CORRECT:
      // Opening balance + income - expenses
      const balance =
        Number(account.openingBalance || 0) +
        Number(income || 0) -
        Number(expenses || 0);

      return {
        ...account,
        income,
        expenses,
        balance,
      };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}


// POST /api/accounts
export async function createAccount(req, res, next) {
  try {
    const { name, type, openingBalance } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Account name is required",
      });
    }

    const validTypes = [
      "Cash",
      "Bank Account",
      "Credit Card",
      "Wallet",
      "Savings",
    ];

    if (type && !validTypes.includes(type)) {
      return res.status(400).json({
        message: "Invalid account type",
      });
    }

    const balance = Number(openingBalance ?? 0);

    if (!Number.isFinite(balance) || balance < 0) {
      return res.status(400).json({
        message: "Opening balance must be a valid positive number",
      });
    }

    const account = await Account.create({
      name: name.trim(),
      type: type || "Cash",
      openingBalance: balance,
      user: req.user.id,
    });

    res.status(201).json(account);
  } catch (err) {
    next(err);
  }
}


// PUT /api/accounts/:id
export async function updateAccount(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid account ID",
      });
    }

    const { name, type, openingBalance } = req.body;

    const updateData = {};

    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          message: "Account name cannot be empty",
        });
      }

      updateData.name = name.trim();
    }

    if (type !== undefined) {
      const validTypes = [
        "Cash",
        "Bank Account",
        "Credit Card",
        "Wallet",
        "Savings",
      ];

      if (!validTypes.includes(type)) {
        return res.status(400).json({
          message: "Invalid account type",
        });
      }

      updateData.type = type;
    }

    if (openingBalance !== undefined) {
      const balance = Number(openingBalance);

      if (!Number.isFinite(balance) || balance < 0) {
        return res.status(400).json({
          message: "Opening balance must be a valid positive number",
        });
      }

      updateData.openingBalance = balance;
    }

    const account = await Account.findOneAndUpdate(
      {
        _id: id,
        user: req.user.id,
      },
      updateData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    res.json(account);
  } catch (err) {
    next(err);
  }
}


// DELETE /api/accounts/:id
export async function deleteAccount(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid account ID",
      });
    }

    const account = await Account.findOne({
      _id: id,
      user: req.user.id,
    });

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    // Don't allow deleting an account that has transactions.
    const transactionExists = await Transaction.exists({
      account: account._id,
      user: req.user.id,
    });

    if (transactionExists) {
      return res.status(400).json({
        message:
          "Cannot delete an account that has transactions. Delete or move the transactions first.",
      });
    }

    await Account.deleteOne({
      _id: account._id,
      user: req.user.id,
    });

    res.json({
      message: "Account deleted successfully",
    });
  } catch (err) {
    next(err);
  }
}