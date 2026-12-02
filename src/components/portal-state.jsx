"use client";

import Link from "next/link";
import { DM_Sans, Playfair_Display } from "next/font/google";
import {
    ArrowClockwise,
    ArrowLeft,
    Sparkle,
    WarningCircle,
} from "@phosphor-icons/react";
import styles from "./portal-state.module.css";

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

function DecorativeBackground() {
    return (
        <>
      <span
          className={`${styles.blob} ${styles.blobViolet}`}
          aria-hidden="true"
      />
            <span
                className={`${styles.blob} ${styles.blobCoral}`}
                aria-hidden="true"
            />
            <span
                className={`${styles.blob} ${styles.blobTeal}`}
                aria-hidden="true"
            />
        </>
    );
}

export function PortalLoading({
                                  label = "Se pregătește spațiul tău...",
                              }) {
    return (
        <main
            className={`${styles.page} ${sans.className}`}
            aria-live="polite"
            aria-busy="true"
        >
            <DecorativeBackground />

            <section
                className={styles.card}
                aria-labelledby="portal-loading-title"
            >
                <div className={styles.loadingBadge} aria-hidden="true">
                    <span className={styles.spinner} />
                    <Sparkle
                        className={styles.loadingSparkle}
                        size={29}
                        weight="fill"
                    />
                </div>

                <p className={styles.eyebrow}>NEXT GEN Science Club</p>

                <h1
                    id="portal-loading-title"
                    className={`${styles.title} ${display.className}`}
                >
                    Pregătim un loc pentru ideile tale.
                </h1>

                <p className={styles.description}>{label}</p>

                <div
                    className={styles.progressTrack}
                    role="progressbar"
                    aria-label={label}
                >
                    <span className={styles.progressValue} />
                </div>

                <p className={styles.loadingHint}>
                    Aproape gata. Îți pregătim spațiul de învățare.
                </p>
            </section>
        </main>
    );
}

export function PortalError({
                                message = "A apărut o problemă neașteptată. Încearcă din nou.",
                            }) {
    return (
        <main className={`${styles.page} ${sans.className}`}>
            <DecorativeBackground />

            <section
                className={styles.card}
                aria-labelledby="portal-error-title"
                role="alert"
            >
                <div className={styles.errorBadge} aria-hidden="true">
                    <WarningCircle size={42} weight="fill" />
                </div>

                <p className={styles.eyebrow}>Conexiune indisponibilă</p>

                <h1
                    id="portal-error-title"
                    className={`${styles.title} ${display.className}`}
                >
                    Se pare că avem nevoie de o mică pauză.
                </h1>

                <p className={styles.description}>
                    Nu am putut deschide platforma NEXT GEN momentan.
                    Verifică conexiunea la internet și încearcă din nou.
                </p>

                {message && (
                    <div className={styles.errorDetails}>
                        <WarningCircle
                            size={18}
                            weight="fill"
                            aria-hidden="true"
                        />
                        <p>{message}</p>
                    </div>
                )}

                <div className={styles.actions}>
                    <button
                        type="button"
                        className={`${styles.button} ${styles.buttonPrimary}`}
                        onClick={() => window.location.reload()}
                    >
                        <ArrowClockwise
                            size={18}
                            weight="bold"
                            aria-hidden="true"
                        />
                        Încearcă din nou
                    </button>

                    <Link
                        href="/"
                        className={`${styles.button} ${styles.buttonOutline}`}
                    >
                        <ArrowLeft
                            size={17}
                            weight="bold"
                            aria-hidden="true"
                        />
                        Înapoi la site
                    </Link>
                </div>

                <p className={styles.footerNote}>
                    <Sparkle size={15} weight="fill" aria-hidden="true" />
                    Spațiul tău de învățare te așteaptă.
                </p>
            </section>
        </main>
    );
}