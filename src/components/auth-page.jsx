"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
    ArrowLeft,
    ArrowRight,
    EnvelopeSimple,
    Eye,
    EyeSlash,
    GoogleLogo,
    LockKey,
    Sparkle,
} from "@phosphor-icons/react";
import {
    createUserWithEmailAndPassword,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    signInWithPopup,
    updateProfile,
} from "firebase/auth";
import { get, ref } from "firebase/database";
import { auth, db, googleProvider } from "../app/firebase";
import { userHasAdminAccess } from "@/lib/portal-access";
import { normalizeStudentStatus, STUDENT_STATUS } from "@/lib/portal-status";

const copy = {
    login: {
        eyebrow: "Contul elevului",
        title: "Bine ai revenit.",
        description:
            "Intră în spațiul tău NEXT GEN pentru materiale, progres și următorul tău obiectiv.",
        submit: "Autentifică-te",
        success: "Autentificare reușită.",
    },
    forgot: {
        eyebrow: "Recuperare cont",
        title: "Ai uitat parola?",
        description:
            "Nicio problemă. Introdu adresa de e-mail asociată contului și îți vom trimite pașii de resetare.",
        submit: "Trimite linkul de resetare",
        success:
            "Dacă există un cont asociat acestei adrese, vei primi un e-mail pentru resetarea parolei.",
    },
    register: {
        eyebrow: "Cont nou",
        title: "Începe cu următorul pas.",
        description:
            "Creează-ți contul NEXT GEN și păstrează aproape progresul, materialele și provocările tale.",
        submit: "Creează contul",
        success: "Cont creat cu succes.",
    },
};

function getFirebaseErrorMessage(error) {
    switch (error?.code) {
        case "auth/invalid-email":
            return "Adresa de e-mail nu este validă.";
        case "auth/invalid-credential":
            return "Adresa de e-mail sau parola sunt incorecte.";
        case "auth/user-not-found":
            return "Nu există niciun cont cu această adresă de e-mail.";
        case "auth/wrong-password":
            return "Parola este incorectă.";
        case "auth/email-already-in-use":
            return "Există deja un cont asociat acestei adrese de e-mail.";
        case "auth/weak-password":
            return "Parola trebuie să fie suficient de puternică.";
        case "auth/too-many-requests":
            return "Au fost prea multe încercări. Încearcă din nou mai târziu.";
        case "auth/user-disabled":
            return "Acest cont a fost dezactivat.";
        case "auth/network-request-failed":
            return "A apărut o problemă de conexiune. Verifică internetul și încearcă din nou.";
        case "auth/popup-closed-by-user":
            return "Fereastra Google a fost închisă.";
        case "auth/popup-blocked":
            return "Browserul a blocat fereastra Google. Permite ferestrele pop-up și încearcă din nou.";
        case "auth/cancelled-popup-request":
            return "Autentificarea Google a fost anulată.";
        case "auth/account-exists-with-different-credential":
            return "Există deja un cont cu această adresă folosind o altă metodă de autentificare.";
        case "auth/operation-not-allowed":
            return "Această metodă de autentificare nu este activată în Firebase.";
        default:
            return "A apărut o eroare. Încearcă din nou.";
    }
}

async function getPortalDestination(user) {
    if (await userHasAdminAccess(user)) {
        return "/admin";
    }

    let snapshot;

    try {
        snapshot = await get(ref(db, `users/${user.uid}`));
    } catch {
        return "/setup";
    }

    if (!snapshot.exists()) {
        return "/setup";
    }

    const profile = snapshot.val() || {};

    if (profile.setup !== true) {
        return "/setup";
    }

    const status = normalizeStudentStatus(profile.status);

    if (status === STUDENT_STATUS.APPLIED) {
        return "/inscriere-trimisa";
    }

    return "/platforma";
}

function PasswordField({
                           id,
                           label,
                           confirm,
                           visible,
                           onToggle,
                       }) {
    return (
        <div className="auth-form__field">
            <label htmlFor={id}>{label}</label>

            <div className="auth-form__input-wrap">
                <LockKey size={19} weight="duotone" aria-hidden="true" />

                <input
                    id={id}
                    name={confirm ? "confirmPassword" : "password"}
                    type={visible ? "text" : "password"}
                    autoComplete={confirm ? "new-password" : "current-password"}
                    placeholder={confirm ? "Repetă parola" : "Introdu parola"}
                    required
                />

                <button
                    type="button"
                    className="auth-form__password-toggle"
                    onClick={onToggle}
                    aria-label={visible ? "Ascunde parola" : "Arată parola"}
                >
                    {visible ? (
                        <EyeSlash size={19} aria-hidden="true" />
                    ) : (
                        <Eye size={19} aria-hidden="true" />
                    )}
                </button>
            </div>
        </div>
    );
}

