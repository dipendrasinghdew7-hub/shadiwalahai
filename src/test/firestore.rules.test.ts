import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

const PROJECT_ID = "demo-shadiwala";
const USER_ID = "seller-user-123";
const OTHER_USER_ID = "other-user-456";
const EMAIL = "seller@example.com";
const OTHER_EMAIL = "other@example.com";

let testEnv: RulesTestEnvironment;

const ownerContext = () =>
  testEnv.authenticatedContext(USER_ID, { email: EMAIL });
const otherContext = () =>
  testEnv.authenticatedContext(OTHER_USER_ID, { email: OTHER_EMAIL });

const signupDocument = (overrides: Record<string, unknown> = {}) => ({
  uid: USER_ID,
  email: EMAIL,
  fullName: "Sharma Textiles",
  userType: "wholesaler",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...overrides,
});

const seedUser = async () => {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const createdAt = Timestamp.fromMillis(1_700_000_000_000);
    await setDoc(doc(context.firestore(), "users", USER_ID), {
      uid: USER_ID,
      email: EMAIL,
      fullName: "Sharma Textiles",
      userType: "wholesaler",
      createdAt,
      updatedAt: createdAt,
    });
  });
};

// The regular app test run skips this suite. Use `bun run test:firestore` to
// start the local emulator and execute these assertions against firestore.rules.
describe.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)(
  "Firestore security rules",
  () => {
    beforeAll(async () => {
      testEnv = await initializeTestEnvironment({
        projectId: PROJECT_ID,
        firestore: {
          rules: readFileSync("firestore.rules", "utf8"),
        },
      });
    });

    beforeEach(async () => {
      await testEnv.clearFirestore();
    });

    afterAll(async () => {
      await testEnv.cleanup();
    });

    it("denies unauthenticated reads and writes", async () => {
      const firestore = testEnv.unauthenticatedContext().firestore();
      const userRef = doc(firestore, "users", USER_ID);

      await assertFails(getDoc(userRef));
      await assertFails(setDoc(userRef, signupDocument()));
    });

    it("allows the exact signup document for its owner", async () => {
      const firestore = ownerContext().firestore();

      await assertSucceeds(
        setDoc(doc(firestore, "users", USER_ID), signupDocument()),
      );
    });

    it("allows only the owner to get their account document", async () => {
      await seedUser();

      await assertSucceeds(
        getDoc(doc(ownerContext().firestore(), "users", USER_ID)),
      );
      await assertFails(
        getDoc(doc(otherContext().firestore(), "users", USER_ID)),
      );
    });

    it("denies collection listing even for an authenticated user", async () => {
      await seedUser();

      await assertFails(getDocs(collection(ownerContext().firestore(), "users")));
    });

    it("denies writes to another user's document", async () => {
      const firestore = otherContext().firestore();

      await assertFails(
        setDoc(doc(firestore, "users", USER_ID), {
          ...signupDocument(),
          email: OTHER_EMAIL,
        }),
      );
    });

    it("rejects a mismatched uid or email", async () => {
      const firestore = ownerContext().firestore();
      const userRef = doc(firestore, "users", USER_ID);

      await assertFails(
        setDoc(userRef, signupDocument({ uid: OTHER_USER_ID })),
      );
      await assertFails(
        setDoc(userRef, signupDocument({ email: "forged@example.com" })),
      );
    });

    it("rejects self-assigned privileges and unexpected fields", async () => {
      const firestore = ownerContext().firestore();
      const userRef = doc(firestore, "users", USER_ID);

      await assertFails(
        setDoc(userRef, signupDocument({ userType: "admin" })),
      );
      await assertFails(setDoc(userRef, signupDocument({ admin: true })));

      await seedUser();
      await assertFails(
        updateDoc(userRef, { admin: true, updatedAt: serverTimestamp() }),
      );
    });

    it("rejects an empty full name", async () => {
      const firestore = ownerContext().firestore();

      await assertFails(
        setDoc(
          doc(firestore, "users", USER_ID),
          signupDocument({ fullName: "" }),
        ),
      );
    });

    it("allows an owner update while preserving createdAt", async () => {
      await seedUser();
      const firestore = ownerContext().firestore();
      const userRef = doc(firestore, "users", USER_ID);

      await assertSucceeds(
        updateDoc(userRef, {
          fullName: "Sharma Wedding Wholesale",
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("rejects changing createdAt", async () => {
      await seedUser();
      const firestore = ownerContext().firestore();

      await assertFails(
        updateDoc(doc(firestore, "users", USER_ID), {
          createdAt: Timestamp.fromMillis(1),
          updatedAt: serverTimestamp(),
        }),
      );
    });

    it("denies deleting an account document", async () => {
      await seedUser();

      await assertFails(
        deleteDoc(doc(ownerContext().firestore(), "users", USER_ID)),
      );
    });

    it("denies reads and writes to unimplemented collections", async () => {
      const firestore = ownerContext().firestore();
      const paths = [
        "products/product-1",
        "publicProducts/product-1",
        "sellerProfiles/seller-1",
        "access/access-1",
      ];

      for (const path of paths) {
        await assertFails(getDoc(doc(firestore, path)));
        await assertFails(setDoc(doc(firestore, path), { name: "Denied" }));
      }
    });
  },
);
