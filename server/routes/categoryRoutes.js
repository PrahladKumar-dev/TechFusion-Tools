
const express = require("express");

const Category = require("../models/Category");
const Product = require("../models/Product");
const requireAdmin = require("../middleware/auth");

const router = express.Router();


// CATEGORY SLUG

const slugify = value =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);


// DEFAULT CATEGORIES

const DEFAULT_CATEGORIES = [
  "Soldering Solutions",
  "SMD Rework Solutions",
  "2-in-1 Stations",
  "Electronics Repair Tools",
  "Industrial Tools & Equipment",
  "ESD Solutions",
  "Inspection & Magnification"
];


// GET ALL CATEGORIES

router.get("/", async (_req, res, next) => {
  try {
    const productCategoryNames = await Product.distinct("category");

    const names = [
      ...DEFAULT_CATEGORIES,
      ...productCategoryNames
    ]
      .map(name => String(name || "").trim())
      .filter(Boolean);

    for (const name of names) {
      const slug = slugify(name);

      if (!slug) continue;

      await Category.updateOne(
        { slug },
        {
          $setOnInsert: {
            name,
            slug
          }
        },
        { upsert: true }
      );
    }

    const categories = await Category.find()
      .sort({ name: 1 })
      .lean();

    res.json({ categories });

  } catch (error) {
    next(error);
  }
});


// ADD CATEGORY

router.post("/", requireAdmin, async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const slug = slugify(name);

    if (!name || !slug) {
      return res.status(400).json({
        message: "Enter a valid category name."
      });
    }

    if (name.length > 80) {
      return res.status(400).json({
        message: "Category name must be 80 characters or fewer."
      });
    }

    const existing = await Category.findOne({
      $or: [
        { slug },
        {
          name: new RegExp(
            `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            "i"
          )
        }
      ]
    });

    if (existing) {
      return res.status(409).json({
        message: "This category already exists."
      });
    }

    const category = await Category.create({
      name,
      slug
    });

    res.status(201).json({
      message: "Category added.",
      category
    });

  } catch (error) {
    next(error);
  }
});


// UPDATE / RENAME CATEGORY

router.put("/:id", requireAdmin, async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        message: "Category not found."
      });
    }

    const name = String(req.body.name || "").trim();
    const slug = slugify(name);

    if (!name || !slug || name.length > 80) {
      return res.status(400).json({
        message: "Enter a valid category name (maximum 80 characters)."
      });
    }

    const duplicate = await Category.findOne({
      _id: { $ne: category._id },
      $or: [
        { slug },
        {
          name: new RegExp(
            `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            "i"
          )
        }
      ]
    });

    if (duplicate) {
      return res.status(409).json({
        message: "Another category already uses this name."
      });
    }

    const oldName = category.name;

    category.name = name;
    category.slug = slug;

    await category.save();

    // Update all existing products with the new category name.
    await Product.updateMany(
      { category: oldName },
      { $set: { category: name } }
    );

    res.json({
      message: "Category updated. Existing products were updated too.",
      category
    });

  } catch (error) {
    next(error);
  }
});


// DELETE CATEGORY

router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({
        message: "Category not found."
      });
    }

    const productCount = await Product.countDocuments({
      category: category.name
    });

    if (productCount > 0) {
      return res.status(409).json({
        message:
          `Cannot delete "${category.name}" because ${productCount} product(s) use it. Move or delete those products first.`
      });
    }

    await category.deleteOne();

    res.json({
      message: "Category deleted."
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;
