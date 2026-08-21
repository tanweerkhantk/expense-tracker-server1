import mongoose from "mongoose";

const goalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    targetAmount: {
      type: Number,
      required: true,
      min: 0
    },

    currentAmount: {
      type: Number,
      default: 0,
      min: 0
    },

    targetDate: Date
  },
  { timestamps: true }
);

export default mongoose.model("SavingsGoal", goalSchema);