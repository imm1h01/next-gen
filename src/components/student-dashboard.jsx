"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
    ArrowRight,
    Atom,
    BookOpen,
    Buildings,
    Calculator,
    CheckCircle,
    Clock,
    Crown,
    EnvelopeSimple,
    GraduationCap,
    Lightning,
    Phone,
    Planet,
    PencilSimple,
    ShieldCheck,
    SignOut,
    Sparkle,
    User,
    WarningCircle,
    X,
} from "@phosphor-icons/react";
import { normalizeStudentStatus, STUDENT_STATUS } from "@/lib/portal-status";

const subjectMeta = [
    { key: "matematica", label: "Matematică", icon: Calculator },
    { key: "fizica", label: "Fizică", icon: Atom },
    { key: "astronomie", label: "Astronomie", icon: Planet },
];

function normalize(value) {
    return String(value || "")
        .trim()
        .toLocaleLowerCase("ro-RO")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]/g, "");
}

function canonicalSubject(value) {
    const normalized = normalize(value);

    if (normalized.includes("matemat")) return "matematica";
    if (normalized.includes("fiz")) return "fizica";
    if (normalized.includes("astronom") || normalized.includes("astrofiz")) return "astronomie";

    return normalized;
}

function getSelectedSubjects(subjects) {
    if (Array.isArray(subjects)) {
        return subjects
            .map(canonicalSubject)
            .filter((subject, index, values) => subjectMeta.some((item) => item.key === subject) && values.indexOf(subject) === index);
    }

    return Object.entries(subjects || {})
        .filter(([, enabled]) => Boolean(enabled))
        .map(([subject]) => canonicalSubject(subject))
        .filter((subject, index, values) => subjectMeta.some((item) => item.key === subject) && values.indexOf(subject) === index);
}

function displayNameFor(user) {
    const fullName = [user?.firstName, user?.lastName]
        .filter(Boolean)
        .join(" ")
        .trim();

    return fullName || user?.displayName || "elevule";
}

function getCourseProgress(course) {
    const direct = Number(course?.progress);
    if (Number.isFinite(direct)) return Math.max(0, Math.min(100, Math.round(direct)));

    const completed = Number(course?.completedLessons || course?.completed || 0);
    const total = Number(course?.totalLessons || course?.lessons || 0);
    if (total > 0) return Math.max(0, Math.min(100, Math.round((completed / total) * 100)));

    return 0;
}

function subjectForCourse(course) {
    const key = canonicalSubject(course?.subject || course?.category || course?.discipline);
    return subjectMeta.find((item) => item.key === key);
}

function StatusBadge({ status }) {
    const normalized = normalizeStudentStatus(status);
    const isActive = normalized === STUDENT_STATUS.ACTIVE;
    const isInactive = normalized === STUDENT_STATUS.INACTIVE;
    const Icon = isActive ? CheckCircle : isInactive ? WarningCircle : Clock;
    const label = isActive ? "Cont activ" : isInactive ? "Cont inactiv" : "Cerere în analiză";

    return (
        <span className={`student-status-badge student-status-badge--${normalized}`}>
      <Icon size={17} weight="fill" aria-hidden="true" />
            {label}
    </span>
    );
}

function BrandLockup() {
    return (
        <div className="student-brand">
            <Image
                className="student-brand__logo"
                src="/brand/logo.png"
                alt="NEXT GEN Science Club"
                width={48}
                height={48}
            />
            <span className="student-brand__copy">
        <strong>NEXT GEN</strong>
        <small>SCIENCE CLUB</small>
      </span>
        </div>
    );
}

function SubjectPills({ subjects }) {
    if (!subjects.length) {
        return <span className="student-subjects__empty">Încă nu ai ales materii.</span>;
    }

    return (
        <div className="student-subjects" aria-label="Materii selectate">
            {subjects.map((subject) => {
                const item = subjectMeta.find((meta) => meta.key === subject);
                const Icon = item?.icon || BookOpen;

                return (
                    <span className="student-subjects__pill" key={subject}>
            <Icon size={16} weight="duotone" aria-hidden="true" />
                        {item?.label || subject}
          </span>
                );
            })}
        </div>
    );
}

function AppliedState({ user, wasReapplied = false, onSignOut }) {
    const subjects = getSelectedSubjects(user?.subjects);

    return (
        <main className="student-dashboard student-dashboard--status">
            <span className="student-dashboard__orb student-dashboard__orb--one" aria-hidden="true" />
            <span className="student-dashboard__orb student-dashboard__orb--two" aria-hidden="true" />
            <section className="student-status-card" aria-labelledby="student-applied-title">
                <BrandLockup />
                <span className="student-status-card__icon student-status-card__icon--applied" aria-hidden="true">
          <CheckCircle size={42} weight="fill" />
        </span>
                <p className="student-status-card__eyebrow">{wasReapplied ? "Cerere retrimisă" : "Cerere trimisă"}</p>
                <h1 id="student-applied-title">Cererea ta este în drum spre echipa noastră.</h1>
                <p className="student-status-card__description">
                    Îți mulțumim pentru încredere, {displayNameFor(user)}. Un mentor va analiza cererea ta și te va contacta pentru următorii pași.
                </p>
                <dl className="student-status-card__summary">
                    <div>
                        <dt>Program ales</dt>
                        <dd>{user?.plan || "În curs de stabilire"}</dd>
                    </div>
                    <div>
                        <dt>Materii</dt>
                        <dd><SubjectPills subjects={subjects} /></dd>
                    </div>
                </dl>
                <p className="student-status-card__note">
                    <Sparkle size={16} weight="fill" aria-hidden="true" />
                    Vei primi confirmarea pe adresa de e-mail a contului tău.
                </p>
                <div className="admin-dashboard__header-actions">
                    {onSignOut && (
                        <button type="button" className="admin-dashboard__sign-out" onClick={onSignOut}>
                            <SignOut size={18} weight="bold" aria-hidden="true" />
                            <span>Deconectare</span>
                        </button>
                    )}
                </div>
            </section>
        </main>
    );
}

