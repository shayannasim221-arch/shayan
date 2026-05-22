require('dotenv').config();
const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI).then(() => console.log("MongoDB connected"))
  .catch(err => console.error("MongoDB connection error:", err));

// User schema
const User = mongoose.model(
    "User",
    new mongoose.Schema(
        { image: String },
        { strict: false }
    )
);

// Cloudinary config
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Multer setup
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Upload route
app.post("/api/upload", upload.single("image"), async (req, res) => {
    try {
        const file = req.file; // corrected from req.files

        if (!file) {
            return res.status(400).json({ error: "Image is required" });
        }

        const b64 = Buffer.from(file.buffer).toString("base64");
        const dataURI = `data:${file.mimetype};base64,${b64}`;
        const result = await cloudinary.uploader.upload(dataURI);

        const userData = {
            ...req.body,
            image: result.secure_url,
        };

        const user = await User.create(userData);
        res.json(user);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get users route
app.get("/api/users", async (req, res) => {
    try {
        const users = await User.find();
        res.json(users);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Start server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));