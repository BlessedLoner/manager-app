// Role helpers. Order, top first: owner > supervisor > admin > manager > viewer.
// "owner" is the business owner (one account) and gets every supervisor ability;
// "supervisor" is above "admin" and gets every admin ability.
export const isOwner = (role) => role === "owner";
export const isSupervisor = (role) => role === "supervisor" || role === "owner";
export const isAdminLike = (role) =>
  role === "admin" || role === "supervisor" || role === "owner";

// Badge tone for a manager/operator role
export const roleBadge = (role) =>
  role === "owner"
    ? "bg-plum-900 text-gold-200 ring-1 ring-gold-400/40"
    : role === "supervisor"
      ? "badge-red"
      : role === "admin"
        ? "badge-plum"
        : role === "manager"
          ? "badge-gold"
          : "badge-gray";
