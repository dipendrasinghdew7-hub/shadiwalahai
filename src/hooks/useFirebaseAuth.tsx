import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { isUserRole, type UserRole } from "@/lib/authRoles";

type ProfileStatus = "loading" | "ready" | "missing" | "error" | null;

interface FirebaseAuthContextValue {
  user: FirebaseUser | null;
  role: UserRole | null;
  loading: boolean;
  profileStatus: ProfileStatus;
  refreshProfile: (user?: FirebaseUser | null) => Promise<UserRole | null>;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue | undefined>(undefined);

export function FirebaseAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileStatus, setProfileStatus] = useState<ProfileStatus>("loading");
  const requestId = useRef(0);

  const loadProfile = useCallback(async (authenticatedUser: FirebaseUser) => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setProfileStatus("loading");

    try {
      const profile = await getDoc(doc(db, "users", authenticatedUser.uid));
      if (currentRequest !== requestId.current) return null;

      const nextRole = profile.exists() ? profile.data().userType : null;
      if (isUserRole(nextRole)) {
        setRole(nextRole);
        setProfileStatus("ready");
        return nextRole;
      }

      setRole(null);
      setProfileStatus("missing");
      return null;
    } catch {
      if (currentRequest === requestId.current) {
        setRole(null);
        setProfileStatus("error");
      }
      return null;
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(
    (requestedUser?: FirebaseUser | null) => {
      const authenticatedUser = requestedUser === undefined ? auth.currentUser : requestedUser;
      if (!authenticatedUser) {
        requestId.current += 1;
        setRole(null);
        setProfileStatus(null);
        setLoading(false);
        return Promise.resolve(null);
      }
      return loadProfile(authenticatedUser);
    },
    [loadProfile],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        setUser(nextUser);
        if (nextUser) {
          void loadProfile(nextUser);
          return;
        }

        requestId.current += 1;
        setRole(null);
        setProfileStatus(null);
        setLoading(false);
      },
      () => {
        requestId.current += 1;
        setUser(null);
        setRole(null);
        setProfileStatus("error");
        setLoading(false);
      },
    );

    return () => {
      requestId.current += 1;
      unsubscribe();
    };
  }, [loadProfile]);

  const value = useMemo(
    () => ({ user, role, loading, profileStatus, refreshProfile }),
    [user, role, loading, profileStatus, refreshProfile],
  );

  return <FirebaseAuthContext.Provider value={value}>{children}</FirebaseAuthContext.Provider>;
}

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext);
  if (!context) {
    throw new Error("useFirebaseAuth must be used within FirebaseAuthProvider");
  }
  return context;
}