function InactiveState({ user, onReapply, onSignOut }) {
    const [pending, setPending] = useState(false);
    const [notice, setNotice] = useState("");
    const [wasReapplied, setWasReapplied] = useState(false);

    async function handleReapply() {
        if (pending) return;

        if (typeof onReapply !== "function") {
            setNotice("Cererea nu poate fi retrimisă momentan. Încearcă din nou mai târziu.");
            return;
        }

        try {
            setPending(true);
            setNotice("");
            await onReapply();
            setWasReapplied(true);
        } catch {
            setNotice("Nu am putut trimite cererea. Verifică conexiunea și încearcă din nou.");
        } finally {
            setPending(false);
        }
    }

    return (
        <>
            <style>{`
                .student-inactive-page,
                .student-inactive-page * {
                    box-sizing: border-box;
                }

                .student-inactive-page {
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 100svh;
                    padding: 64px 24px;
                    overflow: hidden;
                    isolation: isolate;
                    background: #f8f7f2;
                    font-family: var(--sans, "DM Sans", sans-serif);
                }

                .student-inactive-page__blob {
                    position: absolute;
                    z-index: 0;
                    border-radius: 999px;
                    filter: blur(70px);
                    pointer-events: none;
                }

                .student-inactive-page__blob--violet {
                    top: -120px;
                    left: -100px;
                    width: 380px;
                    height: 380px;
                    background: #dab2ff;
                    opacity: 0.35;
                }

                .student-inactive-page__blob--coral {
                    right: -100px;
                    bottom: -100px;
                    width: 320px;
                    height: 320px;
                    background: #ee5968;
                    opacity: 0.18;
                }

                .student-inactive-page__blob--teal {
                    top: -60px;
                    right: 8%;
                    width: 220px;
                    height: 220px;
                    background: #4ad5e8;
                    opacity: 0.16;
                }

                .student-inactive-card {
                    position: relative;
                    z-index: 1;
                    width: min(100%, 680px);
                    padding: 64px 56px;
                    overflow: hidden;
                    border: 1px solid rgb(255 255 255 / 68%);
                    border-radius: 24px;
                    color: #fff;
                    background:
                        radial-gradient(circle at 80% 15%, rgb(247 136 210 / 74%), transparent 27%),
                        linear-gradient(145deg, #190922 0%, #531293 100%);
                    box-shadow: 0 22px 65px rgb(25 9 34 / 15%);
                    text-align: center;
                }

                .student-inactive-card::after {
                    position: absolute;
                    right: -17%;
                    bottom: -23%;
                    width: 250px;
                    aspect-ratio: 1;
                    border: 1px solid rgb(255 255 255 / 25%);
                    border-radius: 50%;
                    content: "";
                    pointer-events: none;
                }

                .student-inactive-card__badge {
                    position: relative;
                    z-index: 1;
                    display: grid;
                    place-items: center;
                    width: 76px;
                    height: 76px;
                    margin: 0 auto 22px;
                    border-radius: 999px;
                    color: #190922;
                    background: #f788d2;
                    animation: student-inactive-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
                }

                .student-inactive-card__eyebrow {
                    position: relative;
                    z-index: 1;
                    margin: 0 0 14px;
                    color: #dab2ff;
                    font-size: 0.78rem;
                    font-weight: 700;
                    letter-spacing: 0.14em;
                    text-transform: uppercase;
                }

                .student-inactive-card__title {
                    position: relative;
                    z-index: 1;
                    margin: 0;
                    color: #fff;
                    font-family: var(--display, Georgia, serif);
                    font-size: clamp(1.9rem, 3.4vw, 2.75rem);
                    font-weight: 600;
                    line-height: 1.12;
                    letter-spacing: -0.02em;
                }

                .student-inactive-card__highlight {
                    color: #f788d2;
                    font-style: italic;
                }

                .student-inactive-card__description {
                    position: relative;
                    z-index: 1;
                    max-width: 500px;
                    margin: 20px auto 0;
                    color: rgb(248 247 242 / 82%);
                    font-size: 1rem;
                    line-height: 1.7;
                }

                .student-inactive-card__actions {
                    position: relative;
                    z-index: 1;
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    justify-content: center;
                    gap: 12px;
                    margin-top: 30px;
                }

                .student-inactive-card__button {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 9px;
                    min-height: 48px;
                    padding: 0 22px;
                    border: 1px solid transparent;
                    border-radius: 12px;
                    color: #190922;
                    background: #fff;
                    box-shadow:
                        0 1px 1px -0.5px rgb(25 9 34 / 16%),
                        0 3px 3px -1.5px rgb(25 9 34 / 16%),
                        0 6px 6px -3px rgb(25 9 34 / 12%);
                    font: inherit;
                    font-size: 0.92rem;
                    font-weight: 700;
                    letter-spacing: -0.011em;
                    cursor: pointer;
                    transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease;
                }

                .student-inactive-card__button:hover:not(:disabled) {
                    transform: translateY(-1px);
                    background: #f3e8ff;
                }

                .student-inactive-card__button:disabled {
                    opacity: 0.68;
                    cursor: wait;
                }

                .student-inactive-card__button:focus-visible,
                .student-inactive-card__signout:focus-visible {
                    outline: 3px solid rgb(247 136 210 / 65%);
                    outline-offset: 4px;
                }

                .student-inactive-card__notice {
                    position: relative;
                    z-index: 1;
                    min-height: 16px;
                    margin: 10px 0 0;
                    color: #ffc0ce;
                    font-size: 0.8rem;
                    line-height: 1.5;
                }

                .student-inactive-card__footer {
                    position: relative;
                    z-index: 1;
                    display: flex;
                    justify-content: center;
                    margin-top: 12px;
                }

                .student-inactive-card__signout {
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    gap: 9px;
                    min-height: 44px;
                    padding: 0 17px;
                    border: 1px solid rgb(255 255 255 / 30%);
                    border-radius: 12px;
                    color: #fff;
                    background: rgb(255 255 255 / 10%);
                    font: inherit;
                    font-size: 0.85rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: transform 0.15s ease, background 0.15s ease;
                }

                .student-inactive-card__signout:hover {
                    transform: translateY(-1px);
                    background: rgb(255 255 255 / 18%);
                }

                .student-inactive-page__success.student-dashboard--status {
                    position: relative;
                    display: grid;
                    min-height: 100svh;
                    padding: 64px 24px;
                    place-items: center;
                    overflow: hidden;
                    background: #f8f7f2;
                }

                .student-inactive-page__success .student-dashboard__orb {
                    position: absolute;
                    z-index: 0;
                    width: 380px;
                    height: 380px;
                    border-radius: 999px;
                    filter: blur(70px);
                    pointer-events: none;
                }

                .student-inactive-page__success .student-dashboard__orb--one {
                    top: -120px;
                    left: -100px;
                    background: #dab2ff;
                    opacity: 0.35;
                }

                .student-inactive-page__success .student-dashboard__orb--two {
                    right: -100px;
                    bottom: -100px;
                    background: #ee5968;
                    opacity: 0.18;
                }

                .student-inactive-page__success .student-status-card {
                    position: relative;
                    z-index: 1;
                    width: min(100%, 680px);
                    padding: 64px 56px;
                    overflow: hidden;
                    border: 1px solid rgb(255 255 255 / 68%);
                    border-radius: 24px;
                    color: #fff;
                    background:
                        radial-gradient(circle at 80% 15%, rgb(247 136 210 / 74%), transparent 27%),
                        linear-gradient(145deg, #190922 0%, #531293 100%);
                    box-shadow: 0 22px 65px rgb(25 9 34 / 15%);
                    text-align: center;
                }

                .student-inactive-page__success .student-status-card::after {
                    position: absolute;
                    right: -17%;
                    bottom: -23%;
                    width: 250px;
                    aspect-ratio: 1;
                    border: 1px solid rgb(255 255 255 / 25%);
                    border-radius: 50%;
                    content: "";
                    pointer-events: none;
                }

                .student-inactive-page__success .student-status-card .student-brand {
                    display: none;
                }

                .student-inactive-page__success .student-status-card__icon {
                    position: relative;
                    z-index: 1;
                    display: grid;
                    place-items: center;
                    width: 76px;
                    height: 76px;
                    margin: 0 auto 22px;
                    border-radius: 999px;
                    color: #190922;
                    background: #f788d2;
                }

                .student-inactive-page__success .student-status-card__eyebrow {
                    position: relative;
                    z-index: 1;
                    margin: 0 0 14px;
                    color: #dab2ff;
                    font-size: 0.78rem;
                    letter-spacing: 0.14em;
                }

                .student-inactive-page__success .student-status-card h1 {
                    position: relative;
                    z-index: 1;
                    color: #fff;
                    font-size: clamp(1.9rem, 3.4vw, 2.75rem);
                    line-height: 1.12;
                    letter-spacing: -0.02em;
                }

                .student-inactive-page__success .student-status-card__description {
                    position: relative;
                    z-index: 1;
                    max-width: 500px;
                    margin: 20px auto 0;
                    color: rgb(248 247 242 / 82%);
                    font-size: 1rem;
                    line-height: 1.7;
                }

                .student-inactive-page__success .student-status-card__summary {
                    position: relative;
                    z-index: 1;
                    margin-top: 24px;
                }

                .student-inactive-page__success .student-status-card__summary > div {
                    border-color: rgb(255 255 255 / 24%);
                    background: rgb(255 255 255 / 10%);
                }

                .student-inactive-page__success .student-status-card__summary dt {
                    color: #dab2ff;
                }

                .student-inactive-page__success .student-status-card__summary dd {
                    color: #fff;
                }

                .student-inactive-page__success .student-status-card__note {
                    position: relative;
                    z-index: 1;
                    color: rgb(248 247 242 / 82%);
                }

                .student-inactive-page__success .student-status-card__note svg {
                    color: #f788d2;
                }

                .student-inactive-page__success .admin-dashboard__sign-out {
                    color: #fff;
                    border-color: rgb(255 255 255 / 30%);
                    background: rgb(255 255 255 / 10%);
                    box-shadow: none;
                }

                .student-inactive-page__success .admin-dashboard__sign-out:hover {
                    color: #190922;
                    border-color: #fff;
                    background: #fff;
                    box-shadow: 0 8px 22px rgb(25 9 34 / 18%);
                }

                @keyframes student-inactive-pop {
                    from {
                        opacity: 0;
                        transform: scale(0.7);
                    }
                    to {
                        opacity: 1;
                        transform: scale(1);
                    }
                }

                @media (max-width: 640px) {
                    .student-inactive-page {
                        padding: 40px 16px;
                    }

                    .student-inactive-card {
                        padding: 48px 28px;
                    }

                    .student-inactive-card__title {
                        font-size: clamp(1.9rem, 9vw, 2.5rem);
                    }

                    .student-inactive-card__description {
                        font-size: 0.94rem;
                    }

                    .student-inactive-card__actions {
                        flex-direction: column;
                    }

                    .student-inactive-card__button {
                        width: 100%;
                    }

                    .student-inactive-page__success.student-dashboard--status {
                        padding: 40px 16px;
                    }

                    .student-inactive-page__success .student-status-card {
                        padding: 48px 24px;
                    }

                    .student-inactive-page__success .student-status-card h1 {
                        font-size: clamp(1.9rem, 9vw, 2.5rem);
                    }

                    .student-inactive-page__success .student-status-card__summary {
                        grid-template-columns: 1fr;
                    }
                }

                @media (prefers-reduced-motion: reduce) {
                    .student-inactive-card__badge,
                    .student-inactive-card__button,
                    .student-inactive-card__signout {
                        animation: none;
                        transition: none;
                    }
                }
            `}</style>

            {wasReapplied ? (
                <div className="student-inactive-page__success">
                    <AppliedState
                        user={{ ...user, status: STUDENT_STATUS.APPLIED }}
                        wasReapplied
                        onSignOut={onSignOut}
                    />
                </div>
            ) : (
                <main className="student-inactive-page">
                    <span
                        className="student-inactive-page__blob student-inactive-page__blob--violet"
                        aria-hidden="true"
                    />
                    <span
                        className="student-inactive-page__blob student-inactive-page__blob--coral"
                        aria-hidden="true"
                    />
                    <span
                        className="student-inactive-page__blob student-inactive-page__blob--teal"
                        aria-hidden="true"
                    />

                    <section
                        className="student-inactive-card"
                        aria-labelledby="student-inactive-title"
                    >
                        <span className="student-inactive-card__badge" aria-hidden="true">
                            <WarningCircle size={42} weight="fill" />
                        </span>

                        <p className="student-inactive-card__eyebrow">
                            Cont inactiv
                        </p>

                        <h1
                            id="student-inactive-title"
                            className="student-inactive-card__title"
                        >
                            Momentan, contul tău{" "}
                            <em className="student-inactive-card__highlight">
                                NEXT GEN
                            </em>{" "}
                            este inactiv.
                        </h1>

                        <p className="student-inactive-card__description">
                            Contul tău a fost dezactivat deoarece nu mai figurezi
                            ca elev activ în NEXT GEN Science Club. Dacă vrei să
                            revii, poți trimite o nouă cerere de înscriere.
                        </p>

                        <div className="student-inactive-card__actions">
                            <button
                                className="student-inactive-card__button"
                                type="button"
                                onClick={handleReapply}
                                disabled={pending}
                            >
                                <span>
                                    {pending
                                        ? "Se trimite cererea..."
                                        : "Trimite o nouă cerere"}
                                </span>
                                <ArrowRight
                                    size={18}
                                    weight="bold"
                                    aria-hidden="true"
                                />
                            </button>
                        </div>

                        <p
                            className="student-inactive-card__notice"
                            aria-live="polite"
                        >
                            {notice}
                        </p>

                        {onSignOut && (
                            <div className="student-inactive-card__footer">
                                <button
                                    type="button"
                                    className="student-inactive-card__signout"
                                    onClick={onSignOut}
                                >
                                    <SignOut
                                        size={18}
                                        weight="bold"
                                        aria-hidden="true"
                                    />
                                    <span>Deconectare</span>
                                </button>
                            </div>
                        )}
                    </section>
                </main>
            )}
        </>
    );
}

