import express, {
  type ErrorRequestHandler,
  type RequestHandler,
} from "express";

import { bookmarksRouter, HttpError } from "./routes/bookmarks.ts";
import { ValidationError } from "./validation.ts";
import { identifyVisitor } from "./visitor.ts";

const app = express();

app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/bookmarks", identifyVisitor, bookmarksRouter);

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
  // Postgres can't store NUL characters in text or jsonb.
  if (error?.code === "22021" || error?.code === "22P05") {
    res.status(400).json({ error: "Request contains invalid characters" });
    return;
  }
  console.error(error);
  res.status(500).json({ error: "Internal server error" });
};
app.use(errorHandler);

export default app;
