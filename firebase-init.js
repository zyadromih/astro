// Firebase initialization via ES Module CDN (works directly in the browser without a bundler)
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

const firebaseConfig = {
  apiKey: "AIzaSyADs21Gz6E-CWnn5K0Yaty6Pn6HAWjPLuk",
  authDomain: "rady-7dda1.firebaseapp.com",
  databaseURL: "https://rady-7dda1-default-rtdb.firebaseio.com",
  projectId: "rady-7dda1",
  storageBucket: "rady-7dda1.firebasestorage.app",
  messagingSenderId: "973875964172",
  appId: "1:973875964172:web:fc72474c6e29f74fcfc129"
};

const app = initializeApp(firebaseConfig);
window.firebaseApp = app;