export default function AuthPage({ mode = "login" }) {
    const router = useRouter();
    const content = copy[mode] || copy.login;

    const [passwordVisible, setPasswordVisible] = useState(false);
    const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
    const [notice, setNotice] = useState("");
    const [loading, setLoading] = useState(false);

    const isLogin = mode === "login";
    const isRegister = mode === "register";
    const isForgot = mode === "forgot";

    async function redirectAfterAuth(user) {
        router.replace(await getPortalDestination(user));

        router.refresh();
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (loading) {
            return;
        }

        setNotice("");

        const formData = new FormData(event.currentTarget);

        const email = String(formData.get("email") || "")
            .trim()
            .toLowerCase();

        const password = String(formData.get("password") || "");
        const confirmPassword = String(
            formData.get("confirmPassword") || ""
        );

        try {
            setLoading(true);

            if (isLogin) {
                const userCredential = await signInWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

                await redirectAfterAuth(userCredential.user);
                return;
            }

            if (isRegister) {
                if (password !== confirmPassword) {
                    setNotice("Parolele nu coincid.");
                    return;
                }

                const userCredential = await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

                await updateProfile(userCredential.user, {
                    displayName: email.split("@")[0],
                });

                router.replace("/setup");
                router.refresh();
                return;
            }

            if (isForgot) {
                await sendPasswordResetEmail(auth, email);
                setNotice(content.success);
            }
        } catch (error) {
            setNotice(getFirebaseErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    async function handleGoogleClick() {
        if (loading) {
            return;
        }

        setNotice("");

        try {
            setLoading(true);

            const userCredential = await signInWithPopup(
                auth,
                googleProvider
            );

            await redirectAfterAuth(userCredential.user);
        } catch (error) {
            setNotice(getFirebaseErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className={`auth-page auth-page--${mode}`}>
      <span
          className="auth-page__orb auth-page__orb--one"
          aria-hidden="true"
      />

            <span
                className="auth-page__orb auth-page__orb--two"
                aria-hidden="true"
            />

            <section className="auth-page__shell" aria-labelledby="auth-title">
                <div className="auth-page__card">
                    <aside className="auth-page__intro">

                        <p className="eyebrow">Învățare cu logică</p>

                        <h2>Curiozitatea ta are un loc aici.</h2>

                        <p>
                            Matematică, Fizică și Astronomie explicate cu claritate,
                            într-o comunitate care te ajută să privești mai departe.
                        </p>

                    </aside>

                    <div className="auth-page__form-panel">
                        {!isLogin && (
                            <Link
                                className="auth-page__return"
                                href="/autentificare"
                            >
                                <ArrowLeft size={16} weight="bold" aria-hidden="true" />
                                Autentificare
                            </Link>
                        )}

                        <header className="auth-page__form-heading">
                            <p className="eyebrow eyebrow--violet">
                                {content.eyebrow}
                            </p>

                            <h1 id="auth-title">{content.title}</h1>

                            <p>{content.description}</p>
                        </header>

                        <form className="auth-form" onSubmit={handleSubmit}>
                            <div className="auth-form__field">
                                <label htmlFor={`${mode}-email`}>
                                    Adresă de e-mail
                                </label>

                                <div className="auth-form__input-wrap">
                                    <EnvelopeSimple
                                        size={19}
                                        weight="duotone"
                                        aria-hidden="true"
                                    />

                                    <input
                                        id={`${mode}-email`}
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        placeholder="nume@exemplu.ro"
                                        required
                                    />
                                </div>
                            </div>

                            {!isForgot && (
                                <PasswordField
                                    id={`${mode}-password`}
                                    label="Parolă"
                                    visible={passwordVisible}
                                    onToggle={() =>
                                        setPasswordVisible((visible) => !visible)
                                    }
                                />
                            )}

                            {isRegister && (
                                <PasswordField
                                    id="register-confirm-password"
                                    label="Confirmă parola"
                                    confirm
                                    visible={confirmPasswordVisible}
                                    onToggle={() =>
                                        setConfirmPasswordVisible(
                                            (visible) => !visible
                                        )
                                    }
                                />
                            )}

                            {isLogin && (
                                <Link
                                    className="auth-form__forgot-link"
                                    href="/parola-uitata"
                                >
                                    Ai uitat parola?
                                </Link>
                            )}

                            <button
                                className="auth-form__submit"
                                type="submit"
                                disabled={loading}
                            >
                <span>
                  {loading ? "Se procesează..." : content.submit}
                </span>

                                <ArrowRight
                                    size={18}
                                    weight="bold"
                                    aria-hidden="true"
                                />
                            </button>
                        </form>

                        {!isForgot && (
                            <>
                                <div
                                    className="auth-page__divider"
                                    aria-hidden="true"
                                >
                                    <span>sau</span>
                                </div>

                                <button
                                    className="auth-form__google"
                                    type="button"
                                    onClick={handleGoogleClick}
                                    disabled={loading}
                                >
                                    <GoogleLogo
                                        size={20}
                                        weight="bold"
                                        aria-hidden="true"
                                    />

                                    {loading
                                        ? "Se conectează..."
                                        : isRegister
                                            ? "Înregistrează-te cu Google"
                                            : "Autentifică-te cu Google"}
                                </button>
                            </>
                        )}

                        {isLogin && (
                            <p className="auth-page__switch">
                                Nu ai încă un cont?{" "}
                                <Link href="/inregistrare">
                                    Înregistrează-te acum
                                </Link>
                            </p>
                        )}

                        {isRegister && (
                            <p className="auth-page__switch">
                                Ai deja un cont?{" "}
                                <Link href="/autentificare">
                                    Autentifică-te
                                </Link>
                            </p>
                        )}

                        {isForgot && (
                            <p className="auth-page__switch">
                                Ți-ai amintit parola?{" "}
                                <Link href="/autentificare">
                                    Autentifică-te
                                </Link>
                            </p>
                        )}

                        <p className="auth-page__notice" aria-live="polite">
                            {notice}
                        </p>
                    </div>
                </div>
            </section>
        </main>
    );
}
