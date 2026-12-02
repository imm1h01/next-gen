"use client";

import Link from "next/link";
import { DM_Sans, Playfair_Display } from "next/font/google";
import {
    ArrowLeft,
    ArrowRight,
    CheckCircle,
    Sparkle,
} from "@phosphor-icons/react";
import styles from "./enrollment-success.module.css";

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

export default function EnrollmentSuccess() {
    return (
        <main className={`${styles.page} ${sans.className}`}>
            <section
                id="succes"
                className={styles.hero}
                aria-labelledby="success-title"
            >
                <span className={`${styles.blob} ${styles.blobViolet}`} aria-hidden="true" />
                <span className={`${styles.blob} ${styles.blobCoral}`} aria-hidden="true" />
                <span className={`${styles.blob} ${styles.blobTeal}`} aria-hidden="true" />

                <div className={styles.card}>
                    <div className={styles.badge}>
                        <CheckCircle size={38} weight="fill" aria-hidden="true" />
                    </div>

                    <p className={styles.eyebrow}>Cerere trimisă</p>

                    <h1 id="success-title" className={`${display.className} ${styles.title}`}>
                        Cererea ta de înscriere în{" "}
                        <em className={styles.highlight}>NextGen Science Club</em> a fost
                        trimisă cu succes!
                    </h1>

                    <p className={styles.description}>
                        Îți mulțumim pentru încredere! Un mentor din echipa
                        noastră te va contacta în cel mai scurt timp pentru a
                        stabili împreună următorii pași și a-ți confirma locul
                        la cursul ales.
                    </p>

                    <div className={styles.actions}>
                        <Link href="/" className={`${styles.button} ${styles.buttonPrimary}`}>
                            <ArrowLeft size={17} weight="bold" aria-hidden="true" />
                            Înapoi la site
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    );
}