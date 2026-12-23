import { io } from "socket.io-client";

export const socket = io("http://localhost:3000", {
  autoConnect: false, //We don't want the socket connecting before authentication is restored.
  auth: {
    token: null,
  },
});
socket.on("connect", () => {
  console.log("Socket connected:", socket.id);
});

socket.on("disconnect", (reason) => {
  console.log("Socket disconnected:", reason);
});

socket.on("connect_error", (error) => {
  console.log("Socket connection error:", error.message);
});
