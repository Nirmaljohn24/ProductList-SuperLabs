require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log("DB Connection Error:", err));

// Product Schema
const ProductSchema = new mongoose.Schema({
  title: String,
  description: String,
  price: Number,
  category: String,
  brand: String,
  image: String,
});

const Product = mongoose.model("Product", ProductSchema);

// Get all products with Pagination, Search, and Filters
app.get("/products", async (req, res) => {
  try {
    const { search, category, brand, minPrice, maxPrice, page = 1, limit = 8 } = req.query;

    let filter = {};

    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } }, 
        { description: { $regex: search, $options: "i" } },
      ];
    }
    
    if (category) filter.category = category;
    if (brand) filter.brand = brand;
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }

    const products = await Product.find(filter)
      .limit(Number(limit))
      .skip((page - 1) * limit);

    const total = await Product.countDocuments(filter);

    res.json({ products, total, totalPages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ error: "Server Error" });
  }
});

// Add a new product
app.post("/products", async (req, res) => {
  try {
    const product = new Product(req.body);
    await product.save();
    res.status(201).json(product);
  } catch (error) {
    res.status(400).json({ error: "Invalid product data" });
  }
});

// Start Server
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
