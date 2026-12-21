// An error that is safe to show to the visitor. "fields" holds messages for form fields.
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}
