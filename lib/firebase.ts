import { initializeApp } from 'firebase/app';
import { doc, getFirestore, setDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyB6Q2cK1fFI0z2oEuMosHhK4L3y18ur6OE",
  authDomain: "drp14-2ea32.firebaseapp.com",
  projectId: "drp14-2ea32",
  storageBucket: "drp14-2ea32.firebasestorage.app",
  messagingSenderId: "718780217766",
  appId: "1:718780217766:web:d2a579dd5ae35f842b3767"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

type IntakeData = {
  date: string; // ISO date string
  name: string;
  calorie: number; // per item
};

async function registerIntake(intakeData: IntakeData) {
  // Add to the default collection
  const res = await setDoc(doc(db, "intake", intakeData.name), intakeData);
  console.log("Intake registered:", res);
}

export { registerIntake };

