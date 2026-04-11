import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: "interviewqa-f068f.firebaseapp.com",
  projectId: "interviewqa-f068f",
  storageBucket: "interviewqa-f068f.firebasestorage.app",
  messagingSenderId: "428395229786",
  appId: "1:428395229786:web:4e578c7ffd3959e6e81e63",
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider();

export { auth, provider };