function ProfileForm({ user, onProfileSave }) {
    const [profile, setProfile] = useState(() => ({
        firstName: user?.firstName || "",
        lastName: user?.lastName || "",
        scoala: user?.scoala || user?.school || "",
        clasa: user?.clasa || user?.grade || "",
        childEmail: user?.childEmail || user?.email || "",
        childPhone: user?.childPhone || "",
        parentEmail: user?.parentEmail || "",
        parentPhone: user?.parentPhone || "",
    }));
    const [savedProfile, setSavedProfile] = useState(() => ({
        firstName: user?.firstName || "",
        lastName: user?.lastName || "",
        scoala: user?.scoala || user?.school || "",
        clasa: user?.clasa || user?.grade || "",
        childEmail: user?.childEmail || user?.email || "",
        childPhone: user?.childPhone || "",
        parentEmail: user?.parentEmail || "",
        parentPhone: user?.parentPhone || "",
    }));
    const [isEditing, setIsEditing] = useState(false);
    const [saveState, setSaveState] = useState("idle");
    const [notice, setNotice] = useState("");

    function handleChange(event) {
        const { name, value } = event.target;
        setProfile((current) => ({ ...current, [name]: value }));
    }

    function beginEditing() {
        setSaveState("idle");
        setNotice("");
        setIsEditing(true);
    }

    function cancelEditing() {
        setProfile(savedProfile);
        setIsEditing(false);
        setSaveState("idle");
        setNotice("");
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (!isEditing || saveState === "saving") return;

        if (typeof onProfileSave !== "function") {
            setNotice("Datele nu pot fi salvate momentan. Încearcă din nou mai târziu.");
            return;
        }

        if (!profile.firstName.trim() || !profile.lastName.trim()) {
            setNotice("Completează numele și prenumele.");
            return;
        }

        if (!profile.scoala.trim() || !profile.clasa.trim()) {
            setNotice("Completează școala și clasa.");
            return;
        }

        try {
            setSaveState("saving");
            setNotice("");
            const profilePayload = {
                ...profile,
                firstName: profile.firstName.trim(),
                lastName: profile.lastName.trim(),
                scoala: profile.scoala.trim(),
                clasa: profile.clasa.trim(),
                childEmail: profile.childEmail.trim().toLowerCase(),
                childPhone: profile.childPhone.trim(),
                parentEmail: profile.parentEmail.trim().toLowerCase(),
                parentPhone: profile.parentPhone.trim(),
            };
            await onProfileSave(profilePayload);
            setProfile(profilePayload);
            setSavedProfile(profilePayload);
            setSaveState("saved");
            setIsEditing(false);
            setNotice("Datele tale au fost actualizate.");
        } catch {
            setSaveState("idle");
            setNotice("Nu am putut salva datele. Verifică conexiunea și încearcă din nou.");
        }
    }

    return (
        <section className="student-profile" aria-labelledby="student-profile-title">
            <header className="student-section-heading">
        <span className="student-section-heading__icon" aria-hidden="true">
          <User size={21} weight="duotone" />
        </span>
                <div>
                    <p className="student-section-heading__eyebrow">Contul meu</p>
                    <h2 id="student-profile-title">Date personale</h2>
                </div>
            </header>
            <form className="student-profile__form" onSubmit={handleSubmit}>
                <div className="student-profile__grid">
                    <label className="student-profile__field" htmlFor="student-first-name">
                        <span>Prenume</span>
                        <span className="student-profile__input">
              <User size={18} weight="duotone" aria-hidden="true" />
              <input id="student-first-name" name="firstName" value={profile.firstName} onChange={handleChange} autoComplete="given-name" required readOnly={!isEditing} />
            </span>
                    </label>
                    <label className="student-profile__field" htmlFor="student-last-name">
                        <span>Nume</span>
                        <span className="student-profile__input">
              <User size={18} weight="duotone" aria-hidden="true" />
              <input id="student-last-name" name="lastName" value={profile.lastName} onChange={handleChange} autoComplete="family-name" required readOnly={!isEditing} />
            </span>
                    </label>
                    <label className="student-profile__field" htmlFor="student-school">
                        <span>Școală</span>
                        <span className="student-profile__input">
              <Buildings size={18} weight="duotone" aria-hidden="true" />
              <input id="student-school" name="scoala" value={profile.scoala} onChange={handleChange} autoComplete="organization" required readOnly={!isEditing} />
            </span>
                    </label>
                    <label className="student-profile__field" htmlFor="student-grade">
                        <span>Clasă</span>
                        <span className="student-profile__input">
              <GraduationCap size={18} weight="duotone" aria-hidden="true" />
              <input id="student-grade" name="clasa" value={profile.clasa} onChange={handleChange} autoComplete="off" required readOnly={!isEditing} />
            </span>
                    </label>
                    <label className="student-profile__field" htmlFor="student-email">
                        <span>E-mail elev</span>
                        <span className="student-profile__input">
              <EnvelopeSimple size={18} weight="duotone" aria-hidden="true" />
              <input id="student-email" name="childEmail" type="email" value={profile.childEmail} onChange={handleChange} autoComplete="email" required readOnly={!isEditing} />
            </span>
                    </label>
                    <label className="student-profile__field" htmlFor="student-phone">
                        <span>Telefon elev</span>
                        <span className="student-profile__input">
              <Phone size={18} weight="duotone" aria-hidden="true" />
              <input id="student-phone" name="childPhone" type="tel" value={profile.childPhone} onChange={handleChange} autoComplete="tel" required readOnly={!isEditing} />
            </span>
                    </label>
                    <label className="student-profile__field" htmlFor="student-parent-email">
                        <span>E-mail părinte</span>
                        <span className="student-profile__input">
              <EnvelopeSimple size={18} weight="duotone" aria-hidden="true" />
              <input id="student-parent-email" name="parentEmail" type="email" value={profile.parentEmail} onChange={handleChange} autoComplete="email" readOnly={!isEditing} />
            </span>
                    </label>
                    <label className="student-profile__field" htmlFor="student-parent-phone">
                        <span>Telefon părinte</span>
                        <span className="student-profile__input">
              <Phone size={18} weight="duotone" aria-hidden="true" />
              <input id="student-parent-phone" name="parentPhone" type="tel" value={profile.parentPhone} onChange={handleChange} autoComplete="tel" readOnly={!isEditing} />
            </span>
                    </label>
                </div>
                <div className="student-profile__footer">
                    {isEditing ? (
                        <>
                            <button className="student-profile__save" type="submit" disabled={saveState === "saving"}>
                                <ShieldCheck size={18} weight="bold" aria-hidden="true" />
                                {saveState === "saving" ? "Se salvează..." : "Salvează modificările"}
                            </button>
                            <button className="student-profile__cancel" type="button" onClick={cancelEditing} disabled={saveState === "saving"}>
                                <X size={17} weight="bold" aria-hidden="true" />
                                Anulează
                            </button>
                        </>
                    ) : (
                        <button className="student-profile__save" type="button" onClick={beginEditing}>
                            <PencilSimple size={17} weight="bold" aria-hidden="true" />
                            Editează datele
                        </button>
                    )}
                    <p className="student-profile__notice" aria-live="polite">{notice}</p>
                </div>
            </form>
        </section>
    );
}

