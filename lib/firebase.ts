// lib/firebase.ts

import { initializeApp } from "firebase/app";

import {
  getAuth,
} from "firebase/auth";

import {
  getFirestore,
} from "firebase/firestore";

import {
  getStorage,
} from "firebase/storage";

// =========================
// FIREBASE CONFIG
// =========================

const firebaseConfig = {

  apiKey:
    "AIzaSyAmHi2OOGNteUXjuXO_weF8XKEa3KP7oYE",

  authDomain:
    "tuition-management-b9e2f.firebaseapp.com",

  projectId:
    "tuition-management-b9e2f",

  storageBucket:
    "tuition-management-b9e2f.appspot.com",

  messagingSenderId:
    "634395063857",

  appId:
    "1:634395063857:web:24d5e9c303845557f1c710",

  measurementId:
    "G-5SS0BVJWTK",
};

// =========================
// INITIALIZE APP
// =========================

const app =
  initializeApp(firebaseConfig);

// =========================
// EXPORTS
// =========================

export const auth =
  getAuth(app);

export const db =
  getFirestore(app);

export const storage =
  getStorage(app);

export default app;
