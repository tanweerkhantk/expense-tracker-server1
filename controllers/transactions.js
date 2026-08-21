import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";
import Account from "../models/Account.js";


// ----------------------------------------------------
// Helpers
// ----------------------------------------------------

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getUserId(req) {
  return new mongoose.Types.ObjectId(req.user.id);
}

function buildFilters(req) {
  const {
    type,
    category,
    account,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    search,
  } = req.query;

  const filter = {
    user: getUserId(req),
  };

  // Type
  if (type === "Income" || type === "Expense") {
    filter.type = type;
  }

  // Category
  if (category && typeof category === "string") {
    filter.category = category.trim();
  }

  // Account
  if (account) {
    if (!mongoose.isValidObjectId(account)) {
      // Invalid account should return no results
      filter.account = new mongoose.Types.ObjectId();
    } else {
      filter.account = new mongoose.Types.ObjectId(account);
    }
  }

  // Date range
  if (startDate || endDate) {
    filter.date = {};

    if (startDate) {
      const start = new Date(startDate);

      if (!Number.isNaN(start.getTime())) {
        start.setHours(0, 0, 0, 0);
        filter.date.$gte = start;
      }
    }

    if (endDate) {
      const end = new Date(endDate);

      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }

    if (Object.keys(filter.date).length === 0) {
      delete filter.date;
    }
  }

  // Amount range
  if (minAmount !== undefined || maxAmount !== undefined) {
    filter.amount = {};

    if (minAmount !== undefined) {
      const min = Number(minAmount);

      if (Number.isFinite(min) && min >= 0) {
        filter.amount.$gte = min;
      }
    }

    if (maxAmount !== undefined) {
      const max = Number(maxAmount);

      if (Number.isFinite(max) && max >= 0) {
        filter.amount.$lte = max;
      }
    }

    if (Object.keys(filter.amount).length === 0) {
      delete filter.amount;
    }
  }

  // Search
  if (search && typeof search === "string") {
    const cleanSearch = search.trim();

    if (cleanSearch) {
      const regex = new RegExp(
        escapeRegex(cleanSearch),
        "i"
      );

      const or = [
        { note: regex },
        { category: regex },
      ];

      const amount = Number(cleanSearch);

      if (Number.isFinite(amount)) {
        or.push({
          amount,
        });
      }

      filter.$or = or;
    }
  }

  return filter;
}


// ----------------------------------------------------
// GET /api/transactions
// Paginated transaction history
// ----------------------------------------------------

export async function listTransactions(req, res, next) {
  try {
    const page = Math.max(
      Number(req.query.page) || 1,
      1
    );

    const limit = Math.min(
      Math.max(Number(req.query.limit) || 20, 1),
      100
    );

    const filter = buildFilters(req);

    const [data, total] = await Promise.all([
      Transaction.find(filter)
        .populate("account", "name type")
        .sort({
          date: -1,
          createdAt: -1,
        })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      Transaction.countDocuments(filter),
    ]);

    res.json({
      data,

      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}


// ----------------------------------------------------
// GET /api/transactions/:id
// ----------------------------------------------------

export async function getTransaction(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    const transaction = await Transaction.findOne({
      _id: id,
      user: req.user.id,
    }).populate("account", "name type");

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    res.json(transaction);
  } catch (err) {
    next(err);
  }
}


// ----------------------------------------------------
// POST /api/transactions
// ----------------------------------------------------

export async function createTransaction(req, res, next) {
  try {
    const {
      amount,
      type,
      category,
      account,
      note,
      date,
      attachment,
      recurring,
    } = req.body;

    // Required fields
    if (
      amount === undefined ||
      !type ||
      !category ||
      !account
    ) {
      return res.status(400).json({
        message:
          "Amount, type, category and account are required",
      });
    }

    // Validate amount
    const numericAmount = Number(amount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount <= 0
    ) {
      return res.status(400).json({
        message: "Amount must be greater than 0",
      });
    }

    // Validate type
    if (!["Income", "Expense"].includes(type)) {
      return res.status(400).json({
        message: "Invalid transaction type",
      });
    }

    // Validate account ID
    if (!mongoose.isValidObjectId(account)) {
      return res.status(400).json({
        message: "Invalid account",
      });
    }

    // VERY IMPORTANT:
    // Account must belong to logged-in user
    const accountExists = await Account.findOne({
      _id: account,
      user: req.user.id,
    });

    if (!accountExists) {
      return res.status(400).json({
        message: "Invalid account",
      });
    }

    // Validate date
    let transactionDate = new Date();

    if (date) {
      const parsedDate = new Date(date);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          message: "Invalid date",
        });
      }

      transactionDate = parsedDate;
    }

    const transaction = await Transaction.create({
      user: req.user.id,
      amount: numericAmount,
      type,
      category: String(category).trim(),
      account,
      note: note ? String(note).trim() : "",
      date: transactionDate,
      attachment: attachment || undefined,
      recurring: recurring || undefined,
    });

    const populatedTransaction =
      await Transaction.findById(transaction._id)
        .populate("account", "name type");

    res.status(201).json(populatedTransaction);
  } catch (err) {
    next(err);
  }
}


// ----------------------------------------------------
// PUT /api/transactions/:id
// ----------------------------------------------------

