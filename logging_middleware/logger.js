const path = require("path");
const axios = require("axios");

let accessToken = null;

async function getToken() {
    try {
        console.log("🔑 getToken() called");
        console.log("   ACCESS_TOKEN available:", process.env.ACCESS_TOKEN ? "YES" : "NO");
        console.log("   EMAIL:", process.env.EMAIL || "UNDEFINED");
        console.log("   CLIENT_ID:", process.env.CLIENT_ID || "UNDEFINED");
        
        // Use pre-generated token from .env if available
        if (process.env.ACCESS_TOKEN) {
            accessToken = process.env.ACCESS_TOKEN;
            console.log("✅ Using pre-generated token from .env");
            return accessToken;
        }

        console.log("⚠️  No ACCESS_TOKEN, trying to authenticate...");
        
        // Otherwise, generate a new token
        const credentials = {
            email: process.env.EMAIL,
            name: process.env.NAME,
            rollNo: process.env.ROLL_NO,
            accessCode: process.env.ACCESS_CODE,
            clientID: process.env.CLIENT_ID,
            clientSecret: process.env.CLIENT_SECRET
        };

        console.log("📤 Sending auth request with:", {
            email: credentials.email ? "SET" : "EMPTY",
            name: credentials.name ? "SET" : "EMPTY",
            clientID: credentials.clientID ? "SET" : "EMPTY"
        });

        const response = await axios.post(
            "http://4.224.186.213/evaluation-service/auth",
            credentials
        );

        accessToken = response.data.access_token;
        console.log("✅ Got token from auth endpoint");
        return accessToken;
    } catch (error) {
        console.error("❌ Token Generation Error:", error.response?.data || error.message);
        throw error;
    }
}

async function Log(stack, level, packageName, message) {

    if (!accessToken) {
        await getToken();
    }

    const response = await axios.post(
        "http://4.224.186.213/evaluation-service/logs",
        {
            stack,
            level,
            package: packageName,
            message
        },
        {
            headers: {
                Authorization: `Bearer ${accessToken}`
            }
        }
    );

    return response.data;
}

module.exports = Log;
module.exports.getAuthToken = getToken;