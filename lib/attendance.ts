import {
  addDoc,
  collection,
  deleteDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "./firebase";

export const markAttendance =
  async (
    classId: string,
    studentId: string,
    status: "present" | "absent"
  ) => {

    try {

      // ATTENDANCE COLLECTION

      const attendanceRef =
        collection(
          db,
          "classes",
          classId,
          "students",
          studentId,
          "attendance"
        );

      // SAVE ATTENDANCE

      await addDoc(
        attendanceRef,
        {
          status,
          date:
            new Date().toISOString(),
          createdAt:
            serverTimestamp(),
        }
      );

      // GET ALL RECORDS

      const q = query(
        attendanceRef,
        orderBy(
          "createdAt",
          "desc"
        )
      );

      const snapshot =
        await getDocs(q);

      // AUTO DELETE OLD

      if (
        snapshot.docs.length > 15
      ) {

        const extraDocs =
          snapshot.docs.slice(15);

        for (const item of extraDocs) {

          await deleteDoc(
            item.ref
          );

        }
      }

      console.log(
        "Attendance Saved"
      );

    } catch (error) {

      console.log(error);

    }
};
