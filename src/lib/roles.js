// Role helpers. "supervisor" is above "admin" and gets every admin ability.
export const isSupervisor = (role) => role === "supervisor";
export const isAdminLike = (role) => role === "admin" || role === "supervisor";

// Badge tone for a manager/operator role
export const roleBadge = (role) =>
  role === "supervisor"
    ? "badge-red"
    : role === "admin"
      ? "badge-plum"
      : role === "manager"
        ? "badge-gold"
        : "badge-gray";
