"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
    equalTo,
    onValue,
    orderByChild,
    query,
    ref,
    update,
} from "firebase/database";
import { auth, db } from "@/app/firebase";
import StudentDashboard from "@/components/student-dashboard";
import { PortalError, PortalLoading } from "@/components/portal-state";
import {
    getAccessibleCourses,
    normalizeStudentStatus,
    STUDENT_STATUS,
} from "@/lib/portal-status";

const editableFields = [
    "firstName",
    "lastName",
    "childEmail",
    "childPhone",
    "parentEmail",
    "parentPhone",
    "scoala",
    "clasa",
];

export default function StudentPortalClient() {
    const router = useRouter();
    const pathname = usePathname();

    const [authUser, setAuthUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [courseRecords, setCourseRecords] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let unsubscribeProfile = () => {};

        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            unsubscribeProfile();

            if (!currentUser) {
                setAuthUser(null);
                setProfile(null);
                setLoading(false);
                router.replace("/autentificare");
                return;
            }

            setAuthUser(currentUser);
            setLoading(true);
            setError("");

            unsubscribeProfile = onValue(
                ref(db, `users/${currentUser.uid}`),
                (snapshot) => {
                    const nextProfile = snapshot.exists()
                        ? snapshot.val()
                        : null;

                    if (!nextProfile || nextProfile.setup !== true) {
                        setProfile(null);
                        setLoading(false);
                        router.replace("/setup");
                        return;
                    }

                    const nextStatus = normalizeStudentStatus(
                        nextProfile.status
                    );

                    if (
                        nextStatus === STUDENT_STATUS.ACTIVE &&
                        pathname !== "/platforma"
                    ) {
                        router.replace("/platforma");
                        return;
                    }

                    if (
                        nextStatus === STUDENT_STATUS.APPLIED &&
                        pathname !== "/inscriere-trimisa"
                    ) {
                        router.replace("/inscriere-trimisa");
                        return;
                    }

                    if (
                        nextStatus === STUDENT_STATUS.INACTIVE &&
                        pathname !== "/platforma"
                    ) {
                        router.replace("/platforma");
                        return;
                    }

                    setProfile(nextProfile);
                    setError("");
                    setLoading(false);
                },
                () => {
                    setError(
                        "Verifică setările Firebase și regulile de acces, apoi încearcă din nou."
                    );
                    setLoading(false);
                }
            );
        });

        return () => {
            unsubscribeAuth();
            unsubscribeProfile();
        };
    }, [pathname, router]);

    useEffect(() => {
        if (
            !authUser ||
            normalizeStudentStatus(profile?.status) !==
            STUDENT_STATUS.ACTIVE
        ) {
            setCourseRecords({});
            return undefined;
        }

        return onValue(
            query(
                ref(db, "courses"),
                orderByChild("published"),
                equalTo(true)
            ),
            (snapshot) => {
                setCourseRecords(
                    snapshot.exists() ? snapshot.val() : {}
                );
                setError("");
            },
            () => {
                setError(
                    "Nu am putut încărca lista cursurilor disponibile. Verifică conexiunea și încearcă din nou."
                );
            }
        );
    }, [authUser, profile?.status]);

    const accessibleCourses = useMemo(
        () => getAccessibleCourses(courseRecords, profile),
        [courseRecords, profile]
    );

    async function handleProfileSave(nextValues) {
        if (!authUser) {
            throw new Error("Utilizatorul nu este autentificat.");
        }

        const payload = editableFields.reduce((result, field) => {
            if (Object.hasOwn(nextValues || {}, field)) {
                result[field] = String(nextValues[field] || "").trim();
            }

            return result;
        }, {});

        if (payload.childEmail) {
            payload.childEmail = payload.childEmail.toLowerCase();
        }

        if (payload.parentEmail) {
            payload.parentEmail = payload.parentEmail.toLowerCase();
        }

        await update(ref(db, `users/${authUser.uid}`), {
            ...payload,
            updatedAt: Date.now(),
        });
    }

    async function handleReapply() {
        if (
            !authUser ||
            normalizeStudentStatus(profile?.status) !==
            STUDENT_STATUS.INACTIVE
        ) {
            throw new Error("Cererea nu poate fi retrimisă momentan.");
        }

        await update(ref(db, `users/${authUser.uid}`), {
            status: STUDENT_STATUS.APPLIED,
            updatedAt: Date.now(),
        });

        router.replace("/inscriere-trimisa");
    }

    async function handleSignOut() {
        await signOut(auth);
        router.replace("/autentificare");
    }

    if (loading) {
        return <PortalLoading />;
    }

    if (error) {
        return <PortalError message={error} />;
    }

    if (!authUser || !profile) {
        return <PortalLoading label="Se verifică datele contului..." />;
    }

    return (
        <StudentDashboard
            user={{
                ...profile,
                email: authUser.email || profile.childEmail || "",
            }}
            courses={accessibleCourses}
            onProfileSave={handleProfileSave}
            onReapply={handleReapply}
            onSignOut={handleSignOut}
        />
    );
}