function CourseCard({ course }) {
    const subject = subjectForCourse(course);
    const Icon = subject?.icon || BookOpen;
    const progress = getCourseProgress(course);
    const title = course?.title || course?.name || "Curs NEXT GEN";
    const description = course?.description || course?.summary || "Materiale și lecții pregătite pentru ritmul tău de învățare.";
    const courseLink = course?.resourceUrl || course?.href || course?.url || course?.link;

    return (
        <article className="student-course-card">
            <div className="student-course-card__topline">
                <span className="student-course-card__icon" aria-hidden="true"><Icon size={25} weight="duotone" /></span>
                <span className="student-course-card__subject">{subject?.label || course?.subject || course?.category || "Științe"}</span>
            </div>
            <h3>{title}</h3>
            <p>{description}</p>
            <div className="student-course-card__progress" aria-label={`Progres ${progress}%`}>
                <div className="student-course-card__progress-label">
                    <span>Progresul meu</span>
                    <strong>{progress}%</strong>
                </div>
                <span className="student-course-card__progress-track" aria-hidden="true">
          <span className="student-course-card__progress-value" style={{ width: `${progress}%` }} />
        </span>
            </div>
            <div className="student-course-card__footer">
                {courseLink ? (
                    <a className="student-course-card__link" href={courseLink} target="_blank" rel="noreferrer">
                        Deschide cursul
                        <ArrowRight size={17} weight="bold" aria-hidden="true" />
                    </a>
                ) : (
                    <span className="student-course-card__availability">Materiale disponibile</span>
                )}
            </div>
        </article>
    );
}

