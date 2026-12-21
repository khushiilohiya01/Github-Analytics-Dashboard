import { scanProfile } from "../services/profileScan.js";

export async function getProfile(req, res) {
  res.json(await scanProfile(req.params.username));
}
