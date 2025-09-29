import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  projectId: "studio-1415977432-a655b",
  appId: "1:676682722753:web:aa4859d43e126a8fcb5340",
  storageBucket: "studio-1415977432-a655b.appspot.com",
  apiKey: "AIzaSyDOp1Zv5drBewZ9zVUUNARh89jNXs-Un0I",
  authDomain: "studio-1415977432-a655b.firebaseapp.com",
  measurementId: "",
  messagingSenderId: "676682722753"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
