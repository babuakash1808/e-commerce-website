const dotenv = require("dotenv");
const connectDB = require("../config/db");
const User = require("../models/User");
const Product = require("../models/Product");

dotenv.config();

const SAMPLE_PRODUCTS = [
  {
    name: "Studio Wireless ANC Headphones",
    description: "Over-ear active noise-cancelling headphones with 40-hour battery life and lossless audio codec support.",
    price: 199.99,
    category: "Electronics",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80",
    stock: 25,
  },
  {
    name: "Chronos Minimalist Steel Watch",
    description: "Brushed stainless steel chronograph with sapphire crystal glass and genuine leather band.",
    price: 149.50,
    category: "Accessories",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80",
    stock: 18,
  },
  {
    name: "KeyCraft Mechanical Keyboard",
    description: "75% compact hot-swappable aluminum mechanical keyboard with tactile switches and white backlight.",
    price: 129.00,
    category: "Electronics",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80",
    stock: 30,
  },
  {
    name: "Nomad Waxed Canvas Backpack",
    description: "Weather-resistant daily commuter backpack with padded 16-inch laptop sleeve and brass hardware.",
    price: 89.00,
    category: "Accessories",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=80",
    stock: 15,
  },
  {
    name: "Lumina Architect Desk Lamp",
    description: "Adjustable matte-black aluminum LED task lamp with dimmable warm-to-cool color temperatures.",
    price: 64.99,
    category: "Home",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=600&q=80",
    stock: 40,
  },
  {
    name: "Artisan Ceramic Pour-Over Dripper",
    description: "Hand-glazed stoneware coffee dripper designed for even extraction and thermal stability.",
    price: 34.00,
    category: "Lifestyle",
    image: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80",
    stock: 50,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    const adminEmail = process.env.ADMIN_EMAIL || "admin@shopsphere.local";
    const adminPassword = process.env.ADMIN_PASSWORD || "ChangeThisAdminPassword123!";

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: "ShopSphere Administrator",
        email: adminEmail,
        password: adminPassword,
        role: "Admin",
      });
      console.log(`Admin account created -> Email: ${adminEmail}`);
    } else {
      console.log(`Admin account already exists -> Email: ${adminEmail}`);
    }

    const productCount = await Product.countDocuments();
    if (productCount === 0) {
      await Product.insertMany(SAMPLE_PRODUCTS);
      console.log("Initial sample products inserted into MongoDB.");
    } else {
      console.log(`Products collection already has ${productCount} items.`);
    }

    process.exit(0);
  } catch (error) {
    console.error("Seed Error:", error.message);
    process.exit(1);
  }
};

seedDatabase();