import { initializeApp } from 'firebase/app';
import { collection, deleteDoc, doc, getDocs, getFirestore, setDoc } from "firebase/firestore";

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

type IntakeItem = {
  id: string;
  title: string;
  points: number;
  date?: string;
};

async function registerIntake(intakeData: IntakeData): Promise<void> {
  // Add to the default collection
  await setDoc(doc(db, "intake", intakeData.name), intakeData);
}

async function getAllIntakes(): Promise<IntakeItem[]> {
  const querySnapshot = await getDocs(collection(db, "intake"));
  const intakeData: IntakeItem[] = [];
  querySnapshot.forEach((doc) => {
    const docData = doc.data();
    intakeData.push({
      id: doc.id,
      title: docData.name,
      points: docData.calorie,
      date: docData.date,
    });
  });
  return intakeData;
}

async function deleteIntake(id: string): Promise<void> {
  await deleteDoc(doc(db, 'intake', id));
}

export { app, db, deleteIntake, getAllIntakes, registerIntake };
export type { IntakeData, IntakeItem };

