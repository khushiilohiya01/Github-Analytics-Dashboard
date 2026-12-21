import { HttpError } from "../utils/httpError.js";

export function notFound(req, res) {
  res.status(404).json({ error: { message: "Route not found" } });
}

// Express recognises an error handler by its four parameters
export function errorHandler(err, req, res, next) {
  // The response has already started, so let Express close the connection
  if (res.headersSent) return next(err);

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: { message: "Request body is not valid JSON" } });
  }

  const status = err.status || 500;
  // An HttpError message was written for visitors, so it is safe to show
  if (status >= 500 && !(err instanceof HttpError)) {
    // Log the details here; the visitor only gets a general message
    console.error(err);
    return res.status(status).json({ error: { message: "Something went wrong" } });
  }

  // "fields" is left out of the JSON when it is undefined
  res.status(status).json({ error: { message: err.message, fields: err.fields } });
}
