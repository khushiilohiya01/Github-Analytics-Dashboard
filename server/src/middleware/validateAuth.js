import { HttpError } from "../utils/httpError.js";

const MAX_NAME_LENGTH = 80;
const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores anything after 72 bytes

// Each check returns an error message, or undefined when the value is fine.
// The typeof tests reject objects such as {"$gt": ""}, which could change a database query.

function checkName(name) {
  if (typeof name !== "string" || !name.trim()) return "Enter your name";
  if (name.trim().length > MAX_NAME_LENGTH) return `Use at most ${MAX_NAME_LENGTH} characters`;
}

function checkEmail(email) {
  if (typeof email !== "string" || !email.trim()) return "Enter your email address";
  const trimmed = email.trim();
  if (trimmed.length > MAX_EMAIL_LENGTH || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter a valid email address";
  }
}

function checkNewPassword(password) {
  if (typeof password !== "string" || !password) return "Enter a password";
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters`;
  // Some characters, such as emoji, take up more than one byte
  if (Buffer.byteLength(password) > MAX_PASSWORD_BYTES) return "This password is too long";
}

function checkExistingPassword(password) {
  if (typeof password !== "string" || !password) return "Enter your password";
}

// Builds middleware that runs one check per field and reports every problem at once
function validate(checks) {
  return (req, res, next) => {
    const fields = {};
    for (const [field, check] of Object.entries(checks)) {
      const message = check(req.body?.[field]);
      if (message) fields[field] = message;
    }

    if (Object.keys(fields).length) {
      throw new HttpError(400, "Please check the highlighted fields", fields);
    }
    next();
  };
}

export const validateRegister = validate({
  name: checkName,
  email: checkEmail,
  password: checkNewPassword,
});

export const validateLogin = validate({
  email: checkEmail,
  password: checkExistingPassword,
});