function ActiveDashboard({ user, courses, onProfileSave, onSignOut }) {
    const selectedSubjects = useMemo(() => getSelectedSubjects(user?.subjects), [user?.subjects]);
    const accessibleCourses = useMemo(
        () => (Array.isArray(courses) ? courses : []),
        [courses]
    );
    const [openedSubject, setOpenedSubject] = useState(null);
    const coursesBySubject = useMemo(() => {
        const grouped = Object.fromEntries(subjectMeta.map((subject) => [subject.key, []]));
        accessibleCourses.forEach((course) => {
            const subject = subjectForCourse(course);
            if (subject && grouped[subject.key]) grouped[subject.key].push(course);
        });
        return grouped;
    }, [accessibleCourses]);
    const activeSubject = subjectMeta.find((subject) => subject.key === openedSubject) || null;
    const activeSubjectCourses = activeSubject ? coursesBySubject[activeSubject.key] || [] : [];

    useEffect(() => {
        if (!openedSubject) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const handleKeyDown = (event) => {
            if (event.key === "Escape") setOpenedSubject(null);
        };
        window.addEventListener("keydown", handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [openedSubject]);

    return (
        <main className="student-dashboard">
            <span className="student-dashboard__orb student-dashboard__orb--one" aria-hidden="true" />
            <span className="student-dashboard__orb student-dashboard__orb--two" aria-hidden="true" />
            <div className="student-dashboard__shell">
                <header className="student-dashboard__header">
                    <BrandLockup />
                    <div className="admin-dashboard__header-actions">
                        {onSignOut && (
                            <button type="button" className="admin-dashboard__sign-out" onClick={onSignOut}>
                                <SignOut size={18} weight="bold" aria-hidden="true" />
                                <span>Deconectare</span>
                            </button>
                        )}
                    </div>
                </header>
                <section className="student-dashboard__hero" aria-labelledby="student-dashboard-title">
                    <div className="student-dashboard__hero-copy">
                        <p className="student-dashboard__eyebrow">
                            <Sparkle size={17} weight="fill" aria-hidden="true" />
                            Portalul elevului
                        </p>
                        <h1 id="student-dashboard-title">Bun venit, {displayNameFor(user)}.</h1>
                        <p>Aici îți găsești cursurile, progresul și detaliile contului tău NEXT GEN, într-un singur loc.</p>
                    </div>
                    <aside className="student-dashboard__plan" aria-label="Rezumatul programului">
            <span className="student-dashboard__plan-icon" aria-hidden="true">
              {normalize(user?.plan) === "elite" ? <Crown size={25} weight="duotone" /> : <Lightning size={25} weight="duotone" />}
            </span>
                        <div className="student-dashboard__plan-copy">
                            <span>Programul meu</span>
                            <strong>{user?.plan || "NEXT GEN"}</strong>
                        </div>
                        <SubjectPills subjects={selectedSubjects} />
                    </aside>
                </section>
                <div className="student-dashboard__content">
                    <section className="student-courses" aria-labelledby="student-courses-title">
                        <header className="student-section-heading">
                            <span className="student-section-heading__icon" aria-hidden="true"><BookOpen size={21} weight="duotone" /></span>
                            <div>
                                <p className="student-section-heading__eyebrow">Biblioteca mea</p>
                                <h2 id="student-courses-title">Cursurile tale</h2>
                            </div>
                            <span className="student-courses__count">{accessibleCourses.length} {accessibleCourses.length === 1 ? "curs" : "cursuri"}</span>
                        </header>
                        {selectedSubjects.length ? (
                            <div className="student-subject-library">
                                {selectedSubjects.map((subjectKey) => {
                                    const subject = subjectMeta.find((item) => item.key === subjectKey);
                                    if (!subject) return null;
                                    const Icon = subject.icon;
                                    const subjectCourses = coursesBySubject[subjectKey] || [];

                                    return (
                                        <button
                                            className="student-subject-card"
                                            key={subjectKey}
                                            type="button"
                                            onClick={() => setOpenedSubject(subjectKey)}
                                            aria-label={`Deschide cursurile pentru ${subject.label}`}
                                        >
                                            <span className="student-subject-card__icon" aria-hidden="true"><Icon size={29} weight="duotone" /></span>
                                            <span className="student-subject-card__copy">
                        <strong>{subject.label}</strong>
                        <small>{subjectCourses.length ? "Explorează cursurile disponibile" : "Cursurile vor apărea aici"}</small>
                      </span>
                                            <span className="student-subject-card__count">{subjectCourses.length}</span>
                                            <span className="student-subject-card__arrow" aria-hidden="true"><ArrowRight size={18} weight="bold" /></span>
                                        </button>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="student-courses__empty">
                                <BookOpen size={28} weight="duotone" aria-hidden="true" />
                                <div>
                                    <h3>Nu ai materii asociate contului.</h3>
                                    <p>Materiile tale vor apărea aici după confirmarea înscrierii.</p>
                                </div>
                            </div>
                        )}
                    </section>
                    <ProfileForm key={`${user?.uid || user?.id || user?.childEmail || "student"}-${user?.updatedAt || "current"}`} user={user} onProfileSave={onProfileSave} />
                </div>
            </div>
            {activeSubject && (
                <div
                    className="student-library-modal__backdrop"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setOpenedSubject(null);
                    }}
                >
                    <section className="student-library-modal" role="dialog" aria-modal="true" aria-labelledby="student-library-modal-title">
                        <header className="student-library-modal__header">
              <span className="student-library-modal__icon" aria-hidden="true">
                {(() => {
                    const Icon = activeSubject.icon;
                    return <Icon size={28} weight="duotone" />;
                })()}
              </span>
                            <div className="student-library-modal__heading">
                                <p className="student-section-heading__eyebrow">Biblioteca mea</p>
                                <h2 id="student-library-modal-title">{activeSubject.label}</h2>
                                <span>{activeSubjectCourses.length} {activeSubjectCourses.length === 1 ? "curs disponibil" : "cursuri disponibile"}</span>
                            </div>
                            <button className="student-library-modal__close" type="button" aria-label="Închide fereastra" onClick={() => setOpenedSubject(null)}>
                                <X size={21} weight="bold" aria-hidden="true" />
                            </button>
                        </header>
                        {activeSubjectCourses.length ? (
                            <div className="student-library-modal__courses">
                                {activeSubjectCourses.map((course, index) => (
                                    <CourseCard key={course?.id || course?.slug || `${course?.title || "course"}-${index}`} course={course} />
                                ))}
                            </div>
                        ) : (
                            <div className="student-library-modal__empty">
                                <BookOpen size={34} weight="duotone" aria-hidden="true" />
                                <h3>Se pregătesc cursurile pentru această materie.</h3>
                                <p>Materialele publicate de echipa NEXT GEN vor apărea aici.</p>
                            </div>
                        )}
                    </section>
                </div>
            )}
            <style>{`
        .student-dashboard {
          position: relative;
          min-height: 100vh;
          overflow: hidden;
          padding: 104px 20px 70px;
          color: var(--ink, #1d1d1c);
          background:
            radial-gradient(circle at 10% 0%, rgb(178 107 245 / 12%), transparent 28%),
            radial-gradient(circle at 100% 34%, rgb(247 136 210 / 10%), transparent 30%),
            var(--parchment, #f8f7f2);
        }
        .student-dashboard * { box-sizing: border-box; }
        .student-dashboard button,
        .student-dashboard input { font: inherit; }
        .student-dashboard__orb {
          position: absolute;
          z-index: 0;
          width: min(56vw, 620px);
          aspect-ratio: 1;
          border-radius: 50%;
          filter: blur(48px);
          pointer-events: none;
          opacity: .28;
        }
        .student-dashboard__orb--one { top: -280px; left: -220px; background: #b26bf5; }
        .student-dashboard__orb--two { right: -300px; bottom: -250px; background: #f788d2; }
        .student-dashboard__shell { position: relative; z-index: 1; width: min(100%, 1180px); margin: 0 auto; }
        .student-dashboard__header,
        .student-brand,
        .student-dashboard__header-actions,
        .student-status-badge,
        .student-dashboard__signout,
        .student-dashboard__plan,
        .student-dashboard__plan-copy,
        .student-section-heading,
        .student-course-card__topline,
        .student-course-card__footer,
        .student-profile__input,
        .student-profile__footer,
        .student-subjects__pill,
        .student-status-card__note,
        .student-status-card__secondary-action,
        .student-status-card__action { display: flex; align-items: center; }
        .student-dashboard__header { justify-content: space-between; gap: 16px; margin-bottom: 24px; }
        .student-brand { gap: 11px; min-width: 0; }
        .student-brand__logo { width: 48px; height: 48px; flex: 0 0 auto; object-fit: contain; }
        .student-brand__copy { display: grid; gap: 1px; line-height: 1; }
        .student-brand__copy strong { font-size: 12px; letter-spacing: .04em; }
        .student-brand__copy small { color: #746b78; font-size: 8px; font-weight: 800; letter-spacing: .13em; }
        .student-dashboard__header-actions { justify-content: end; gap: 8px; flex-wrap: wrap; }
        .admin-dashboard__header-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
        .student-status-card .admin-dashboard__header-actions { justify-content: center; margin-top: 22px; }
        .admin-dashboard__sign-out {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          min-height: 44px;
          padding: 0 17px;
          overflow: hidden;
          isolation: isolate;
          border: 1px solid rgb(130 0 219 / 22%);
          border-radius: 13px;
          color: #6e14a8;
          background: linear-gradient(135deg, #fff 0%, #faf4ff 100%);
          box-shadow: 0 8px 22px rgb(66 20 94 / 9%), inset 0 1px 0 rgb(255 255 255 / 95%);
          font-size: .82rem;
          font-weight: 800;
          cursor: pointer;
          transition: transform 180ms ease, color 180ms ease, border-color 180ms ease, background 180ms ease, box-shadow 180ms ease;
        }
        .admin-dashboard__sign-out::before {
          position: absolute;
          z-index: -1;
          inset: 0;
          content: "";
          background: linear-gradient(110deg, transparent 20%, rgb(255 255 255 / 22%) 48%, transparent 72%);
          transform: translateX(-130%);
          transition: transform 450ms ease;
          pointer-events: none;
        }
        .admin-dashboard__sign-out span,
        .admin-dashboard__sign-out svg { position: relative; z-index: 1; }
        .admin-dashboard__sign-out:hover {
          color: #fff;
          border-color: #8200db;
          background: linear-gradient(135deg, #9418e6 0%, #7100c0 100%);
          box-shadow: 0 12px 26px rgb(130 0 219 / 24%);
          transform: translateY(-2px);
        }
        .admin-dashboard__sign-out:hover::before { transform: translateX(130%); }
        .admin-dashboard__sign-out:hover svg { transform: translateX(2px); }
        .admin-dashboard__sign-out svg { flex: 0 0 auto; transition: transform 180ms ease; }
        .admin-dashboard__sign-out:active { transform: translateY(0) scale(.985); }
        .admin-dashboard__sign-out:focus-visible { outline: 3px solid rgb(130 0 219 / 32%); outline-offset: 3px; }
        .student-status-badge { gap: 7px; min-height: 35px; padding: 8px 11px; border-radius: 999px; font-size: 12px; font-weight: 800; }
        .student-status-badge--active { color: #15623f; background: #dcfce7; }
        .student-status-badge--inactive { color: #a0343d; background: #fee8eb; }
        .student-status-badge--applied { color: #65388a; background: #f3e8ff; }
        .student-dashboard__signout {
          gap: 7px;
          min-height: 35px;
          padding: 8px 11px;
          color: #453b49;
          border: 1px solid #ded6e3;
          border-radius: 11px;
          background: #fff;
          font-size: 12px;
          font-weight: 800;
          cursor: pointer;
          transition: transform 160ms ease, box-shadow 160ms ease;
        }
        .student-dashboard__signout:hover { transform: translateY(-1px); box-shadow: 0 10px 20px rgb(25 9 34 / 7%); }
        .student-dashboard__hero {
          display: grid;
          grid-template-columns: minmax(0, 1.45fr) minmax(300px, .75fr);
          gap: 18px;
          padding: 28px;
          border: 1px solid rgb(134 115 153 / 16%);
          border-radius: 24px;
          background: linear-gradient(135deg, rgb(255 255 255 / 84%), rgb(251 246 255 / 86%));
          box-shadow: 0 20px 55px rgb(48 29 65 / 6%);
          backdrop-filter: blur(14px);
        }
        .student-dashboard__eyebrow,
        .student-section-heading__eyebrow,
        .student-status-card__eyebrow { margin: 0; color: #8200db; font-size: 11px; font-weight: 850; letter-spacing: .09em; text-transform: uppercase; }
        .student-dashboard__eyebrow { display: flex; align-items: center; gap: 6px; }
        .student-dashboard__hero-copy h1,
        .student-section-heading h2,
        .student-profile h2,
        .student-status-card h1,
        .student-course-card h3 { font-family: var(--display, Georgia, serif); font-weight: 400; letter-spacing: -.045em; }
        .student-dashboard__hero-copy h1 { margin: 8px 0 0; font-size: clamp(2.4rem, 5.5vw, 4.8rem); line-height: .9; }
        .student-dashboard__hero-copy > p:last-child { max-width: 670px; margin: 17px 0 0; color: #6f6675; font-size: 15px; line-height: 1.6; }
        .student-dashboard__plan { align-self: stretch; gap: 12px; min-width: 0; padding: 16px; border: 1px solid #e4dcea; border-radius: 17px; background: rgb(255 255 255 / 80%); }
        .student-dashboard__plan-icon { display: grid; flex: 0 0 auto; width: 48px; height: 48px; place-items: center; color: #8200db; border-radius: 14px; background: #f2e3ff; }
        .student-dashboard__plan-copy { flex-direction: column; align-items: flex-start; gap: 3px; min-width: 110px; }
        .student-dashboard__plan-copy span { color: #7a7180; font-size: 11px; }
        .student-dashboard__plan-copy strong { font-size: 15px; }
        .student-subjects { display: flex; flex-wrap: wrap; gap: 6px; margin-left: auto; justify-content: flex-end; }
        .student-subjects__pill { gap: 6px; padding: 6px 8px; color: #5a3b6e; border-radius: 8px; background: #f7f0fc; font-size: 10px; font-weight: 800; }
        .student-subjects__empty { color: #827889; font-size: 10px; font-weight: 700; }
        .student-dashboard__content { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(340px, .9fr); gap: 18px; margin-top: 18px; align-items: start; }
        .student-courses, .student-profile { padding: 24px; border: 1px solid #e3dde7; border-radius: 22px; background: rgb(255 255 255 / 88%); box-shadow: 0 18px 42px rgb(40 25 56 / 5%); }
        .student-section-heading { gap: 11px; }
        .student-section-heading__icon { display: grid; flex: 0 0 auto; width: 42px; height: 42px; place-items: center; color: #8200db; border-radius: 12px; background: #f3e8ff; }
        .student-section-heading h2 { margin: 4px 0 0; font-size: 2rem; line-height: .95; }
        .student-courses__count { margin-left: auto; color: #776b7b; font-size: 11px; font-weight: 800; }
        .student-subject-library { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; margin-top: 19px; }
        .student-subject-card {
          display: flex;
          align-items: center;
          gap: 11px;
          min-width: 0;
          min-height: 104px;
          padding: 15px;
          border: 1px solid #e6ddec;
          border-radius: 16px;
          color: #35283e;
          background: linear-gradient(145deg, #fff 0%, #fcf8ff 100%);
          box-shadow: 0 8px 22px rgb(45 27 62 / 4%);
          text-align: left;
          cursor: pointer;
          transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
        }
        .student-subject-card:hover { transform: translateY(-3px); border-color: #cba5e9; box-shadow: 0 14px 27px rgb(130 0 219 / 10%); }
        .student-subject-card:focus-visible { outline: 3px solid rgb(130 0 219 / 28%); outline-offset: 3px; }
        .student-subject-card__icon { display: grid; flex: 0 0 auto; width: 48px; height: 48px; place-items: center; color: #8200db; border-radius: 14px; background: #f2e5ff; }
        .student-subject-card__copy { display: grid; flex: 1 1 auto; gap: 5px; min-width: 0; }
        .student-subject-card__copy strong { font-family: var(--display, Georgia, serif); font-size: 1.17rem; font-weight: 400; letter-spacing: -.035em; }
        .student-subject-card__copy small { color: #7b7081; font-size: 10px; font-weight: 600; line-height: 1.4; }
        .student-subject-card__count { display: grid; flex: 0 0 auto; min-width: 27px; height: 27px; padding: 0 7px; place-items: center; border-radius: 999px; color: #6e14a8; background: #f2e5ff; font-size: 11px; font-weight: 850; }
        .student-subject-card__arrow { display: grid; flex: 0 0 auto; place-items: center; color: #9573aa; transition: transform 180ms ease; }
        .student-subject-card:hover .student-subject-card__arrow { color: #8200db; transform: translateX(3px); }
        .student-courses__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; margin-top: 18px; }
        .student-course-card { display: flex; min-height: 260px; flex-direction: column; padding: 17px; border: 1px solid #e8e2ea; border-radius: 17px; background: linear-gradient(145deg, #fff, #fcf9ff); }
        .student-course-card__topline { justify-content: space-between; gap: 10px; }
        .student-course-card__icon { display: grid; width: 42px; height: 42px; place-items: center; color: #8200db; border-radius: 12px; background: #f3e8ff; }
        .student-course-card__subject { padding: 5px 8px; color: #755d85; border-radius: 999px; background: #f7f4f8; font-size: 10px; font-weight: 800; }
        .student-course-card h3 { margin: 16px 0 0; font-size: 1.35rem; line-height: 1; }
        .student-course-card > p { margin: 9px 0 0; color: #746a7a; font-size: 12px; line-height: 1.5; }
        .student-course-card__progress { margin-top: auto; padding-top: 17px; }
        .student-course-card__progress-label { display: flex; justify-content: space-between; gap: 10px; color: #807786; font-size: 10px; font-weight: 700; }
        .student-course-card__progress-label strong { color: #3e3346; }
        .student-course-card__progress-track { display: block; height: 6px; margin-top: 6px; overflow: hidden; border-radius: 999px; background: #eee7f1; }
        .student-course-card__progress-value { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #b26bf5, #f788d2); }
        .student-course-card__footer { justify-content: space-between; gap: 8px; margin-top: 15px; }
        .student-course-card__link { display: inline-flex; align-items: center; gap: 6px; color: #8200db; font-size: 11px; font-weight: 850; }
        .student-course-card__link:hover { text-decoration: underline; text-underline-offset: 3px; }
        .student-course-card__availability { color: #776d7c; font-size: 11px; font-weight: 750; }
        .student-courses__empty { display: grid; grid-template-columns: auto 1fr; gap: 13px; align-items: start; margin-top: 18px; padding: 23px; border: 1px dashed #d9cfe0; border-radius: 16px; color: #796f80; background: #fcfbfd; }
        .student-courses__empty svg { color: #9a4ce0; }
        .student-courses__empty h3 { margin: 0; color: #403544; font-size: 15px; }
        .student-courses__empty p { margin: 5px 0 0; font-size: 12px; line-height: 1.5; }
        .student-profile__form { margin-top: 18px; }
        .student-profile__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 11px; }
        .student-profile__field { display: grid; gap: 6px; color: #4d4452; font-size: 10px; font-weight: 800; }
        .student-profile__input { gap: 7px; min-height: 43px; padding: 0 10px; border: 1px solid #ded7e3; border-radius: 11px; background: #fff; transition: border-color 150ms ease, box-shadow 150ms ease, background 150ms ease; }
        .student-profile__input:focus-within { border-color: #b26bf5; box-shadow: 0 0 0 3px rgb(178 107 245 / 12%); }
        .student-profile__input svg { flex: 0 0 auto; color: #9160af; }
        .student-profile__input input { width: 100%; min-width: 0; padding: 0; border: 0; outline: 0; color: #332939; background: transparent; font-size: 12px; }
        .student-profile__input input[readonly] { color: #5f5665; cursor: default; }
        .student-profile__input:has(input[readonly]) { background: #fcfbfd; }
        .student-profile__footer { flex-wrap: wrap; gap: 9px; margin-top: 15px; }
        .student-profile__save,
        .student-profile__cancel { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 40px; padding: 9px 12px; border: 1px solid transparent; border-radius: 11px; font-size: 11px; font-weight: 850; cursor: pointer; transition: transform 160ms ease, box-shadow 160ms ease, background 160ms ease; }
        .student-profile__save { color: #fff; background: linear-gradient(135deg, #9418e6 0%, #7100c0 100%); box-shadow: 0 7px 16px rgb(130 0 219 / 14%); }
        .student-profile__save:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 22px rgb(130 0 219 / 18%); }
        .student-profile__cancel { color: #5c5064; border-color: #ded7e3; background: #fff; }
        .student-profile__cancel:hover:not(:disabled) { color: #8200db; border-color: #cba5e9; background: #fbf7ff; }
        .student-profile__save:disabled,
        .student-profile__cancel:disabled { opacity: .65; cursor: wait; }
        .student-profile__notice { flex: 1 1 100%; margin: 0; color: #6c6170; font-size: 10px; line-height: 1.4; }
        .student-library-modal__backdrop { position: fixed; z-index: 100; inset: 0; display: grid; place-items: center; overflow-y: auto; padding: 24px; background: rgb(31 17 41 / 54%); backdrop-filter: blur(10px); animation: student-modal-fade-in 160ms ease both; }
        .student-library-modal { display: flex; width: min(100%, 780px); max-height: min(88vh, 900px); flex-direction: column; overflow: hidden; border: 1px solid rgb(255 255 255 / 76%); border-radius: 24px; background: #fffdfd; box-shadow: 0 30px 100px rgb(25 9 34 / 30%); animation: student-modal-rise-in 200ms ease both; }
        .student-library-modal__header { display: flex; align-items: center; gap: 14px; padding: 22px 24px; border-bottom: 1px solid #eee6f1; background: linear-gradient(135deg, #fff 0%, #fbf5ff 100%); }
        .student-library-modal__icon { display: grid; flex: 0 0 auto; width: 54px; height: 54px; place-items: center; color: #8200db; border-radius: 16px; background: #f1e2ff; }
        .student-library-modal__heading { min-width: 0; }
        .student-library-modal__heading h2 { margin: 4px 0 5px; color: #30243a; font-family: var(--display, Georgia, serif); font-size: clamp(1.75rem, 4vw, 2.35rem); font-weight: 400; letter-spacing: -.05em; line-height: 1; }
        .student-library-modal__heading > span { color: #796e80; font-size: 11px; font-weight: 700; }
        .student-library-modal__close { display: grid; flex: 0 0 auto; width: 40px; height: 40px; margin-left: auto; place-items: center; border: 1px solid #e7ddea; border-radius: 12px; color: #75647f; background: #fff; cursor: pointer; transition: color 150ms ease, border-color 150ms ease, background 150ms ease, transform 150ms ease; }
        .student-library-modal__close:hover { color: #8200db; border-color: #d4b1ed; background: #f7edff; transform: rotate(4deg); }
        .student-library-modal__close:focus-visible { outline: 3px solid rgb(130 0 219 / 28%); outline-offset: 3px; }
        .student-library-modal__courses { display: grid; gap: 11px; overflow-y: auto; padding: 20px 24px 24px; }
        .student-library-modal__courses .student-course-card { min-height: 0; }
        .student-library-modal__empty { display: grid; justify-items: center; gap: 9px; padding: 54px 24px; color: #796e80; text-align: center; }
        .student-library-modal__empty svg { color: #9b4fdf; }
        .student-library-modal__empty h3 { max-width: 420px; margin: 0; color: #403544; font-family: var(--display, Georgia, serif); font-size: 1.45rem; font-weight: 400; line-height: 1.1; }
        .student-library-modal__empty p { max-width: 370px; margin: 0; font-size: 12px; line-height: 1.6; }
        @keyframes student-modal-fade-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes student-modal-rise-in { from { opacity: 0; transform: translateY(10px) scale(.99); } to { opacity: 1; transform: translateY(0) scale(1); } }
        .student-dashboard--status { display: grid; min-height: 100svh; padding: 32px 16px; place-items: center; }
        .student-status-card { position: relative; width: min(100%, 640px); padding: 28px; border: 1px solid #e4ddea; border-radius: 26px; background: rgb(255 255 255 / 92%); box-shadow: 0 24px 70px rgb(45 25 62 / 10%); text-align: center; backdrop-filter: blur(15px); }
        .student-status-card .student-brand { justify-content: center; }
        .student-status-card__icon { display: grid; width: 74px; height: 74px; margin: 25px auto 14px; place-items: center; border-radius: 22px; }
        .student-status-card__icon--applied { color: #187249; background: #dcfce7; }
        .student-status-card__icon--inactive { color: #af3440; background: #fee8eb; }
        .student-status-card__eyebrow { margin-top: 2px; }
        .student-status-card h1 { max-width: 560px; margin: 8px auto 0; font-size: clamp(2.4rem, 7vw, 4.2rem); line-height: .92; }
        .student-status-card__description { max-width: 515px; margin: 17px auto 0; color: #716775; font-size: 14px; line-height: 1.62; }
        .student-status-card__summary { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin: 21px 0 0; text-align: left; }
        .student-status-card__summary > div { padding: 14px; border: 1px solid #e7e1ea; border-radius: 15px; background: #fcfbfd; }
        .student-status-card__summary dt { color: #827786; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; }
        .student-status-card__summary dd { margin: 6px 0 0; color: #382d3d; font-size: 13px; font-weight: 800; }
        .student-status-card__summary .student-subjects { margin: 6px 0 0; justify-content: flex-start; }
        .student-status-card__note { justify-content: center; gap: 6px; margin: 17px 0 0; color: #6d6173; font-size: 11px; font-weight: 700; }
        .student-status-card__note svg { color: #a357d4; }
        .student-status-card__action { justify-content: center; gap: 8px; width: 100%; min-height: 46px; margin-top: 22px; padding: 11px 15px; border: 0; border-radius: 13px; color: #fff; background: #8200db; font-size: 12px; font-weight: 850; cursor: pointer; transition: transform 160ms ease, box-shadow 160ms ease; }
        .student-status-card__action:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 14px 28px rgb(130 0 219 / 18%); }
        .student-status-card__action:disabled { opacity: .68; cursor: wait; }
        .student-status-card__notice { min-height: 16px; margin: 8px 0 0; color: #ad3640; font-size: 11px; }
        .student-status-card__secondary-action { justify-content: center; gap: 6px; margin: 12px auto 0; padding: 6px 8px; border: 0; color: #675c6d; background: transparent; font-size: 11px; font-weight: 800; cursor: pointer; }
        @media (max-width: 940px) {
          .student-dashboard__content { grid-template-columns: 1fr; }
          .student-dashboard__hero { grid-template-columns: 1fr; }
          .student-dashboard__plan { align-items: flex-start; }
        }
        @media (max-width: 620px) {
          .student-dashboard { padding: 86px 12px 44px; }
          .student-dashboard__header { align-items: flex-start; }
          .student-brand__logo { width: 42px; height: 42px; }
          .student-brand__copy strong { font-size: 11px; }
          .student-brand__copy small { font-size: 7px; }
          .student-status-badge { padding: 7px 9px; }
          .student-status-badge svg { width: 15px; height: 15px; }
          .admin-dashboard__sign-out { min-height: 40px; gap: 7px; padding: 0 11px; font-size: .72rem; }
          .student-dashboard__signout { padding: 7px 9px; }
          .student-dashboard__signout { font-size: 0; }
          .student-dashboard__signout svg { width: 17px; height: 17px; }
          .student-dashboard__hero, .student-courses, .student-profile { padding: 18px; border-radius: 18px; }
          .student-dashboard__hero-copy h1 { font-size: clamp(2.6rem, 14vw, 4rem); }
          .student-dashboard__hero-copy > p:last-child { font-size: 13px; }
          .student-dashboard__plan { display: grid; grid-template-columns: auto 1fr; }
          .student-subjects { grid-column: 1 / -1; margin-left: 0; justify-content: flex-start; }
          .student-subject-library { grid-template-columns: 1fr; }
          .student-subject-card { min-height: 90px; padding: 12px; }
          .student-section-heading h2 { font-size: 1.7rem; }
          .student-profile__grid { grid-template-columns: 1fr; }
          .student-status-card { padding: 22px 17px; border-radius: 22px; }
          .student-status-card h1 { font-size: clamp(2.45rem, 14vw, 3.7rem); }
          .student-status-card__summary { grid-template-columns: 1fr; }
          .student-status-card__note { align-items: flex-start; text-align: left; }
          .student-library-modal__backdrop { align-items: end; padding: 10px; }
          .student-library-modal { width: 100%; max-height: 91vh; border-radius: 20px; }
          .student-library-modal__header { gap: 10px; padding: 16px; }
          .student-library-modal__icon { width: 46px; height: 46px; border-radius: 13px; }
          .student-library-modal__close { width: 36px; height: 36px; }
          .student-library-modal__courses { gap: 9px; padding: 14px; }
          .student-profile__footer { align-items: stretch; }
          .student-profile__save, .student-profile__cancel { flex: 1 1 auto; }
        }
        @media (prefers-reduced-motion: reduce) {
          .admin-dashboard__sign-out,
          .admin-dashboard__sign-out::before,
          .admin-dashboard__sign-out svg,
          .student-subject-card,
          .student-subject-card__arrow,
          .student-profile__save,
          .student-profile__cancel,
          .student-library-modal__close { transition: none; }
          .student-library-modal__backdrop,
          .student-library-modal { animation: none; }
        }
      `}</style>
        </main>
    );
}

function SignOutStyles() {
    return (
        <style>{`
      .admin-dashboard__header-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
      .student-status-card .admin-dashboard__header-actions { justify-content: center; margin-top: 22px; }
      .admin-dashboard__sign-out {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        min-height: 44px;
        padding: 0 17px;
        overflow: hidden;
        isolation: isolate;
        border: 1px solid rgb(130 0 219 / 22%);
        border-radius: 13px;
        color: #6e14a8;
        background: linear-gradient(135deg, #fff 0%, #faf4ff 100%);
        box-shadow: 0 8px 22px rgb(66 20 94 / 9%), inset 0 1px 0 rgb(255 255 255 / 95%);
        font-size: .82rem;
        font-weight: 800;
        cursor: pointer;
        transition: transform 180ms ease, color 180ms ease, border-color 180ms ease, background 180ms ease, box-shadow 180ms ease;
      }
      .admin-dashboard__sign-out::before {
        position: absolute;
        z-index: -1;
        inset: 0;
        content: "";
        background: linear-gradient(110deg, transparent 20%, rgb(255 255 255 / 22%) 48%, transparent 72%);
        transform: translateX(-130%);
        transition: transform 450ms ease;
        pointer-events: none;
      }
      .admin-dashboard__sign-out span,
      .admin-dashboard__sign-out svg { position: relative; z-index: 1; }
      .admin-dashboard__sign-out:hover {
        color: #fff;
        border-color: #8200db;
        background: linear-gradient(135deg, #9418e6 0%, #7100c0 100%);
        box-shadow: 0 12px 26px rgb(130 0 219 / 24%);
        transform: translateY(-2px);
      }
      .admin-dashboard__sign-out:hover::before { transform: translateX(130%); }
      .admin-dashboard__sign-out:hover svg { transform: translateX(2px); }
      .admin-dashboard__sign-out svg { flex: 0 0 auto; transition: transform 180ms ease; }
      .admin-dashboard__sign-out:active { transform: translateY(0) scale(.985); }
      .admin-dashboard__sign-out:focus-visible { outline: 3px solid rgb(130 0 219 / 32%); outline-offset: 3px; }
      @media (max-width: 620px) {
        .admin-dashboard__sign-out { min-height: 40px; gap: 7px; padding: 0 11px; font-size: .72rem; }
      }
      @media (prefers-reduced-motion: reduce) {
        .admin-dashboard__sign-out,
        .admin-dashboard__sign-out::before,
        .admin-dashboard__sign-out svg { transition: none; }
      }
    `}</style>
    );
}

export default function StudentDashboard({ user, courses = [], onProfileSave, onReapply, onSignOut }) {
    const status = normalizeStudentStatus(user?.status);

    return (
        <>
            <SignOutStyles />
            {status === STUDENT_STATUS.INACTIVE ? (
                <InactiveState user={user} onReapply={onReapply} onSignOut={onSignOut} />
            ) : status === STUDENT_STATUS.APPLIED ? (
                <AppliedState user={user} onSignOut={onSignOut} />
            ) : (
                <ActiveDashboard user={user} courses={courses} onProfileSave={onProfileSave} onSignOut={onSignOut} />
            )}
        </>
    );
}
