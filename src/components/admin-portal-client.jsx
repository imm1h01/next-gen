"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { onValue, push, ref, remove, update } from "firebase/database";
import { auth, db } from "@/app/firebase";
import AdminDashboard from "@/components/admin-dashboard";
import { PortalError, PortalLoading } from "@/components/portal-state";
import { userHasAdminAccess } from "@/lib/portal-access";
import { sortStudents, STUDENT_STATUS } from "@/lib/portal-status";

const allowedStatuses = new Set(Object.values(STUDENT_STATUS));
const allowedSubjects = new Set(["general", "matematica", "fizica", "astronomie"]);
const allowedPlans = new Set(["TOȚI", "FOCUS", "ELITE"]);

function cleanCourse(course) {
  const subject = String(course?.subject || "general").toLowerCase();
  const planValue = course?.plan ?? course?.accessPlan ?? "TOȚI";
  const plan = String(planValue).toUpperCase() === "ALL" ? "TOȚI" : String(planValue).toUpperCase();

  return {
    title: String(course?.title || "").trim(),
    description: String(course?.description || "").trim(),
    subject: allowedSubjects.has(subject) ? subject : "general",
    plan: allowedPlans.has(plan) ? plan : "TOȚI",
    resourceUrl: String(course?.resourceUrl || "").trim(),
    resourceLabel: String(course?.resourceLabel || "Deschide materialul").trim(),
    published: course?.published !== false,
  };
}

export default function AdminPortalClient() {
  const router = useRouter();
  const [users, setUsers] = useState({});
  const [courses, setCourses] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let unsubscribeUsers = () => {};
    let unsubscribeCourses = () => {};
    let cancelled = false;

    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      unsubscribeUsers();
      unsubscribeCourses();

      if (!currentUser) {
        router.replace("/autentificare");
        return;
      }

      setLoading(true);

      const hasAccess = await userHasAdminAccess(currentUser);

      if (cancelled) {
        return;
      }

      if (!hasAccess) {
        router.replace("/platforma");
        return;
      }

      unsubscribeUsers = onValue(
        ref(db, "users"),
        (snapshot) => {
          setUsers(snapshot.exists() ? snapshot.val() : {});
          setError("");
          setLoading(false);
        },
        () => {
          setError("Nu am putut încărca elevii. Verifică regulile Firebase pentru accesul administratorilor.");
          setLoading(false);
        }
      );

      unsubscribeCourses = onValue(
        ref(db, "courses"),
        (snapshot) => {
          setCourses(snapshot.exists() ? snapshot.val() : {});
        },
        () => {
          setError("Nu am putut încărca cursurile. Verifică regulile Firebase pentru accesul administratorilor.");
          setLoading(false);
        }
      );
    });

    return () => {
      cancelled = true;
      unsubscribeAuth();
      unsubscribeUsers();
      unsubscribeCourses();
    };
  }, [router]);

  const studentList = useMemo(() => sortStudents(users), [users]);
  const courseList = useMemo(
    () => Object.entries(courses).map(([id, course]) => ({ id, ...(course || {}) })),
    [courses]
  );

  async function handleStatusChange(uid, status) {
    if (!allowedStatuses.has(status)) {
      throw new Error("Status invalid.");
    }

    await update(ref(db, `users/${uid}`), {
      status,
      updatedAt: Date.now(),
    });
  }

  async function handleCourseSave(course) {
    const payload = cleanCourse(course);

    if (!payload.title) {
      throw new Error("Adaugă un titlu pentru curs.");
    }

    const timestamp = Date.now();

    if (course?.id) {
      await update(ref(db, `courses/${course.id}`), {
        ...payload,
        updatedAt: timestamp,
      });
      return course.id;
    }

    const nextCourse = push(ref(db, "courses"));
    await update(ref(db, `courses/${nextCourse.key}`), {
      ...payload,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    return nextCourse.key;
  }

  async function handleCourseDelete(id) {
    await remove(ref(db, `courses/${id}`));
  }

  async function handleSignOut() {
    await signOut(auth);
    router.replace("/autentificare");
  }

  if (loading) {
    return <PortalLoading label="Se verifică accesul de administrator..." />;
  }

  if (error) {
    return <PortalError message={error} />;
  }

  return (
    <AdminDashboard
      users={studentList}
      courses={courseList}
      onStatusChange={handleStatusChange}
      onCourseSave={handleCourseSave}
      onCourseDelete={handleCourseDelete}
      onSignOut={handleSignOut}
    />
  );
}
