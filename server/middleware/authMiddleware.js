import firebase from "../config/firebaseAdmin.js";
import { demoClaims } from "../config/demo.js";
import User from "../models/User.js";
export function fail(status, message) {
  throw Object.assign(Error(message), { status });
}
export async function identity(token) {
  if (!token) fail(401, "Please sign in");
  const claims =
    demoClaims(token) ??
    (await firebase
      .verifyIdToken(token)
      .catch(() => fail(401, "Invalid or expired sign-in")));
  const user = await User.findOne({ firebaseUid: claims.uid });
  if (user?.suspended) fail(403, "Account suspended");
  return { claims, user };
}
export async function verify(req, res, next) {
  Object.assign(
    req,
    await identity(req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]),
  );
  next();
}
export function onboarded(req, res, next) {
  if (!req.user) fail(403, "Choose a role first");
  next();
}
