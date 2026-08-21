import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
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
    type: {
      type: String,
      enum: ["Income", "Expense"],
      required: true
    },
    custom: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

categorySchema.index({ user: 1, name: 1, type: 1 });

export default mongoose.model("Category", categorySchema);