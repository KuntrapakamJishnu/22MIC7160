const axios = require("axios");
const knapsack = require("../services/knapsackService");

async function getSchedule(req, res) {
    try {
        // Try to use pre-generated token first
        let token = process.env.ACCESS_TOKEN;
        
        // If token is invalid or not available, get a new one
        try {
            // Test the token
            await axios.get("http://4.224.186.213/evaluation-service/depots", {
                headers: { Authorization: `Bearer ${token}` }
            });
        } catch (error) {
            // Generate new token
            const authResponse = await axios.post(
                "http://4.224.186.213/evaluation-service/auth",
                {
                    email: process.env.EMAIL,
                    name: process.env.NAME,
                    rollNo: process.env.ROLL_NO,
                    accessCode: process.env.ACCESS_CODE,
                    clientID: process.env.CLIENT_ID,
                    clientSecret: process.env.CLIENT_SECRET
                }
            );
            token = authResponse.data.access_token;
        }

        const headers = {
            Authorization: `Bearer ${token}`
        };

        // Get depots and vehicles from API
        const depotResponse = await axios.get(
            "http://4.224.186.213/evaluation-service/depots",
            { headers }
        );

        const vehicleResponse = await axios.get(
            "http://4.224.186.213/evaluation-service/vehicles",
            { headers }
        );

        const depots = depotResponse.data.depots;
        const tasks = vehicleResponse.data.vehicles;

        const result = [];

        for (const depot of depots) {
            const bestSchedule = knapsack(tasks, depot.MechanicHours);

            result.push({
                depotID: depot.ID,
                mechanicHours: depot.MechanicHours,
                maxImpact: bestSchedule.maxImpact,
                selectedTasks: bestSchedule.selectedTasks
            });
        }

        res.status(200).json({
            success: true,
            data: result
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server Error",
            error: error.response?.data || error.message
        });
    }
}

module.exports = {
    getSchedule
};