export async function updateTransaction(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    const allowed = [
      "amount",
      "type",
      "category",
      "account",
      "note",
      "date",
      "attachment",
      "recurring",
    ];

    const updates = {};

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    // Amount validation
    if (updates.amount !== undefined) {
      const amount = Number(updates.amount);

      if (
        !Number.isFinite(amount) ||
        amount <= 0
      ) {
        return res.status(400).json({
          message: "Amount must be greater than 0",
        });
      }

      updates.amount = amount;
    }

    // Type validation
    if (
      updates.type !== undefined &&
      !["Income", "Expense"].includes(updates.type)
    ) {
      return res.status(400).json({
        message: "Invalid transaction type",
      });
    }

    // Account validation
    if (updates.account !== undefined) {
      if (
        !mongoose.isValidObjectId(
          updates.account
        )
      ) {
        return res.status(400).json({
          message: "Invalid account",
        });
      }

      // Prevent moving transaction to another user's account
      const account = await Account.findOne({
        _id: updates.account,
        user: req.user.id,
      });

      if (!account) {
        return res.status(400).json({
          message: "Invalid account",
        });
      }
    }

    // Date validation
    if (updates.date !== undefined) {
      const parsedDate = new Date(updates.date);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          message: "Invalid date",
        });
      }

      updates.date = parsedDate;
    }

    if (updates.category !== undefined) {
      updates.category =
        String(updates.category).trim();
    }

    if (updates.note !== undefined) {
      updates.note =
        String(updates.note).trim();
    }

    const transaction =
      await Transaction.findOneAndUpdate(
        {
          _id: id,
          user: req.user.id,
        },
        updates,
        {
          new: true,
          runValidators: true,
        }
      ).populate("account", "name type");

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    res.json(transaction);
  } catch (err) {
    next(err);
  }
}


// ----------------------------------------------------
// DELETE /api/transactions/:id
// ----------------------------------------------------

export async function deleteTransaction(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    const transaction =
      await Transaction.findOneAndDelete({
        _id: id,
        user: req.user.id,
      });

    if (!transaction) {
      return res.status(404).json({
        message: "Transaction not found",
      });
    }

    res.json({
      message: "Transaction deleted successfully",
    });
  } catch (err) {
    next(err);
  }
}


// ----------------------------------------------------
// GET /api/transactions/export/csv
// ----------------------------------------------------

export async function exportCSV(req, res, next) {
  try {
    const transactions = await Transaction.find(
      buildFilters(req)
    )
      .populate("account", "name")
      .sort({
        date: -1,
        createdAt: -1,
      })
      .lean();

    const escapeCSV = (value) => {
      return `"${String(value ?? "").replace(
        /"/g,
        '""'
      )}"`;
    };

    const rows = [
      [
        "Date",
        "Type",
        "Category",
        "Account",
        "Amount",
        "Note",
      ]
        .map(escapeCSV)
        .join(","),
    ];

    for (const transaction of transactions) {
      rows.push(
        [
          new Date(transaction.date)
            .toISOString()
            .slice(0, 10),

          transaction.type,

          transaction.category,

          transaction.account?.name || "",

          transaction.amount,

          transaction.note || "",
        ]
          .map(escapeCSV)
          .join(",")
      );
    }

    res.setHeader(
      "Content-Type",
      "text/csv; charset=utf-8"
    );

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="transactions.csv"'
    );

    res.send(rows.join("\n"));
  } catch (err) {
    next(err);
  }
}


// ----------------------------------------------------
// GET /api/transactions/dashboard
// ----------------------------------------------------

export async function dashboard(req, res, next) {
  try {
    const userId = getUserId(req);

    const now = new Date();

    const start = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const end = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    // -----------------------------------------------
    // 1. Account opening balances
    // -----------------------------------------------

    const accountResult =
      await Account.aggregate([
        {
          $match: {
            user: userId,
          },
        },
        {
          $group: {
            _id: null,
            openingBalance: {
              $sum: "$openingBalance",
            },
          },
        },
      ]);

    const openingBalance =
      accountResult[0]?.openingBalance || 0;


    // -----------------------------------------------
    // 2. Transaction totals
    // -----------------------------------------------

    const result =
      await Transaction.aggregate([
        {
          $match: {
            user: userId,
          },
        },

        {
          $facet: {
            totals: [
              {
                $group: {
                  _id: "$type",
                  total: {
                    $sum: "$amount",
                  },
                },
              },
            ],

            monthly: [
              {
                $match: {
                  date: {
                    $gte: start,
                    $lt: end,
                  },
                },
              },

              {
                $group: {
                  _id: "$type",
                  total: {
                    $sum: "$amount",
                  },
                },
              },
            ],
          },
        },
      ]);


    // -----------------------------------------------
    // 3. Lifetime totals
    // -----------------------------------------------

    let income = 0;
    let expenses = 0;

    for (const item of result[0].totals) {
      if (item._id === "Income") {
        income = item.total;
      }

      if (item._id === "Expense") {
        expenses = item.total;
      }
    }


    // -----------------------------------------------
    // 4. Monthly totals
    // -----------------------------------------------

    let monthlyIncome = 0;
    let monthlyExpenses = 0;

    for (const item of result[0].monthly) {
      if (item._id === "Income") {
        monthlyIncome = item.total;
      }

      if (item._id === "Expense") {
        monthlyExpenses = item.total;
      }
    }


    // -----------------------------------------------
    // 5. CURRENT BALANCE
    // -----------------------------------------------

    const balance =
      Number(openingBalance) +
      Number(income) -
      Number(expenses);


    // -----------------------------------------------
    // 6. Recent transactions
    // -----------------------------------------------

    const recent =
      await Transaction.find({
        user: req.user.id,
      })
        .populate("account", "name type")
        .sort({
          date: -1,
          createdAt: -1,
        })
        .limit(10)
        .lean();


    // -----------------------------------------------
    // 7. Response
    // -----------------------------------------------

    res.json({
      openingBalance,

      totalIncome: income,

      totalExpenses: expenses,

      // ⭐ THIS IS THE IMPORTANT FIX
      balance,

      monthlyIncome,

      monthlyExpenses,

      monthlyNet:
        monthlyIncome - monthlyExpenses,

      recent,
    });
  } catch (err) {
    next(err);
  }
}