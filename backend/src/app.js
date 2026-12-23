const express = require("express");
const app = express();

const cors = require("cors");
const authRouter = require("./routes/auth.routes");
const userRouter = require("./routes/user.routes");
const conversationRouter = require("./routes/coversation.routes");
const messageRouter = require("./routes/message.routes");
const taskRouter = require("./routes/task.routes");
const cookieParser = require("cookie-parser");
// cors : frontend and backend different localhost : helps front access backend
app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true, //include credentials, such as cookies.
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser()); //reads cookies sent by the browser and makes them available to your backend.

app.use("/auth", authRouter);
app.use("/users", userRouter);
app.use("/conversations", conversationRouter);
app.use("/messages", messageRouter);
app.use("/tasks", taskRouter);

app.get("/", (req, res) => {
  res.send("Working App");
});
module.exports = app;
