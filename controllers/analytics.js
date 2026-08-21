import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";

function getStart(range) {
  const now = new Date();

  if (range === "week") {
    return new Date(
      now.getTime() - 7 * 24 * 60 * 60 * 1000
    );
  }

  if (range === "3months") {
    return new Date(
      now.getFullYear(),
      now.getMonth() - 2,
      1
    );
  }

  if (range === "year") {
    return new Date(
      now.getFullYear() - 1,
      now.getMonth(),
      1
    );
  }

  return new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  );
}

export async function analytics(req, res, next) {
  try {
    const range = req.query.range || "month";

    const start = getStart(range);

    const match = {
      user: new mongoose.Types.ObjectId(req.user.id),
      date: {
        $gte: start,
        $lte: new Date()
      }
    };

    const [summary, categories, trends] =
      await Promise.all([
        Transaction.aggregate([
          { $match: match },
          {
            $group: {
              _id: "$type",
              total: { $sum: "$amount" }
            }
          }
        ]),

        Transaction.aggregate([
          {
            $match: {
              ...match,
              type: "Expense"
            }
          },
          {
            $group: {
              _id: "$category",
              total: {
                $sum: "$amount"
              }
            }
          },
          {
            $sort: {
              total: -1
            }
          }
        ]),

        Transaction.aggregate([
          { $match: match },
          {
            $group: {
              _id: {
                year: {
                  $year: "$date"
                },
                month: {
                  $month: "$date"
                },
                type: "$type"
              },
              total: {
                $sum: "$amount"
              }
            }
          },
          {
            $sort: {
              "_id.year": 1,
              "_id.month": 1
            }
          }
        ])
      ]);

    let income = 0;
    let expenses = 0;

    summary.forEach(item => {
      if (item._id === "Income") {
        income = item.total;
      }

      if (item._id === "Expense") {
        expenses = item.total;
      }
    });

    const map = {};

    trends.forEach(item => {
      const key =
        `${item._id.year}-${String(item._id.month).padStart(2, "0")}`;

      if (!map[key]) {
        map[key] = {
          month: key,
          income: 0,
          expenses: 0
        };
      }

      if (item._id.type === "Income") {
        map[key].income = item.total;
      } else {
        map[key].expenses = item.total;
      }
    });

    res.json({
      income,
      expenses,
      netSavings: income - expenses,
      categories: categories.map(x => ({
        category: x._id,
        amount: x.total
      })),
      trends: Object.values(map)
    });
  } catch (err) {
    next(err);
  }
}