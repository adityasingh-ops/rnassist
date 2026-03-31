const WebSocket = require("ws");
const http = require("http");

function getDebuggerUrl() {
  return new Promise((resolve, reject) => {
    http.get("http://localhost:8081/json/list", (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        const list = JSON.parse(data);
        if (list.length > 0) {
          resolve(list[0].webSocketDebuggerUrl);
        } else {
          console.log("No devices found. Make sure your app is running on iOS or Android, not web.");
          process.exit(1);
        }
      });
    }).on('error', () => {
      console.log("Metro is not running. Start your app first with 'npx expo start' or 'npx react-native start'");
      process.exit(1);
    });
  });
}
const MAX_ENTRY = 20;

const logs = [];
const error = [];
const network = [];

async function connectMetro() {
  const url = await getDebuggerUrl();

  const ws = new WebSocket(url);

  ws.on("open", () => {
    ws.send(
      JSON.stringify({
        id: 1,
        method: "Runtime.enable",
        params: {},
      }),
    );
    ws.send(
      JSON.stringify({
        id: 3,
        method: "Debugger.enable",
        params: {},
      }),
    );
    ws.send(
      JSON.stringify({
        id: 5,
        method: "Console.enable",
        params: {},
      }),
    );
    ws.send(
      JSON.stringify({
        id: 4,
        method: "Network.enable",
        params: {},
      }),
    );

    // keep alive — ping every 3 seconds
    setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            id: 99,
            method: "Runtime.evaluate",
            params: { expression: "1+1" },
          }),
        );
      }
    }, 3000);
  });
  ws.on("message", (data) => {
    const msg = JSON.parse(data);
    if (msg.method === "Network.requestWillBeSent") {
      network.push(msg.params);
      if (network.length > MAX_ENTRY) {
        network.shift();
      }
    }
    if (msg.method === "Runtime.exceptionThrown") {
      error.push(msg.params);
      if (error.length > MAX_ENTRY) {
        error.shift();
      }
    }
    if (msg.method === "Runtime.consoleAPICalled") {
      if (
        msg.params.type === "error" ||
        msg.params.args[0]?.subtype === "error"
      ) {
        error.push(msg.params);
        if (error.length > MAX_ENTRY) {
          error.shift();
        }
      } else {
        logs.push(msg.params);
        if (logs.length > MAX_ENTRY) {
          logs.shift();
        }
      }
    }
  });

  ws.on("close", () => console.log("closed"));
  ws.on("error", (err) => console.log("error:", err.message));

  process.stdin.resume();
}
function getMetrics() {
  return { logs, error, network };
}

module.exports = { getMetrics, connectMetro };
