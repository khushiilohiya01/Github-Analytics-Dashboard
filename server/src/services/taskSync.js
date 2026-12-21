import Task from "../models/Task.js";
import { DUPLICATE_KEY } from "../utils/mongoErrors.js";

// Creates, reopens or updates the task in one step, so two scans at once cannot get in
// each other's way. Returns the task as it was before, or null if it is new.
async function openTask(key, changes) {
  const save = () => Task.findOneAndUpdate(key, { $set: changes }, { upsert: true, returnDocument: "before" }).lean();
  try {
    return await save();
  } catch (error) {
    // Another scan created the same task a moment ago, so this time it will be found
    if (error.code !== DUPLICATE_KEY) throw error;
    return save();
  }
}

async function syncCheck(owner, { id, passed, title, detail, current, target, pointsAvailable }, scannedAt) {
  const key = { ...owner, checkId: id };
  const details = { title, detail, current, target, pointsAvailable };

  if (passed) {
    // Only an open task matches, so a check without one changes nothing
    const completed = await Task.findOneAndUpdate(
      { ...key, status: "open" },
      { $set: { ...details, status: "completed", completedAt: scannedAt } },
      { returnDocument: "after" },
    ).lean();
    return { completed };
  }

  const changes = { ...details, status: "open", completedAt: null };
  const before = await openTask(key, changes);
  return { reopened: before?.status === "completed" ? { ...before, ...changes } : null };
}

// Makes a user's tasks match the checks of a scan. This is the only code that changes tasks.
export async function syncTasks(user, username, checks, scannedAt) {
  const results = await Promise.all(checks.map((check) => syncCheck({ user, username }, check, scannedAt)));
  return {
    completed: results.map((result) => result.completed).filter(Boolean),
    reopened: results.map((result) => result.reopened).filter(Boolean),
  };
}
