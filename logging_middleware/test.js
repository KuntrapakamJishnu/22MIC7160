const Log = require("./logger");

async function test() {

    const response = await Log(
        "backend",
        "info",
        "service",
        "Scheduler service started"
    );

    console.log(response);
}

test();