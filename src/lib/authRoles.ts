export type UserRole = "buyer" | "wholesaler";

export type AuthAction = "login" | "signup" | "reset" | "profile";

export function isUserRole(value: unknown): value is UserRole {
  return value === "buyer" || value === "wholesaler";
}

export function getRoleHomePath(role: UserRole): string {
  return role === "wholesaler" ? "/wholesaler" : "/products";
}

export function getFirebaseAuthErrorMessage(
  error: unknown,
  action: AuthAction,
): string {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-login-credentials":
      return "The email or password is incorrect. Please try again.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Please log in instead.";
    case "auth/weak-password":
      return "Please choose a stronger password with at least 6 characters.";
    case "auth/invalid-email":
    case "auth/missing-email":
      return "Please enter a valid email address.";
    case "auth/network-request-failed":
      return "Connection problem. Check your internet and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a little while and try again.";
    case "auth/user-disabled":
      return "This account is currently disabled. Please contact the site owner.";
    case "auth/operation-not-allowed":
      return "Email and password sign-in is not enabled for this Firebase project.";
    case "permission-denied":
    case "firestore/permission-denied":
      return action === "signup"
        ? "Your account was created, but its profile could not be saved. The Firestore rules may need to be published by the owner."
        : "Your account details could not be checked. Please try again later.";
    default:
      if (action === "reset") {
        return "We could not send the reset email. Check your connection and try again.";
      }
      if (action === "profile") {
        return "We could not verify your account role. Please try again later.";
      }
      return "Something went wrong. Please try again.";
  }
}