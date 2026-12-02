"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, updateProfile } from "firebase/auth";
import { get, ref, set } from "firebase/database";
import { DM_Sans, Playfair_Display } from "next/font/google";
import { auth, db } from "../app/firebase";
import { normalizeStudentStatus, STUDENT_STATUS } from "../lib/portal-status";
import {
    User,
    UserCircle,
    Buildings,
    GraduationCap,
    CaretDown,
    Phone,
    EnvelopeSimple,
    Calculator,
    Atom,
    Planet,
    Crown,
    Lightning,
    CheckCircle,
    WarningCircle,
    ArrowRight,
} from "@phosphor-icons/react";

const sans = DM_Sans({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    display: "swap",
});

const display = Playfair_Display({
    subsets: ["latin"],
    weight: ["600", "700"],
    display: "swap",
});

const subjectsList = [
    {
        id: "matematica",
        label: "Matematică",
        icon: Calculator,
    },
    {
        id: "fizica",
        label: "Fizică",
        icon: Atom,
    },
    {
        id: "astronomie",
        label: "Astronomie",
        icon: Planet,
    },
];

const gradesList = [
    { id: "pregatitoare", label: "Clasa pregătitoare" },
    { id: "I", label: "Clasa I" },
    { id: "II", label: "Clasa a II-a" },
    { id: "III", label: "Clasa a III-a" },
    { id: "IV", label: "Clasa a IV-a" },
    { id: "V", label: "Clasa a V-a" },
    { id: "VI", label: "Clasa a VI-a" },
    { id: "VII", label: "Clasa a VII-a" },
    { id: "VIII", label: "Clasa a VIII-a" },
    { id: "IX", label: "Clasa a IX-a" },
    { id: "X", label: "Clasa a X-a" },
    { id: "XI", label: "Clasa a XI-a" },
    { id: "XII", label: "Clasa a XII-a" },
];

const plansList = [
    {
        id: "ELITE",
        label: "ELITE",
        icon: Crown,
    },
    {
        id: "FOCUS",
        label: "FOCUS",
        icon: Lightning,
    },
];

