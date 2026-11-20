import cors from "cors";
import express, {
  type ErrorRequestHandler,
  type RequestHandler,
} from "express";

import { seedDatabase } from "./db.ts";
import { bookmarksRouter, HttpError } from "./routes/bookmarks.ts";
import { ValidationError } from "./validation.ts";

const port = Number(process.env.PORT ?? 4000);
const allowedOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const seeded = seedDatabase();
if (seeded > 0) console.log(`Seeded ${seeded} bookmarks into an empty database.`);

const app = express();

app.disable("x-powered-by");
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/bookmarks", bookmarksRouter);

const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found" });
};
app.use(notFound);

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ValidationError) {
    res.status(422).json({ error: error.message, fields: error.fields });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  if (error?.type === "entity.parse.failed") {
    res.status(400).json({ error: "Malformed JSON body" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
};
app.use(errorHandler);

app.listen(port, () => {
  console.log(`Bookmark API listening on http://localhost:${port}`);
});
