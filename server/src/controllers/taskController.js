import Task from "../models/Task.js";

// The task details that are sent to the user
export function publicTask(task) {
  const { _id, username, checkId, title, detail, current, target, pointsAvailable, status, completedAt } = task;
  return { id: _id, username, checkId, title, detail, current, target, pointsAvailable, status, completedAt };
}

export async function listTasks(req, res) {
  const { _id: user, githubUsername: username } = req.user;
  if (!username) return res.json({ tasks: [] });

  const [open, completed] = await Promise.all([
    Task.find({ user, username, status: "open" }).sort({ pointsAvailable: -1, checkId: 1 }).lean(),
    Task.find({ user, username, status: "completed" }).sort({ completedAt: -1, checkId: 1 }).lean(),
  ]);
  res.json({ tasks: [...open, ...completed].map(publicTask) });
}
