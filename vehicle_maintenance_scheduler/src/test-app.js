const path = require("path");
const fs = require("fs");
const express = require("express");

// Load logging middleware .env
const envPath = path.resolve(__dirname, "../../logging_middleware/.env");
if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    content.split("\n").forEach(line => {
        const [k, ...v] = line.trim().split("=");
        if (k && !k.startsWith("#")) process.env[k.trim()] = v.join("=");
    });
}

const app = express();
app.use(express.json());

// Simple endpoint
app.get("/test", (req, res) => res.json({ msg: "works" }));

// API endpoint
app.get("/api/schedule", async (req, res) => {
    console.log("API called, token exists:", !!process.env.ACCESS_TOKEN);
    
    if (!process.env.ACCESS_TOKEN) {
        return res.json({ error: "No token" });
    }
    
    res.json({ success: true, token: process.env.ACCESS_TOKEN.substring(0, 50) });
});

app.listen(3001, () => console.log("Server on 3001"));
