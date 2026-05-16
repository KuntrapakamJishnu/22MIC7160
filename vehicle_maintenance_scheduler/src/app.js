const path = require("path");
const fs = require("fs");

// Load logging_middleware .env FIRST
const envPath = path.resolve(__dirname, "../../logging_middleware/.env");
if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    content.split("\n").forEach(line => {
        const [k, ...v] = line.trim().split("=");
        if (k && !k.startsWith("#")) process.env[k.trim()] = v.join("=");
    });
}

// Then load scheduler .env
require("dotenv").config();

const express = require("express");
const schedulerRoutes = require("./routes/schedulerRoutes");

const app = express();
app.use(express.json());

app.use("/api", schedulerRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
