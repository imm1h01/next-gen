"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
    ArrowLeft,
    ArrowUpRight,
    Check,
    X,
} from "@phosphor-icons/react";

import MentorAvatar from "@/components/mentor-avatar";

export default function TeamDirectory({ members }) {
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        if (!selected) return undefined;

        const closeOnEscape = (event) => {
            if (event.key === "Escape") {
                setSelected(null);
            }
        };

        const previousOverflow = document.body.style.overflow;

        document.addEventListener("keydown", closeOnEscape);
        document.body.style.overflow = "hidden";

        return () => {
            document.removeEventListener("keydown", closeOnEscape);
            document.body.style.overflow = previousOverflow;
        };
    }, [selected]);

    return (
        <main className="team-page">
            {/* INTRO */}
            <section className="team-page__intro">
                <Link className="back-link" href="/">
                    <ArrowLeft
                        size={16}
                        weight="bold"
                        aria-hidden="true"
                    />
                    Înapoi acasă
                </Link>

                <div className="team-page__intro-card">
                    <div>
                        <p className="eyebrow eyebrow--violet">
                            Echipa NEXT GEN
                        </p>

                        <h1>
                            Mentori cu experiență, aproape de tine.
                        </h1>
                    </div>

                    <aside>
                        <p>
                            Noi nu doar predăm materia, noi cunoaștem
                            „spiritul” olimpiadei. Știm ce înseamnă emoția
                            din sala de concurs, știm cum să descifrăm cele
                            mai complexe probleme și, mai ales, știm cum să
                            transformăm efortul în premii. Fiind implicați
                            direct în organizarea competițiilor actuale,
                            oferim elevilor noștri acces la o perspectivă de
                            tip „insider” pe care nicio metodă clasică nu o
                            poate egala.
                        </p>
                    </aside>
                </div>
            </section>

            {/* TEAM */}
            <section
                className="team-page__grid"
                aria-label="Mentorii NEXT GEN"
            >
                {members.map((mentor) => (
                    <article
                        key={mentor.name}
                        className="team-profile"
                    >
                        <MentorAvatar
                            mentor={mentor}
                            className="team-profile__avatar"
                        />

                        <div className="team-profile__content">
                            <p className="eyebrow eyebrow--violet">
                                {mentor.role}
                            </p>

                            <h2>{mentor.name}</h2>

                            <p>{mentor.description}</p>

                            <button
                                type="button"
                                className="button button--neutral"
                                onClick={() => setSelected(mentor)}
                            >
                                Citește profilul

                                <ArrowUpRight
                                    size={16}
                                    weight="bold"
                                    aria-hidden="true"
                                />
                            </button>
                        </div>
                    </article>
                ))}
            </section>

            {/* MODAL */}
            {selected && (
                <div
                    className="mentor-modal-backdrop"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelected(null);
                        }
                    }}
                >
                    <section
                        className="mentor-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="mentor-title"
                    >
                        {/* CLOSE - NU ESTE ÎN ZONA SCROLLABILĂ */}
                        <button
                            type="button"
                            className="mentor-modal__close"
                            onClick={() => setSelected(null)}
                            aria-label="Închide profilul"
                        >
                            <X
                                size={20}
                                weight="bold"
                                aria-hidden="true"
                            />
                        </button>

                        {/* STÂNGA - POZA RĂMÂNE STATICĂ */}
                        <div className="mentor-modal__visual">
                            <MentorAvatar
                                mentor={selected}
                                className="mentor-modal__avatar"
                            />
                        </div>

                        {/* DREAPTA - DOAR AICI EXISTĂ SCROLL */}
                        <div className="mentor-modal__content">
                            <p className="eyebrow eyebrow--violet">
                                {selected.role}
                            </p>

                            <h2 id="mentor-title">
                                {selected.name}
                            </h2>

                            <p className="mentor-modal__description">
                                {selected.description}
                            </p>

                            <div className="mentor-modal__achievements">
                                <p className="eyebrow">
                                    Repere
                                </p>

                                <ul>
                                    {selected.achievements.map(
                                        (achievement) => (
                                            <li key={achievement}>
                                                <Check
                                                    size={16}
                                                    weight="bold"
                                                    aria-hidden="true"
                                                />

                                                <span>
                          {achievement}
                        </span>
                                            </li>
                                        )
                                    )}
                                </ul>
                            </div>
                        </div>
                    </section>
                </div>
            )}
        </main>
    );
}