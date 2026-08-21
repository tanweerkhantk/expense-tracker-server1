import Budget from "../models/Budget.js";
import Transaction from "../models/Transaction.js";

export async function getBudget(req, res, next) {
  try {
    const now = new Date();

    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const budget = await Budget.findOne({
      user: req.user.id,
      month,
      year
    });

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const expenses = await Transaction.aggregate([
      {
        $match: {
          user: req.user.id,
          type: "Expense",
          date: {
            $gte: start,
            $lt: end
          }
        }
      },
      {
        $group: {
          _id: "$category",
          amount: {
            $sum: "$amount"
          }
        }
      }
    ]);

    const spent = expenses.reduce(
      (sum, x) => sum + x.amount,
      0
    );

    const amount = budget?.amount || 0;

    res.json({
      budget: budget || {
        amount: 0,
        categoryBudgets: []
      },
      spent,
      remaining: amount - spent,
      percentage: amount
        ? (spent / amount) * 100
        : 0,
      categories: expenses
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertBudget(req, res, next) {
  try {
    const now = new Date();

    const month =
      req.body.month || now.getMonth() + 1;

    const year =
      req.body.year || now.getFullYear();

    const budget = await Budget.findOneAndUpdate(
      {
        user: req.user.id,
        month,
        year
      },
      {
        user: req.user.id,
        month,
        year,
        amount: req.body.amount,
        categoryBudgets:
          req.body.categoryBudgets || []
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    );

    res.json(budget);
  } catch (err) {
    next(err);
  }
}