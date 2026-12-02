import { getIdTokenResult } from "firebase/auth";
import { get, ref } from "firebase/database";
import { db } from "@/app/firebase";

export async function userHasAdminAccess(user) {
  if (!user) return false;

  try {
    const token = await getIdTokenResult(user, true);
    if (token.claims.admin === true || token.claims.role === "admin") return true;
  } catch {}

  try {
    const snapshot = await get(ref(db, `admins/${user.uid}`));
    return snapshot.val() === true;
  } catch {
    return false;
  }
}
