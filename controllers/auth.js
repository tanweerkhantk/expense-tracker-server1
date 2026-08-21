import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Category from "../models/Category.js";

function tokenFor(user) {
  return jwt.sign(
    { id: user._id.toString() },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const exists = await User.findOne({ email });

    if (exists) {
      return res.status(409).json({
        message: "Email already registered"
      });
    }

    const hashed = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashed
    });

    const expenseCategories = [
      "Food",
      "Travel",
      "Shopping",
      "Bills",
      "Rent",
      "Entertainment",
      "Health",
      "Education",
      "Subscription",
      "Other"
    ];

    const incomeCategories = [
      "Salary",
      "Freelance",
      "Business",
      "Investment",
      "Gift",
      "Other"
    ];

    await Category.insertMany([
      ...expenseCategories.map(name => ({
        user: user._id,
        name,
        type: "Expense",
        custom: false
      })),
      ...incomeCategories.map(name => ({
        user: user._id,
        name,
        type: "Income",
        custom: false
      }))
    ]);

    res.status(201).json({
      token: tokenFor(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    res.json({
      token: tokenFor(user),
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id)
      .select("_id name email");

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.json(user);
  } catch (err) {
    next(err);
  }
}