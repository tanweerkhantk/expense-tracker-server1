import SavingsGoal from "../models/SavingsGoal.js";

export async function listGoals(req, res, next) {
  try {
    const goals = await SavingsGoal.find({
      user: req.user.id
    }).sort({ targetDate: 1 });

    res.json(goals);
  } catch (err) {
    next(err);
  }
}

export async function createGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.create({
      ...req.body,
      user: req.user.id
    });

    res.status(201).json(goal);
  } catch (err) {
    next(err);
  }
}

export async function updateGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id
      },
      {
        name: req.body.name,
        targetAmount: req.body.targetAmount,
        currentAmount: req.body.currentAmount,
        targetDate: req.body.targetDate
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!goal) {
      return res.status(404).json({
        message: "Goal not found"
      });
    }

    res.json(goal);
  } catch (err) {
    next(err);
  }
}

export async function deleteGoal(req, res, next) {
  try {
    const goal = await SavingsGoal.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!goal) {
      return res.status(404).json({
        message: "Goal not found"
      });
    }

    res.json({
      message: "Goal deleted"
    });
  } catch (err) {
    next(err);
  }
}