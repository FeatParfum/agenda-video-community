type Account = { id: string; role: string; is_owner: number };
export function canManageAccount(actor: Account, target: Account, operation: "active" | "role" | "password"): boolean {
  if (actor.role !== "admin" || actor.id === target.id || target.is_owner === 1) return false;
  if (operation === "active") return actor.is_owner === 1 || target.role === "member";
  if (operation === "role") return actor.is_owner === 1;
  return actor.is_owner === 1 && target.role === "admin";
}

