// ============================================================
//  firebase/config.js — YOUR Firebase credentials go here
//  Get this from: Firebase Console → Project Settings → Your Apps
// ============================================================

const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId:             "YOUR_APP_ID"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Global Firebase service references used by utils.js, student.js, admin.js
const auth    = firebase.auth();
const db      = firebase.firestore();
const storage = firebase.storage();
