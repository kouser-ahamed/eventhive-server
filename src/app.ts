import express from "express";
import routes from "./routes";
import { notFound } from "./middleware/notFound.middleware";
import { errorHandler } from "./middleware/error.middleware";

const app = express();

// Do not reveal the framework in response headers
app.disable("x-powered-by");

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ success: true, message: "EventHive server is running" });
});

app.use("/api/v1", routes);

app.use(notFound);
app.use(errorHandler);

export default app;
