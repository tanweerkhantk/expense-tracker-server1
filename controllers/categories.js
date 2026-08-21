import Category from "../models/Category.js";

export async function listCategories(req, res, next) {
  try {
    const categories = await Category.find({
      user: req.user.id
    }).sort({ type: 1, name: 1 });

    res.json(categories);
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req, res, next) {
  try {
    const exists = await Category.findOne({
      user: req.user.id,
      name: req.body.name,
      type: req.body.type
    });

    if (exists) {
      return res.status(409).json({
        message: "Category already exists"
      });
    }

    const category = await Category.create({
      ...req.body,
      user: req.user.id,
      custom: true
    });

    res.status(201).json(category);
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const category = await Category.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
      custom: true
    });

    if (!category) {
      return res.status(404).json({
        message: "Custom category not found"
      });
    }

    res.json({
      message: "Category deleted"
    });
  } catch (err) {
    next(err);
  }
}