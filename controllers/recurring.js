import RecurringTransaction from "../models/RecurringTransaction.js";

export async function listRecurring(req, res, next) {
  try {
    const items = await RecurringTransaction.find({
      user: req.user.id
    }).populate("account", "name");

    res.json(items);
  } catch (err) {
    next(err);
  }
}

export async function createRecurring(req, res, next) {
  try {
    const item = await RecurringTransaction.create({
      ...req.body,
      user: req.user.id
    });

    res.status(201).json(item);
  } catch (err) {
    next(err);
  }
}

export async function updateRecurring(req, res, next) {
  try {
    const item =
      await RecurringTransaction.findOneAndUpdate(
        {
          _id: req.params.id,
          user: req.user.id
        },
        req.body,
        {
          new: true,
          runValidators: true
        }
      );

    if (!item) {
      return res.status(404).json({
        message: "Recurring transaction not found"
      });
    }

    res.json(item);
  } catch (err) {
    next(err);
  }
}

export async function deleteRecurring(req, res, next) {
  try {
    const item =
      await RecurringTransaction.findOneAndDelete({
        _id: req.params.id,
        user: req.user.id
      });

    if (!item) {
      return res.status(404).json({
        message: "Recurring transaction not found"
      });
    }

    res.json({
      message: "Recurring transaction deleted"
    });
  } catch (err) {
    next(err);
  }
}