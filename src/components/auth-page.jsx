"use client";

import Image from "next/image";
import Link from "next/link";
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

const copy = {
  login: {
    eyebrow: "Contul elevului",
    title: "Bine ai revenit.",
    description: "Intră în spațiul tău NEXT GEN pentru materiale, progres și următorul tău obiectiv.",
    submit: "Autentifică-te",
    success: "Autentificarea va fi disponibilă în curând.",
  },
  forgot: {
    eyebrow: "Recuperare cont",
    title: "Ai uitat parola?",
    description: "Nicio problemă. Introdu adresa de e-mail asociată contului și îți vom trimite pașii de resetare.",
    submit: "Trimite linkul de resetare",
    success: "Funcția de resetare a parolei va fi disponibilă în curând.",
  },
  register: {
    eyebrow: "Cont nou",
    title: "Începe cu următorul pas.",
    description: "Creează-ți contul NEXT GEN și păstrează aproape progresul, materialele și provocările tale.",
    submit: "Creează contul",
    success: "Înregistrarea va fi disponibilă în curând.",
  },
};

function PasswordField({ id, label, confirm, visible, onToggle }) {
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
          {visible ? <EyeSlash size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

export default function AuthPage({ mode = "login" }) {
  const content = copy[mode] || copy.login;
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [notice, setNotice] = useState("");
  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";

  function handleSubmit(event) {
    event.preventDefault();
    setNotice(content.success);
  }

  function handleGoogleClick() {
    setNotice("Autentificarea cu Google va fi disponibilă în curând.");
  }

  return (
    <main className={`auth-page auth-page--${mode}`}>
      <span className="auth-page__orb auth-page__orb--one" aria-hidden="true" />
      <span className="auth-page__orb auth-page__orb--two" aria-hidden="true" />
      <section className="auth-page__shell" aria-labelledby="auth-title">
        <div className="auth-page__card">
          <aside className="auth-page__intro">
            <span className="auth-page__sparkle"><Sparkle size={20} weight="fill" aria-hidden="true" /></span>
            <p className="eyebrow">Învățare cu logică</p>
            <h2>Curiozitatea ta are un loc aici.</h2>
            <p>
              Matematică, Fizică și Astronomie explicate cu claritate, într-o comunitate care te ajută să privești mai departe.
            </p>
            <Link href="/" className="auth-page__back-link">
              <ArrowLeft size={17} weight="bold" aria-hidden="true" /> Înapoi la site
            </Link>
          </aside>

          <div className="auth-page__form-panel">
            {!isLogin && (
              <Link className="auth-page__return" href="/autentificare">
                <ArrowLeft size={16} weight="bold" aria-hidden="true" /> Autentificare
              </Link>
            )}
            <header className="auth-page__form-heading">
              <p className="eyebrow eyebrow--violet">{content.eyebrow}</p>
              <h1 id="auth-title">{content.title}</h1>
              <p>{content.description}</p>
            </header>

            <form className="auth-form" onSubmit={handleSubmit} noValidate={false}>
              <div className="auth-form__field">
                <label htmlFor={`${mode}-email`}>Adresă de e-mail</label>
                <div className="auth-form__input-wrap">
                  <EnvelopeSimple size={19} weight="duotone" aria-hidden="true" />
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
                  onToggle={() => setPasswordVisible((visible) => !visible)}
                />
              )}

              {isRegister && (
                <PasswordField
                  id="register-confirm-password"
                  label="Confirmă parola"
                  confirm
                  visible={confirmPasswordVisible}
                  onToggle={() => setConfirmPasswordVisible((visible) => !visible)}
                />
              )}

              {isLogin && (
                <Link className="auth-form__forgot-link" href="/parola-uitata">
                  Ai uitat parola?
                </Link>
              )}

              <button className="auth-form__submit" type="submit">
                <span>{content.submit}</span>
                <ArrowRight size={18} weight="bold" aria-hidden="true" />
              </button>
            </form>

            {!isForgot && (
              <>
                <div className="auth-page__divider" aria-hidden="true"><span>sau</span></div>
                <button className="auth-form__google" type="button" onClick={handleGoogleClick}>
                  <GoogleLogo size={20} weight="bold" aria-hidden="true" />
                  {isRegister ? "Înregistrează-te cu Google" : "Autentifică-te cu Google"}
                </button>
              </>
            )}

            {isLogin && (
              <p className="auth-page__switch">
                Nu ai încă un cont? <Link href="/inregistrare">Înregistrează-te acum</Link>
              </p>
            )}
            {isRegister && (
              <p className="auth-page__switch">
                Ai deja un cont? <Link href="/autentificare">Autentifică-te</Link>
              </p>
            )}
            {isForgot && (
              <p className="auth-page__switch">
                Ți-ai amintit parola? <Link href="/autentificare">Autentifică-te</Link>
              </p>
            )}

            <p className="auth-page__notice" aria-live="polite">{notice}</p>
          </div>
        </div>
      </section>
    </main>
  );
}
