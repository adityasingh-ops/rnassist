// const express = require("express");

// const app = express();

// const PORT = 3001;
// const SNAPSHOT = 20;
// const snapshot = [];

// app.use(express.json());

// app.get("/health", (req, res) => {
//   res.json({ status: "ok" });
// });
// app.post("/metrics", (req, res) => {
//   const body = req.body;
//   snapshot.push(body);
//   if (snapshot.length > SNAPSHOT) {
//     snapshot.shift();
//   }
//   console.log(body);
//   res.json({
//     status: "ok",
//     data: body,
//   });
// });
// app.listen(PORT, () => console.log("server is running on the port:", PORT));

// function getMetrics() {
//   return snapshot;
// }
// module.exports = { getMetrics };