export default function SetupPage() {
    const router = useRouter();

    const [user, setUser] = useState(null);
    const [checkingUser, setCheckingUser] = useState(true);
    const [loading, setLoading] = useState(false);
    const [notice, setNotice] = useState("");

    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        scoala: "",
        clasa: "",
        childPhone: "",
        childEmail: "",
        parentEmail: "",
        parentPhone: "",
        subjects: [],
        plan: "",
    });

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (!currentUser) {
                router.replace("/autentificare");
                return;
            }

            try {
                const profileSnapshot = await get(
                    ref(db, `users/${currentUser.uid}`)
                );

                if (profileSnapshot.exists()) {
                    const profile = profileSnapshot.val() || {};

                    if (profile.setup === true) {
                        const status = normalizeStudentStatus(profile.status);
                        router.replace(status === STUDENT_STATUS.APPLIED ? "/inscriere-trimisa" : "/platforma");
                        return;
                    }
                }

                setUser(currentUser);

                setForm((currentForm) => ({
                    ...currentForm,
                    childEmail: currentUser.email || "",
                }));
            } catch {
                setNotice(
                    "Nu am putut verifica starea contului. Încearcă din nou."
                );
            } finally {
                setCheckingUser(false);
            }
        });

        return () => unsubscribe();
    }, [router]);

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((currentForm) => ({
            ...currentForm,
            [name]: value,
        }));
    }

    function toggleSubject(subject) {
        setForm((currentForm) => {
            const exists = currentForm.subjects.includes(subject);

            return {
                ...currentForm,
                subjects: exists
                    ? currentForm.subjects.filter((item) => item !== subject)
                    : [...currentForm.subjects, subject],
            };
        });
    }

    function selectPlan(plan) {
        setForm((currentForm) => ({
            ...currentForm,
            plan,
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!user || loading) {
            return;
        }

        setNotice("");

        if (!form.firstName.trim()) {
            setNotice("Introdu prenumele.");
            return;
        }

        if (!form.lastName.trim()) {
            setNotice("Introdu numele.");
            return;
        }

        if (!form.scoala.trim()) {
            setNotice("Introdu numele școlii.");
            return;
        }

        if (!form.clasa) {
            setNotice("Selectează clasa.");
            return;
        }

        if (!form.childPhone.trim()) {
            setNotice("Introdu numărul de telefon al copilului.");
            return;
        }

        if (!form.childEmail.trim()) {
            setNotice("Introdu adresa de e-mail a copilului.");
            return;
        }

        if (!form.parentEmail.trim()) {
            setNotice("Introdu adresa de e-mail a părintelui.");
            return;
        }

        if (!form.parentPhone.trim()) {
            setNotice("Introdu numărul de telefon al părintelui.");
            return;
        }

        if (form.subjects.length === 0) {
            setNotice("Selectează cel puțin o materie.");
            return;
        }

        if (!form.plan) {
            setNotice("Selectează un plan.");
            return;
        }

        try {
            setLoading(true);

            const userRef = ref(db, `users/${user.uid}`);
            const currentSnapshot = await get(userRef);

            const currentData =
                currentSnapshot.exists() && currentSnapshot.val()
                    ? currentSnapshot.val()
                    : {};

            const payload = {
                ...currentData,
                setup: true,
                status: "applied",
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                scoala: form.scoala.trim(),
                clasa: form.clasa,
                childPhone: form.childPhone.trim(),
                childEmail: form.childEmail.trim().toLowerCase(),
                parentEmail: form.parentEmail.trim().toLowerCase(),
                parentPhone: form.parentPhone.trim(),
                subjects: {
                    matematica: form.subjects.includes("matematica"),
                    fizica: form.subjects.includes("fizica"),
                    astronomie: form.subjects.includes("astronomie"),
                },
                plan: form.plan,
                createdAt: currentData.createdAt || Date.now(),
                updatedAt: Date.now(),
            };

            await set(userRef, payload);

            await updateProfile(user, {
                displayName: `${form.firstName.trim()} ${form.lastName.trim()}`,
            });

            router.replace("/inscriere-trimisa");
            router.refresh();
        } catch {
            setNotice(
                "Nu am putut salva datele. Verifică conexiunea și încearcă din nou."
            );
        } finally {
            setLoading(false);
        }
    }

    if (checkingUser) {
        return (
            <main className={`ngsc-setup ngsc-setup--loading ${sans.className}`}>
                <div className="ngsc-setup__loading-card">
                    <span>Se verifică sesiunea...</span>
                </div>

                <style jsx>{`
                    .ngsc-setup--loading {
                        min-height: 100svh;
                        display: grid;
                        place-items: center;
                        padding: 24px;
                        background: #f7f7fb;
                        color: #756c80;
                    }

                    .ngsc-setup__loading-card {
                        padding: 30px 36px;
                        border: 1px solid rgba(51, 31, 74, 0.08);
                        border-radius: 20px;
                        background: #fff;
                        box-shadow: 0 24px 60px rgba(50, 30, 75, 0.08);
                        font-size: 0.94rem;
                        font-weight: 500;
                    }
                `}</style>
            </main>
        );
    }

    return (
        <main className={`ngsc-setup ${sans.className}`}>
            <section className="ngsc-setup__shell" aria-labelledby="setup-title">
                <div className="ngsc-setup__card">
                    <aside className="ngsc-setup__intro">
                        <div className="ngsc-setup__intro-content">
                            <p className="ngsc-setup__eyebrow">
                                Ultimul pas
                            </p>

                            <h2 className={display.className}>
                                Hai să te cunoaștem.
                            </h2>

                            <p className="ngsc-setup__intro-text">
                                Completează datele de mai jos pentru a ne putea
                                pregăti înscrierea în NextGen Science Club.
                            </p>
                        </div>
                    </aside>

                    <div className="ngsc-setup__form-panel">
                        <header className="ngsc-setup__heading">
                            <p className="ngsc-setup__form-eyebrow">
                                Configurarea contului
                            </p>

                            <h1
                                id="setup-title"
                                className={display.className}
                            >
                                Spune-ne câteva lucruri despre tine.
                            </h1>

                            <p className="ngsc-setup__description">
                                Datele vor fi folosite pentru procesarea cererii
                                tale de înscriere.
                            </p>
                        </header>

                        <form
                            className="ngsc-setup__form"
                            onSubmit={handleSubmit}
                        >
                            <div className="ngsc-setup__row">
                                <div className="ngsc-setup__field">
                                    <label htmlFor="firstName">Prenume</label>

                                    <div className="ngsc-setup__input">
                                        <User
                                            size={20}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="firstName"
                                            name="firstName"
                                            type="text"
                                            value={form.firstName}
                                            onChange={handleChange}
                                            placeholder="Prenumele tău"
                                            autoComplete="given-name"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="ngsc-setup__field">
                                    <label htmlFor="lastName">Nume</label>

                                    <div className="ngsc-setup__input">
                                        <UserCircle
                                            size={20}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="lastName"
                                            name="lastName"
                                            type="text"
                                            value={form.lastName}
                                            onChange={handleChange}
                                            placeholder="Numele tău"
                                            autoComplete="family-name"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="ngsc-setup__row">
                                <div className="ngsc-setup__field">
                                    <label htmlFor="scoala">Școală</label>

                                    <div className="ngsc-setup__input">
                                        <Buildings
                                            size={20}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="scoala"
                                            name="scoala"
                                            type="text"
                                            value={form.scoala}
                                            onChange={handleChange}
                                            placeholder="Numele școlii"
                                            autoComplete="organization"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="ngsc-setup__field">
                                    <label htmlFor="clasa">Clasă</label>

                                    <div className="ngsc-setup__select">
                                        <GraduationCap
                                            size={20}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />

                                        <select
                                            id="clasa"
                                            name="clasa"
                                            value={form.clasa}
                                            onChange={handleChange}
                                            required
                                        >
                                            <option value="">
                                                Selectează clasa
                                            </option>

                                            {gradesList.map((grade) => (
                                                <option
                                                    key={grade.id}
                                                    value={grade.id}
                                                >
                                                    {grade.label}
                                                </option>
                                            ))}
                                        </select>

                                        <CaretDown
                                            className="ngsc-setup__select-arrow"
                                            size={17}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="ngsc-setup__row">
                                <div className="ngsc-setup__field">
                                    <label htmlFor="childPhone">
                                        Număr de telefon copil
                                    </label>

                                    <div className="ngsc-setup__input">
                                        <Phone
                                            size={20}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="childPhone"
                                            name="childPhone"
                                            type="tel"
                                            value={form.childPhone}
                                            onChange={handleChange}
                                            placeholder="07xx xxx xxx"
                                            autoComplete="tel"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="ngsc-setup__field">
                                    <label htmlFor="childEmail">
                                        E-mail copil
                                    </label>

                                    <div className="ngsc-setup__input">
                                        <EnvelopeSimple
                                            size={20}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="childEmail"
                                            name="childEmail"
                                            type="email"
                                            value={form.childEmail}
                                            onChange={handleChange}
                                            placeholder="nume@exemplu.ro"
                                            autoComplete="email"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="ngsc-setup__row">
                                <div className="ngsc-setup__field">
                                    <label htmlFor="parentEmail">
                                        E-mail părinte
                                    </label>

                                    <div className="ngsc-setup__input">
                                        <EnvelopeSimple
                                            size={20}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="parentEmail"
                                            name="parentEmail"
                                            type="email"
                                            value={form.parentEmail}
                                            onChange={handleChange}
                                            placeholder="parinte@exemplu.ro"
                                            autoComplete="email"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="ngsc-setup__field">
                                    <label htmlFor="parentPhone">
                                        Număr de telefon părinte
                                    </label>

                                    <div className="ngsc-setup__input">
                                        <Phone
                                            size={20}
                                            weight="bold"
                                            color="#7c3aed"
                                            aria-hidden="true"
                                        />

                                        <input
                                            id="parentPhone"
                                            name="parentPhone"
                                            type="tel"
                                            value={form.parentPhone}
                                            onChange={handleChange}
                                            placeholder="07xx xxx xxx"
                                            autoComplete="tel"
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <fieldset className="ngsc-setup__fieldset">
                                <legend>Ce materii vrei să studiezi?</legend>

                                <div className="ngsc-setup__subjects">
                                    {subjectsList.map((subject) => {
                                        const checked = form.subjects.includes(
                                            subject.id
                                        );

                                        const Icon = subject.icon;

                                        return (
                                            <label
                                                key={subject.id}
                                                className={`ngsc-setup__subject${
                                                    checked
                                                        ? " ngsc-setup__subject--checked"
                                                        : ""
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() =>
                                                        toggleSubject(
                                                            subject.id
                                                        )
                                                    }
                                                />

                                                <Icon
                                                    size={24}
                                                    weight={
                                                        checked
                                                            ? "fill"
                                                            : "regular"
                                                    }
                                                    color="#7c3aed"
                                                    aria-hidden="true"
                                                />

                                                <span>{subject.label}</span>

                                                {checked && (
                                                    <CheckCircle
                                                        className="ngsc-setup__check"
                                                        size={18}
                                                        weight="fill"
                                                        color="#7c3aed"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                            </label>
                                        );
                                    })}
                                </div>
                            </fieldset>

                            <div className="ngsc-setup__field">
                                <span className="ngsc-setup__label">
                                    Plan dorit
                                </span>

                                <div className="ngsc-setup__plans">
                                    {plansList.map((planOption) => {
                                        const selected =
                                            form.plan === planOption.id;

                                        const Icon = planOption.icon;

                                        return (
                                            <button
                                                key={planOption.id}
                                                type="button"
                                                aria-pressed={selected}
                                                className={`ngsc-setup__plan${
                                                    selected
                                                        ? " ngsc-setup__plan--selected"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    selectPlan(planOption.id)
                                                }
                                            >
                                                <Icon
                                                    size={28}
                                                    weight={
                                                        selected
                                                            ? "fill"
                                                            : "regular"
                                                    }
                                                    color="#7c3aed"
                                                    aria-hidden="true"
                                                />

                                                <span>
                                                    {planOption.label}
                                                </span>

                                                {selected && (
                                                    <CheckCircle
                                                        className="ngsc-setup__check"
                                                        size={18}
                                                        weight="fill"
                                                        color="#7c3aed"
                                                        aria-hidden="true"
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <button
                                className="ngsc-setup__submit"
                                type="submit"
                                disabled={loading}
                            >
                                <span>
                                    {loading
                                        ? "Se trimite..."
                                        : "Trimite cererea de înscriere"}
                                </span>

                                <ArrowRight
                                    size={18}
                                    weight="bold"
                                    aria-hidden="true"
                                />
                            </button>
                        </form>

                        {notice && (
                            <p className="ngsc-setup__notice" aria-live="polite">
                                <WarningCircle
                                    size={18}
                                    weight="fill"
                                    aria-hidden="true"
                                />

                                <span>{notice}</span>
                            </p>
                        )}
                    </div>
                </div>
            </section>

            <style jsx>{`
                .ngsc-setup {
                    min-height: 100svh;
                    padding: 32px 0;
                    background:
                            radial-gradient(
                                    circle at 8% 0%,
                                    rgba(124, 58, 237, 0.1),
                                    transparent 28%
                            ),
                            radial-gradient(
                                    circle at 100% 100%,
                                    rgba(167, 139, 250, 0.08),
                                    transparent 30%
                            ),
                            #f7f7fb;
                    color: #211a28;
                }

                .ngsc-setup *,
                .ngsc-setup *::before,
                .ngsc-setup *::after {
                    box-sizing: border-box;
                }

                .ngsc-setup button,
                .ngsc-setup input,
                .ngsc-setup select {
                    font: inherit;
                }

                .ngsc-setup__shell {
                    width: min(1160px, calc(100% - 40px));
                    margin: 0 auto;
                }

                .ngsc-setup__card {
                    display: grid;
                    grid-template-columns: 0.78fr 1.42fr;
                    min-height: 760px;
                    overflow: hidden;
                    border: 1px solid rgba(44, 27, 65, 0.08);
                    border-radius: 30px;
                    background: #ffffff;
                    box-shadow:
                            0 32px 70px rgba(49, 31, 77, 0.09),
                            0 10px 25px rgba(49, 31, 77, 0.05);
                }

                .ngsc-setup__intro {
                    position: relative;
                    display: flex;
                    align-items: center;
                    min-width: 0;
                    padding: 64px 48px;
                    overflow: hidden;
                    background:
                            radial-gradient(
                                    circle at 80% 15%,
                                    rgba(247, 136, 210, 0.74),
                                    transparent 27%
                            ),
                            linear-gradient(
                                    145deg,
                                    #190922 0%,
                                    #531293 100%
                            );
                    color: #ffffff;
                }

                .ngsc-setup__intro::after {
                    content: "";
                    position: absolute;
                    right: -17%;
                    bottom: -23%;
                    width: 250px;
                    aspect-ratio: 1;
                    border: 1px solid rgba(255, 255, 255, 0.25);
                    border-radius: 50%;
                }

                .ngsc-setup__intro-content {
                    position: relative;
                    z-index: 1;
                    max-width: 390px;
                }

                .ngsc-setup__eyebrow,
                .ngsc-setup__form-eyebrow {
                    margin: 0 0 14px;
                    font-size: 0.73rem;
                    font-weight: 700;
                    letter-spacing: 0.14em;
                    line-height: 1.4;
                    text-transform: uppercase;
                }

                .ngsc-setup__eyebrow {
                    color: #dab2ff;
                }

                .ngsc-setup__form-eyebrow {
                    color: #7c3aed;
                }

                .ngsc-setup__intro h2 {
                    margin: 0;
                    font-size: clamp(3rem, 4.8vw, 4.5rem);
                    line-height: 0.98;
                    letter-spacing: -0.045em;
                }

                .ngsc-setup__intro-text {
                    max-width: 350px;
                    margin: 26px 0 0;
                    color: rgba(255, 255, 255, 0.82);
                    font-size: 1rem;
                    line-height: 1.75;
                }

                .ngsc-setup__form-panel {
                    min-width: 0;
                    padding: 50px 50px 42px;
                    background: #ffffff;
                }

                .ngsc-setup__heading {
                    margin-bottom: 28px;
                }

                .ngsc-setup__heading h1 {
                    max-width: 620px;
                    margin: 0;
                    color: #211827;
                    font-size: clamp(2.2rem, 3vw, 3.2rem);
                    line-height: 1.03;
                    letter-spacing: -0.04em;
                }

                .ngsc-setup__description {
                    max-width: 560px;
                    margin: 16px 0 0;
                    color: #756d7e;
                    font-size: 0.93rem;
                    line-height: 1.7;
                }

                .ngsc-setup__form {
                    display: flex;
                    flex-direction: column;
                    gap: 17px;
                }

                .ngsc-setup__row {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 16px;
                }

                .ngsc-setup__field,
                .ngsc-setup__fieldset {
                    min-width: 0;
                }

                .ngsc-setup__field > label,
                .ngsc-setup__label,
                .ngsc-setup__fieldset > legend {
                    display: block;
                    width: 100%;
                    margin: 0 0 8px;
                    padding: 0;
                    color: #39313f;
                    font-size: 0.79rem;
                    font-weight: 700;
                    line-height: 1.4;
                }

                .ngsc-setup__fieldset {
                    margin: 0;
                    padding: 0;
                    border: 0;
                }

                .ngsc-setup__input,
                .ngsc-setup__select {
                    position: relative;
                    display: flex;
                    align-items: center;
                    width: 100%;
                    min-width: 0;
                    height: 50px;
                    padding: 0 14px;
                    gap: 11px;
                    border: 1px solid #ddd7e7;
                    border-radius: 13px;
                    background: #fbfaff;
                    transition:
                            border-color 0.15s ease,
                            background 0.15s ease,
                            box-shadow 0.15s ease;
                }

                .ngsc-setup__input:focus-within,
                .ngsc-setup__select:focus-within {
                    border-color: #7c3aed;
                    background: #ffffff;
                    box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.1);
                }

                .ngsc-setup__input:hover,
                .ngsc-setup__select:hover {
                    border-color: #c7bdd4;
                    background: #ffffff;
                }

                .ngsc-setup__input input,
                .ngsc-setup__select select {
                    min-width: 0;
                    width: 100%;
                    height: 100%;
                    border: 0;
                    outline: 0;
                    background: transparent;
                    color: #27202e;
                    font-size: 0.9rem;
                    font-weight: 500;
                }

                .ngsc-setup__input input::placeholder {
                    color: #a49ca9;
                }

                .ngsc-setup__select {
                    padding-right: 42px;
                }

                .ngsc-setup__select select {
                    appearance: none;
                    -webkit-appearance: none;
                    -moz-appearance: none;
                    cursor: pointer;
                }

                .ngsc-setup__select-arrow {
                    position: absolute;
                    right: 14px;
                    top: 50%;
                    transform: translateY(-50%);
                    pointer-events: none;
                }

                .ngsc-setup__subjects {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 12px;
                }

                .ngsc-setup__subject,
                .ngsc-setup__plan {
                    position: relative;
                    min-width: 0;
                    border: 1px solid #ddd7e7;
                    background: #fbfaff;
                    transition:
                            border-color 0.15s ease,
                            background 0.15s ease,
                            box-shadow 0.15s ease,
                            transform 0.15s ease;
                }

                .ngsc-setup__subject {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 86px;
                    padding: 14px 10px;
                    gap: 9px;
                    border-radius: 15px;
                    cursor: pointer;
                    text-align: center;
                }

                .ngsc-setup__subject:hover,
                .ngsc-setup__plan:hover {
                    transform: translateY(-1px);
                    border-color: #c9bfd7;
                    background: #ffffff;
                    box-shadow: 0 8px 18px rgba(63, 39, 88, 0.06);
                }

                .ngsc-setup__subject--checked,
                .ngsc-setup__plan--selected {
                    border-color: #7c3aed;
                    background: rgba(124, 58, 237, 0.07);
                    box-shadow: 0 8px 20px rgba(124, 58, 237, 0.08);
                }

                .ngsc-setup__subject input {
                    position: absolute;
                    width: 1px;
                    height: 1px;
                    margin: -1px;
                    overflow: hidden;
                    clip: rect(0, 0, 0, 0);
                }

                .ngsc-setup__subject span {
                    color: #352d3d;
                    font-size: 0.86rem;
                    font-weight: 700;
                }

                .ngsc-setup__check {
                    position: absolute;
                    top: 9px;
                    right: 9px;
                }

                .ngsc-setup__plans {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 12px;
                }

                .ngsc-setup__plan {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 82px;
                    padding: 16px;
                    gap: 11px;
                    border-radius: 15px;
                    color: #352d3d;
                    cursor: pointer;
                }

                .ngsc-setup__plan span {
                    font-size: 0.92rem;
                    font-weight: 700;
                    letter-spacing: 0.05em;
                }

                .ngsc-setup__submit {
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    width: 100%;
                    min-height: 52px;
                    margin-top: 2px;
                    padding: 0 20px;
                    gap: 10px;
                    border: 0;
                    border-radius: 14px;
                    background: linear-gradient(
                            135deg,
                            #6d28d9,
                            #7c3aed 50%,
                            #8b5cf6
                    );
                    color: #ffffff;
                    box-shadow: 0 12px 24px rgba(124, 58, 237, 0.22);
                    font-size: 0.92rem;
                    font-weight: 700;
                    cursor: pointer;
                    transition:
                            transform 0.15s ease,
                            box-shadow 0.15s ease;
                }

                .ngsc-setup__submit:hover:not(:disabled) {
                    transform: translateY(-1px);
                    box-shadow: 0 15px 28px rgba(124, 58, 237, 0.28);
                }

                .ngsc-setup__submit:disabled {
                    opacity: 0.7;
                    cursor: wait;
                }

                .ngsc-setup__notice {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    margin: 10px 0 0;
                    color: #b42318;
                    font-size: 0.82rem;
                    font-weight: 600;
                }

                @media (max-width: 900px) {
                    .ngsc-setup {
                        padding: 16px 0;
                    }

                    .ngsc-setup__shell {
                        width: min(760px, calc(100% - 24px));
                    }

                    .ngsc-setup__card {
                        grid-template-columns: 1fr;
                        min-height: auto;
                        border-radius: 24px;
                    }

                    .ngsc-setup__intro {
                        min-height: 300px;
                        padding: 42px 30px;
                    }

                    .ngsc-setup__form-panel {
                        padding: 36px 24px 30px;
                    }
                }

                @media (max-width: 640px) {
                    .ngsc-setup__row {
                        grid-template-columns: 1fr;
                    }

                    .ngsc-setup__subjects,
                    .ngsc-setup__plans {
                        grid-template-columns: 1fr;
                    }

                    .ngsc-setup__heading h1 {
                        font-size: 2.3rem;
                    }
                }
            `}</style>
        </main>
    );
}
