import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "./firebase"; // your Firebase config

const signUpUser = async (email, password) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    console.log("Signed up and logged in as:", user.email);

    // No need to call signInWithEmailAndPassword here
  } catch (error) {
    console.error("Signup error:", error.message);
  }
};
