// ============================================================
// RADHIKA CHHANGANI PORTFOLIO — BACKEND SERVER
// Node.js + Express + MongoDB + Nodemailer
// ============================================================

const express = require("express");
const mongoose = require("mongoose");
const nodemailer = require("nodemailer");
const cors = require("cors");
const path = require("path");
const rateLimit = require("express-rate-limit");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// ── MIDDLEWARE ──────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || "*",
  methods: ["GET", "POST"],
}));

// Serve static frontend files
app.use(express.static(path.join(__dirname, "public")));

// Rate limiting for contact endpoint
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { success: false, message: "Too many messages sent. Please wait 15 minutes." },
  standardHeaders: true,
  legacyHeaders: false,
});

// ── MONGODB ─────────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/portfolio";

mongoose.connect(MONGO_URI)
  .then(() => console.log("✓ MongoDB connected"))
  .catch((err) => console.error("✗ MongoDB error:", err.message));

// ── SCHEMA ──────────────────────────────────────────────────
const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Name is required"],
    trim: true,
    maxlength: [100, "Name too long"],
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, "Invalid email address"],
  },
  subject: {
    type: String,
    required: [true, "Subject is required"],
    trim: true,
    maxlength: [200, "Subject too long"],
  },
  message: {
    type: String,
    required: [true, "Message is required"],
    trim: true,
    minlength: [10, "Message too short"],
    maxlength: [2000, "Message too long"],
  },
  createdAt: { type: Date, default: Date.now },
  read: { type: Boolean, default: false },
  ip: { type: String },
});

const Contact = mongoose.model("Contact", contactSchema);

// ── NODEMAILER ───────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  service: process.env.EMAIL_SERVICE || "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendEmailNotification(data) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log("Email credentials not configured — skipping email notification.");
    return;
  }

  // Email to portfolio owner
  const ownerMail = {
    from: `"Portfolio Contact" <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_TO || process.env.EMAIL_USER,
    subject: `[Portfolio] New message: ${data.subject}`,
    html: `
      <div style="font-family:'Segoe UI',sans-serif;max-width:600px;margin:0 auto;background:#0d0d0c;color:#f0ebe0;padding:40px;border-radius:16px;">
        <h1 style="color:#c9a96e;font-size:1.8rem;margin-bottom:0.5rem;">New Message</h1>
        <p style="color:#7a7468;font-size:0.85rem;">Received on ${new Date().toLocaleString()}</p>
        <hr style="border:none;border-top:1px solid #2a2a28;margin:1.5rem 0;" />
        <p><strong style="color:#c9a96e">From:</strong> ${data.name}</p>
        <p><strong style="color:#c9a96e">Email:</strong> ${data.email}</p>
        <p><strong style="color:#c9a96e">Subject:</strong> ${data.subject}</p>
        <hr style="border:none;border-top:1px solid #2a2a28;margin:1.5rem 0;" />
        <p style="line-height:1.8;">${data.message.replace(/\n/g, "<br>")}</p>
        <hr style="border:none;border-top:1px solid #2a2a28;margin:1.5rem 0;" />
        <a href="mailto:${data.email}" style="display:inline-block;background:#c9a96e;color:#0d0d0c;padding:0.75rem 1.5rem;border-radius:100px;text-decoration:none;font-weight:600;">Reply to ${data.name}</a>
      </div>
    `,
  };

  // Auto-reply to sender
  const autoReply = {
    from: `"Radhika Chhangani" <${process.env.EMAIL_USER}>`,
    to: data.email,
    subject: `Thanks for reaching out, ${data.name}!`,
    html: `
      <div style="font-family:'Segoe UI',sans-serif;max-width:600px;margin:0 auto;background:#0d0d0c;color:#f0ebe0;padding:40px;border-radius:16px;">
        <h1 style="color:#c9a96e;">Hey ${data.name}!</h1>
        <p style="line-height:1.8;color:#a89f8f;">
          Thanks for reaching out — I received your message and will get back to you as soon as possible.
        </p>
        <p style="line-height:1.8;color:#a89f8f;">
          In the meantime, feel free to explore my portfolio or connect with me on LinkedIn or GitHub.
        </p>
        <hr style="border:none;border-top:1px solid #2a2a28;margin:1.5rem 0;" />
        <p style="color:#7a7468;font-size:0.85rem;">— Radhika Chhangani</p>
        <p style="color:#7a7468;font-size:0.8rem;">Computer Science Student • General Secretary • Tech Committee Head</p>
      </div>
    `,
  };

  await transporter.sendMail(ownerMail);
  await transporter.sendMail(autoReply);
}

// ── ROUTES ───────────────────────────────────────────────────

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Contact form submission
app.post("/api/contact", contactLimiter, async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    // Validation
    const errors = [];
    if (!name || name.trim().length < 2) errors.push("Name must be at least 2 characters.");
    if (!email || !/^\S+@\S+\.\S+$/.test(email)) errors.push("Please provide a valid email.");
    if (!subject || subject.trim().length < 3) errors.push("Subject must be at least 3 characters.");
    if (!message || message.trim().length < 10) errors.push("Message must be at least 10 characters.");
    if (message && message.length > 2000) errors.push("Message too long (max 2000 chars).");

    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors.join(" ") });
    }

    // Save to MongoDB
    const contact = new Contact({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject.trim(),
      message: message.trim(),
      ip: req.ip,
    });
    await contact.save();

    // Send email notifications (non-blocking for response)
    sendEmailNotification({ name, email, subject, message }).catch((err) =>
      console.error("Email send error:", err.message)
    );

    res.status(201).json({
      success: true,
      message: "Message received! I'll get back to you soon.",
    });

  } catch (err) {
    console.error("Contact route error:", err);
    if (err.name === "ValidationError") {
      const msgs = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ success: false, message: msgs.join(" ") });
    }
    res.status(500).json({ success: false, message: "Server error. Please try again later." });
  }
});

// Get all messages (admin endpoint — protect with auth in production)
app.get("/api/messages", async (req, res) => {
  try {
    const messages = await Contact.find().sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, count: messages.length, messages });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error." });
  }
});

// Serve frontend for all other routes
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── START ────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Server running at http://localhost:${PORT}`);
  console.log(`📦 MongoDB: ${MONGO_URI}`);
  console.log(`📧 Email: ${process.env.EMAIL_USER || "not configured"}\n`);
});
