const dotenvResult = require("dotenv").config();
console.log("Env path check:", dotenvResult.error || "Loaded");
console.log("Cloudinary URL exists:", Boolean(process.env.CLOUDINARY_URL));
const app = require("./app");
const http = require("http");
const { Server } = require("socket.io");
const initializeSocket = require("./socket");

// create HTTP server using app
const server = http.createServer(app);

// attaches socket.io to that http server
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    credentials: true,
  },
});

initializeSocket(io);
app.set("io", io);
//start server

server.listen(3000, () => {
  console.log("Server running on Port 3000");
});

// Backend starts: server.listen(3000) starts your HTTP server and Socket.IO server.
// Frontend connects: The React client establishes a Socket.IO connection with the backend.
// Connection established: io.on("connection") runs on the backend. A socket is created for that client.
// Communication: The client and server can exchange events over that same connection. No new HTTP request is needed for every message.
// Disconnection: socket.on("disconnect") runs only when the connection ends — for example, when the user closes the app or loses connectivity.
