import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
    getFirestore,
    collection,
    getDocs,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    setDoc,
    query,
    where,
    orderBy,
    limit,
    startAfter,
    getCountFromServer,
    Timestamp
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// Read Firebase configuration from the gitignored firebase-env.js file.
// firebase-env.js must be loaded BEFORE this module and must set window.__FIREBASE_CONFIG__
const firebaseConfig = window.__FIREBASE_CONFIG__;

if (!firebaseConfig || !firebaseConfig.apiKey) {
    const errorMsg = '❌ Firebase config not found! Create assets/js/firebase-env.js from firebase-env.example.js';
    console.error(errorMsg);
    throw new Error(errorMsg);
}

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);



// Expose to window for compatibility with existing non-module scripts
window.firebaseApp = app;
window.db = db;
window.auth = auth;

// Expose Firestore functions
window.Firestore = {
    collection,
    getDocs,
    getDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    setDoc,
    query,
    where,
    orderBy,
    limit,
    startAfter,
    getCountFromServer,
    Timestamp
};

// Expose Auth functions
window.FirebaseAuth = {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile
};
