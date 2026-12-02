"use client";

import Image from "next/image";
import {
    BookOpenText,
    CalendarBlank,
    CheckCircle,
    ClockCountdown,
    EnvelopeSimple,
    FloppyDisk,
    GraduationCap,
    ListBullets,
    MagnifyingGlass,
    PencilSimple,
    Phone,
    Plus,
    ShieldCheck,
    SignOut,
    Sparkle,
    Trash,
    UserCheck,
    UserCircle,
    UserMinus,
    UsersThree,
    X,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";

const emptyCourse = {
    title: "",
    subject: "matematica",
    accessPlan: "FOCUS",
    description: "",
    resourceUrl: "",
    published: true,
};

const statusOptions = [
    { id: "active", label: "Aprobă · activ", icon: UserCheck },
    { id: "inactive", label: "Dezactivează", icon: UserMinus },
    { id: "applied", label: "Păstrează în analiză", icon: ClockCountdown },
];

function collectionEntries(collection) {
    if (Array.isArray(collection)) {
        return collection.map((item, index) => [item?.id || item?.uid || String(index), item || {}]);
    }

    return Object.entries(collection || {}).map(([id, item]) => [id, item || {}]);
}

function normalizedStatus(status) {
    const value = String(status || "applied").trim().toLowerCase();

    if (value === "approved" || value === "activ") return "active";
    if (value === "inactiv") return "inactive";
    if (value === "active" || value === "inactive" || value === "applied") return value;

    return "applied";
}

function statusMeta(status) {
    const normalized = normalizedStatus(status);

    return {
        active: { label: "Activ", className: "admin-status--active" },
        inactive: { label: "Inactiv", className: "admin-status--inactive" },
        applied: { label: "În analiză", className: "admin-status--applied" },
    }[normalized];
}

function subjectLabel(subject) {
    const labels = {
        general: "General",
        matematica: "Matematică",
        fizica: "Fizică",
        astronomie: "Astronomie",
    };

    return labels[String(subject || "").toLowerCase()] || subject || "Nespecificat";
}

function enabledSubjects(subjects) {
    return Object.entries(subjects || {})
        .filter(([, enabled]) => Boolean(enabled))
        .map(([subject]) => subjectLabel(subject));
}

function fullName(student) {
    const result = [student?.firstName, student?.lastName].filter(Boolean).join(" ").trim();
    return result || "Elev fără nume";
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("ro-RO", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
}

export default function AdminDashboard({
                                           users = {},
                                           courses = {},
                                           onStatusChange,
                                           onCourseSave,
                                           onCourseDelete,
                                           onStudentSelect,
                                           onSignOut,
                                           isSaving = false,
                                       }) {
    const [query, setQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [selectedStudentId, setSelectedStudentId] = useState(null);
    const [editingCourseId, setEditingCourseId] = useState(null);
    const [courseForm, setCourseForm] = useState(emptyCourse);
    const [pendingAction, setPendingAction] = useState("");
    const [notice, setNotice] = useState("");

    const studentEntries = useMemo(() => collectionEntries(users), [users]);
    const courseEntries = useMemo(() => collectionEntries(courses), [courses]);

    const totals = useMemo(() => {
        return studentEntries.reduce(
            (summary, [, student]) => {
                summary[normalizedStatus(student.status)] += 1;
                return summary;
            },
            { active: 0, inactive: 0, applied: 0 },
        );
    }, [studentEntries]);

    const filteredStudents = useMemo(() => {
        const term = query.trim().toLocaleLowerCase("ro-RO");

        return studentEntries.filter(([, student]) => {
            const statusMatches = statusFilter === "all" || normalizedStatus(student.status) === statusFilter;
            if (!statusMatches) return false;
            if (!term) return true;

            const searchable = [
                fullName(student),
                student.childEmail,
                student.parentEmail,
                student.scoala,
                student.clasa,
                student.plan,
            ]
                .filter(Boolean)
                .join(" ")
                .toLocaleLowerCase("ro-RO");

            return searchable.includes(term);
        });
    }, [query, statusFilter, studentEntries]);

    const selectedEntry =
        filteredStudents.find(([id]) => id === selectedStudentId) || filteredStudents[0] || null;
    const selectedStudent = selectedEntry?.[1] || null;
    const selectedStudentKey = selectedEntry?.[0] || null;

    function selectStudent(id, student) {
        setSelectedStudentId(id);
        onStudentSelect?.(id, student);
    }

    async function changeStatus(nextStatus) {
        if (!selectedStudentKey || !onStatusChange) return;

        setPendingAction("status-" + nextStatus);
        setNotice("");

        try {
            await onStatusChange(selectedStudentKey, nextStatus);
            setNotice("Statutul elevului a fost actualizat.");
        } catch {
            setNotice("Nu am putut actualiza statutul. Încearcă din nou.");
        } finally {
            setPendingAction("");
        }
    }

    function beginCourseEdit(courseId, course) {
        setEditingCourseId(courseId);
        setCourseForm({
            title: course.title || "",
            subject: course.subject || "matematica",
            accessPlan: (course.accessPlan || course.plan || "FOCUS") === "TOȚI" || (course.accessPlan || course.plan || "FOCUS") === "ALL"
                ? "ALL"
                : course.accessPlan || course.plan || "FOCUS",
            description: course.description || "",
            resourceUrl: course.resourceUrl || course.url || "",
            published: course.published !== false,
        });
        setNotice("");
    }

    function cancelCourseEdit() {
        setEditingCourseId(null);
        setCourseForm(emptyCourse);
        setNotice("");
    }

    async function submitCourse(event) {
        event.preventDefault();
        if (!courseForm.title.trim() || !onCourseSave) return;

        setPendingAction("course-save");
        setNotice("");

        const coursePayload = {
            title: courseForm.title.trim(),
            subject: courseForm.subject,
            plan: courseForm.accessPlan,
            accessPlan: courseForm.accessPlan,
            description: courseForm.description.trim(),
            resourceUrl: courseForm.resourceUrl.trim(),
            published: courseForm.published,
            updatedAt: Date.now(),
        };

        if (editingCourseId) {
            coursePayload.id = editingCourseId;
        } else {
            coursePayload.createdAt = Date.now();
        }

        try {
            await onCourseSave(coursePayload);
            setNotice(editingCourseId ? "Cursul a fost actualizat." : "Cursul a fost adăugat.");
            setEditingCourseId(null);
            setCourseForm(emptyCourse);
        } catch {
            setNotice("Nu am putut salva cursul. Încearcă din nou.");
        } finally {
            setPendingAction("");
        }
    }

    async function removeCourse(courseId) {
        if (!onCourseDelete) return;

        setPendingAction("course-delete-" + courseId);
        setNotice("");

        try {
            await onCourseDelete(courseId);
            if (editingCourseId === courseId) cancelCourseEdit();
            setNotice("Cursul a fost șters.");
        } catch {
            setNotice("Nu am putut șterge cursul. Încearcă din nou.");
        } finally {
            setPendingAction("");
        }
    }

    const statusCards = [
        { id: "applied", label: "Cereri în analiză", icon: ClockCountdown, value: totals.applied },
        { id: "active", label: "Elevi activi", icon: UserCheck, value: totals.active },
        { id: "inactive", label: "Conturi inactive", icon: UserMinus, value: totals.inactive },
    ];

    return (
        <main className="admin-dashboard">
            <div className="admin-dashboard__ambient admin-dashboard__ambient--violet" aria-hidden="true" />
            <div className="admin-dashboard__ambient admin-dashboard__ambient--pink" aria-hidden="true" />

            <div className="admin-dashboard__shell">
                <header className="admin-dashboard__header">
                    <div className="admin-dashboard__brand">
                        <Image
                            src="/brand/logo.png"
                            alt="NEXT GEN Science Club"
                            width={56}
                            height={56}
                            className="admin-dashboard__logo"
                            priority
                        />
                        <div>
                            <p className="admin-dashboard__eyebrow">
                                NEXT GEN Science Club
                            </p>
                            <h1>Panou de administrare</h1>
                        </div>
                    </div>

                    <div className="admin-dashboard__header-actions">
                        {onSignOut && (
                            <button type="button" className="admin-dashboard__sign-out" onClick={onSignOut}>
                                <SignOut size={18} weight="bold" aria-hidden="true" />
                                <span>Deconectare</span>
                            </button>
                        )}
                    </div>
                </header>

                <section className="admin-dashboard__stats" aria-label="Rezumat elevi">
                    {statusCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <button
                                key={card.id}
                                type="button"
                                className={
                                    "admin-stat" + (statusFilter === card.id ? " admin-stat--selected" : "")
                                }
                                onClick={() => setStatusFilter(card.id)}
                            >
                                <span className="admin-stat__icon"><Icon size={21} weight="duotone" /></span>
                                <span className="admin-stat__content">
                  <strong>{card.value}</strong>
                  <small>{card.label}</small>
                </span>
                            </button>
                        );
                    })}
                </section>

                <section className="admin-dashboard__workspace" aria-label="Gestionare elevi">
                    <div className="admin-students">
                        <div className="admin-section-heading">
                            <div>
                                <p className="admin-section-heading__eyebrow">Elevi & aplicații</p>
                                <h2>Comunitatea NEXT GEN</h2>
                            </div>
                            <span className="admin-section-heading__count">
                <UsersThree size={17} weight="duotone" aria-hidden="true" />
                                {filteredStudents.length} afișați
              </span>
                        </div>

                        <label className="admin-search">
                            <MagnifyingGlass size={19} weight="bold" aria-hidden="true" />
                            <span className="admin-sr-only">Caută un elev</span>
                            <input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Caută după nume, e-mail, liceu sau plan…"
                            />
                            {query && (
                                <button type="button" aria-label="Șterge căutarea" onClick={() => setQuery("")}>
                                    <X size={16} weight="bold" />
                                </button>
                            )}
                        </label>

                        <div className="admin-filters" aria-label="Filtrează după statut">
                            {[
                                { id: "all", label: "Toți" },
                                { id: "applied", label: "În analiză" },
                                { id: "active", label: "Activi" },
                                { id: "inactive", label: "Inactivi" },
                            ].map((filter) => (
                                <button
                                    key={filter.id}
                                    type="button"
                                    className={statusFilter === filter.id ? "admin-filter admin-filter--selected" : "admin-filter"}
                                    onClick={() => setStatusFilter(filter.id)}
                                >
                                    {filter.label}
                                </button>
                            ))}
                        </div>

                        <div className="admin-student-list">
                            {filteredStudents.length ? (
                                filteredStudents.map(([id, student]) => {
                                    const state = statusMeta(student.status);
                                    const isSelected = id === selectedStudentKey;
                                    const initials = fullName(student)
                                        .split(" ")
                                        .map((part) => part.charAt(0))
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase();

                                    return (
                                        <button
                                            key={id}
                                            type="button"
                                            className={isSelected ? "admin-student admin-student--selected" : "admin-student"}
                                            onClick={() => selectStudent(id, student)}
                                        >
                                            <span className="admin-student__avatar">{initials}</span>
                                            <span className="admin-student__copy">
                        <strong>{fullName(student)}</strong>
                        <small>{student.scoala || "Școală nespecificată"} · Clasa {student.clasa || "—"}</small>
                      </span>
                                            <span className={"admin-status " + state.className}>{state.label}</span>
                                        </button>
                                    );
                                })
                            ) : (
                                <div className="admin-empty">
                                    <UserCircle size={36} weight="duotone" aria-hidden="true" />
                                    <strong>Nu am găsit niciun elev</strong>
                                    <span>Încearcă un alt nume sau resetează filtrul de statut.</span>
                                    <button type="button" onClick={() => { setQuery(""); setStatusFilter("all"); }}>
                                        Resetează filtrele
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    <aside className="admin-student-details" aria-live="polite">
                        {selectedStudent ? (
                            <>
                                <div className="admin-student-details__head">
                  <span className="admin-student-details__avatar">
                    {fullName(selectedStudent)
                        .split(" ")
                        .map((part) => part.charAt(0))
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                  </span>
                                    <div>
                                        <p className="admin-section-heading__eyebrow">Profil elev</p>
                                        <h2>{fullName(selectedStudent)}</h2>
                                        <span className={"admin-status " + statusMeta(selectedStudent.status).className}>
                      {statusMeta(selectedStudent.status).label}
                    </span>
                                    </div>
                                </div>

                                <div className="admin-detail-grid">
                                    <div>
                                        <span><GraduationCap size={17} weight="duotone" /> Parcurs</span>
                                        <strong>{selectedStudent.scoala || "—"} · Clasa {selectedStudent.clasa || "—"}</strong>
                                    </div>
                                    <div>
                                        <span><CalendarBlank size={17} weight="duotone" /> Cerere trimisă</span>
                                        <strong>{formatDate(selectedStudent.createdAt)}</strong>
                                    </div>
                                    <div>
                                        <span><BookOpenText size={17} weight="duotone" /> Program</span>
                                        <strong>{selectedStudent.plan || "—"}</strong>
                                    </div>
                                </div>

                                <div className="admin-detail-block">
                                    <h3>Materii selectate</h3>
                                    <div className="admin-chip-list">
                                        {enabledSubjects(selectedStudent.subjects).length ? (
                                            enabledSubjects(selectedStudent.subjects).map((subject) => (
                                                <span key={subject} className="admin-chip">{subject}</span>
                                            ))
                                        ) : (
                                            <span className="admin-detail-muted">Nicio materie selectată.</span>
                                        )}
                                    </div>
                                </div>

                                <div className="admin-contact-grid">
                                    <div>
                                        <p>Contact elev</p>
                                        <a href={selectedStudent.childEmail ? "mailto:" + selectedStudent.childEmail : undefined}>
                                            <EnvelopeSimple size={16} weight="duotone" />
                                            {selectedStudent.childEmail || "E-mail nespecificat"}
                                        </a>
                                        <a href={selectedStudent.childPhone ? "tel:" + selectedStudent.childPhone : undefined}>
                                            <Phone size={16} weight="duotone" />
                                            {selectedStudent.childPhone || "Telefon nespecificat"}
                                        </a>
                                    </div>
                                    <div>
                                        <p>Contact părinte</p>
                                        <a href={selectedStudent.parentEmail ? "mailto:" + selectedStudent.parentEmail : undefined}>
                                            <EnvelopeSimple size={16} weight="duotone" />
                                            {selectedStudent.parentEmail || "E-mail nespecificat"}
                                        </a>
                                        <a href={selectedStudent.parentPhone ? "tel:" + selectedStudent.parentPhone : undefined}>
                                            <Phone size={16} weight="duotone" />
                                            {selectedStudent.parentPhone || "Telefon nespecificat"}
                                        </a>
                                    </div>
                                </div>

                                <div className="admin-status-actions">
                                    <p>Actualizează accesul</p>
                                    <div>
                                        {statusOptions.map((option) => {
                                            const Icon = option.icon;
                                            const isCurrent = normalizedStatus(selectedStudent.status) === option.id;
                                            const isPending = pendingAction === "status-" + option.id || isSaving;

                                            return (
                                                <button
                                                    key={option.id}
                                                    type="button"
                                                    disabled={isCurrent || isPending || !onStatusChange}
                                                    className={"admin-status-action admin-status-action--" + option.id}
                                                    onClick={() => changeStatus(option.id)}
                                                >
                                                    <Icon size={16} weight={option.id === "active" ? "fill" : "bold"} aria-hidden="true" />
                                                    {isCurrent ? "Statut curent" : option.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="admin-empty admin-empty--details">
                                <UsersThree size={42} weight="duotone" aria-hidden="true" />
                                <strong>Selectează un elev</strong>
                                <span>Detaliile cererii și opțiunile de aprobare apar aici.</span>
                            </div>
                        )}
                    </aside>
                </section>

                <section className="admin-courses" aria-label="Gestionare cursuri">
                    <div className="admin-section-heading admin-section-heading--courses">
                        <div>
                            <p className="admin-section-heading__eyebrow">Bibliotecă de cursuri</p>
                            <h2>Construiește experiența de învățare</h2>
                        </div>
                        <span className="admin-section-heading__count">
              <BookOpenText size={17} weight="duotone" aria-hidden="true" />
                            {courseEntries.length} cursuri
            </span>
                    </div>

                    <div className="admin-courses__layout">
                        <form className="admin-course-form" onSubmit={submitCourse}>
                            <div className="admin-course-form__heading">
                                <span><Plus size={20} weight="bold" /></span>
                                <div>
                                    <h3>{editingCourseId ? "Editează cursul" : "Adaugă un curs"}</h3>
                                    <p>Definește cui îi este disponibil conținutul.</p>
                                </div>
                            </div>

                            <label>
                                Titlul cursului
                                <input
                                    required
                                    value={courseForm.title}
                                    onChange={(event) => setCourseForm((current) => ({ ...current, title: event.target.value }))}
                                    placeholder="Ex. Vectori: de la teorie la performanță"
                                />
                            </label>

                            <div className="admin-course-form__row">
                                <label>
                                    Materie
                                    <select
                                        value={courseForm.subject}
                                        onChange={(event) => setCourseForm((current) => ({ ...current, subject: event.target.value }))}
                                    >
                                        <option value="general">General</option>
                                        <option value="matematica">Matematică</option>
                                        <option value="fizica">Fizică</option>
                                        <option value="astronomie">Astronomie</option>
                                    </select>
                                </label>
                                <label>
                                    Acces pentru
                                    <select
                                        value={courseForm.accessPlan}
                                        onChange={(event) => setCourseForm((current) => ({ ...current, accessPlan: event.target.value }))}
                                    >
                                        <option value="FOCUS">FOCUS</option>
                                        <option value="ELITE">ELITE</option>
                                        <option value="ALL">FOCUS + ELITE</option>
                                    </select>
                                </label>
                            </div>

                            <label>
                                Descriere scurtă
                                <textarea
                                    value={courseForm.description}
                                    onChange={(event) => setCourseForm((current) => ({ ...current, description: event.target.value }))}
                                    placeholder="Ce va învăța elevul în acest curs?"
                                    rows={3}
                                />
                            </label>

                            <label>
                                Link către resursă
                                <input
                                    type="url"
                                    value={courseForm.resourceUrl}
                                    onChange={(event) => setCourseForm((current) => ({ ...current, resourceUrl: event.target.value }))}
                                    placeholder="https://…"
                                />
                            </label>

                            <label className="admin-course-form__published">
                                <input
                                    type="checkbox"
                                    checked={courseForm.published}
                                    onChange={(event) => setCourseForm((current) => ({ ...current, published: event.target.checked }))}
                                />
                                <span>
                  <strong>Publică imediat</strong>
                  <small>Elevii eligibili îl pot vedea în biblioteca lor.</small>
                </span>
                            </label>

                            <div className="admin-course-form__actions">
                                {editingCourseId && (
                                    <button type="button" className="admin-course-form__cancel" onClick={cancelCourseEdit}>
                                        Anulează
                                    </button>
                                )}
                                <button type="submit" disabled={pendingAction === "course-save" || isSaving}>
                                    <FloppyDisk size={17} weight="bold" aria-hidden="true" />
                                    {pendingAction === "course-save" || isSaving
                                        ? "Se salvează…"
                                        : editingCourseId
                                            ? "Salvează modificările"
                                            : "Publică cursul"}
                                </button>
                            </div>
                        </form>

                        <div className="admin-course-list">
                            {courseEntries.length ? (
                                courseEntries.map(([id, course]) => (
                                    <article key={id} className="admin-course">
                                        <div className="admin-course__icon"><BookOpenText size={22} weight="duotone" /></div>
                                        <div className="admin-course__copy">
                                            <div>
                                                <span>{subjectLabel(course.subject)}</span>
                                                <span>{course.plan === "TOȚI" || course.accessPlan === "TOȚI" || course.plan === "ALL" ? "FOCUS + ELITE" : course.accessPlan || course.plan || "FOCUS"}</span>
                                                <span>{course.published === false ? "Ciornă" : "Publicat"}</span>
                                            </div>
                                            <h3>{course.title || "Curs fără titlu"}</h3>
                                            {course.description && <p>{course.description}</p>}
                                            {course.resourceUrl && (
                                                <a href={course.resourceUrl} target="_blank" rel="noreferrer">
                                                    Deschide resursa
                                                </a>
                                            )}
                                        </div>
                                        <div className="admin-course__actions">
                                            <button type="button" aria-label="Editează cursul" onClick={() => beginCourseEdit(id, course)}>
                                                <PencilSimple size={18} weight="bold" />
                                            </button>
                                            <button
                                                type="button"
                                                aria-label="Șterge cursul"
                                                disabled={pendingAction === "course-delete-" + id || !onCourseDelete}
                                                onClick={() => removeCourse(id)}
                                            >
                                                <Trash size={18} weight="bold" />
                                            </button>
                                        </div>
                                    </article>
                                ))
                            ) : (
                                <div className="admin-course-list__empty">
                                    <ListBullets size={36} weight="duotone" aria-hidden="true" />
                                    <strong>Biblioteca este pregătită pentru primul curs.</strong>
                                    <span>Adaugă un titlu, materia și planul care primește acces.</span>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {notice && (
                    <p className="admin-notice" role="status">
                        <CheckCircle size={18} weight="fill" aria-hidden="true" />
                        {notice}
                    </p>
                )}
            </div>

            <style jsx>{`
                .admin-dashboard {
                    position: relative;
                    min-height: 100vh;
                    overflow: hidden;
                    padding: 116px 20px 86px;
                    color: var(--ink, #1d1d1c);
                    background: #f8f7f2;
                }

                .admin-dashboard *,
                .admin-dashboard *::before,
                .admin-dashboard *::after { box-sizing: border-box; }

                .admin-dashboard button,
                .admin-dashboard input,
                .admin-dashboard select,
                .admin-dashboard textarea { font: inherit; }

                .admin-dashboard__ambient {
                    position: absolute;
                    z-index: 0;
                    width: min(52vw, 700px);
                    aspect-ratio: 1;
                    border-radius: 50%;
                    filter: blur(42px);
                    opacity: 0.24;
                    pointer-events: none;
                }

                .admin-dashboard__ambient--violet { top: -270px; left: -210px; background: #b26bf5; }
                .admin-dashboard__ambient--pink { top: 28%; right: -340px; background: #f788d2; }

                .admin-dashboard__shell {
                    position: relative;
                    z-index: 1;
                    width: min(100%, 1220px);
                    margin: 0 auto;
                }

                .admin-dashboard__header,
                .admin-dashboard__brand,
                .admin-dashboard__secure,
                .admin-stat,
                .admin-section-heading,
                .admin-section-heading__count,
                .admin-search,
                .admin-student,
                .admin-student-details__head,
                .admin-detail-grid span,
                .admin-contact-grid a,
                .admin-status-actions > div,
                .admin-course-form__heading,
                .admin-course-form__heading > span,
                .admin-course-form__actions,
                .admin-course,
                .admin-course__icon,
                .admin-course__copy > div,
                .admin-course__actions,
                .admin-notice { display: flex; align-items: center; }

                .admin-dashboard__header { justify-content: space-between; gap: 20px; margin-bottom: 30px; }
                .admin-dashboard__header-actions { display: flex; align-items: center; gap: 10px; }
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
                    font-size: 0.82rem;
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
                .admin-dashboard__sign-out :global(svg) { position: relative; z-index: 1; }
                .admin-dashboard__sign-out:hover {
                    color: #fff;
                    border-color: #8200db;
                    background: linear-gradient(135deg, #9418e6 0%, #7100c0 100%);
                    box-shadow: 0 12px 26px rgb(130 0 219 / 24%);
                    transform: translateY(-2px);
                }
                .admin-dashboard__sign-out:hover::before { transform: translateX(130%); }
                .admin-dashboard__sign-out:hover :global(svg) { transform: translateX(2px); }
                .admin-dashboard__sign-out :global(svg) { flex: 0 0 auto; transition: transform 180ms ease; }
                .admin-dashboard__sign-out:active { transform: translateY(0) scale(0.985); }
                .admin-dashboard__sign-out:focus-visible { outline: 3px solid rgb(130 0 219 / 32%); outline-offset: 3px; }
                .admin-dashboard__brand { gap: 13px; min-width: 0; }
                .admin-dashboard__logo { flex: 0 0 auto; width: 56px; height: 56px; object-fit: contain; }
                .admin-dashboard__eyebrow,
                .admin-section-heading__eyebrow {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    margin: 0;
                    color: #8200db;
                    font-size: 0.69rem;
                    font-weight: 800;
                    letter-spacing: 0.09em;
                    line-height: 1.3;
                    text-transform: uppercase;
                }
                .admin-dashboard h1,
                .admin-dashboard h2,
                .admin-dashboard h3 { font-family: var(--display, Georgia, serif); font-weight: 400; }
                .admin-dashboard h1 { margin: 4px 0 0; font-size: clamp(2rem, 4vw, 3rem); line-height: 0.95; letter-spacing: -0.052em; }
                .admin-dashboard__secure {
                    flex: 0 0 auto;
                    gap: 8px;
                    padding: 9px 12px;
                    color: #51316d;
                    border: 1px solid rgb(130 0 219 / 14%);
                    border-radius: 999px;
                    background: rgb(255 255 255 / 68%);
                    box-shadow: 0 8px 20px rgb(51 23 76 / 6%);
                    font-size: 0.78rem;
                    font-weight: 700;
                    backdrop-filter: blur(12px);
                }
                .admin-dashboard__secure :global(svg) { color: #8200db; }

                .admin-dashboard__stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-bottom: 16px; }
                .admin-stat {
                    gap: 13px;
                    min-height: 94px;
                    padding: 16px;
                    border: 1px solid #ded9e3;
                    border-radius: 17px;
                    background: rgb(255 255 255 / 81%);
                    box-shadow: 0 12px 28px rgb(42 25 58 / 5%);
                    color: inherit;
                    text-align: left;
                    cursor: pointer;
                    transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
                }
                .admin-stat:hover,
                .admin-stat--selected { transform: translateY(-2px); border-color: #b26bf5; box-shadow: 0 16px 30px rgb(130 0 219 / 11%); }
                .admin-stat__icon {
                    display: grid;
                    width: 46px;
                    height: 46px;
                    flex: 0 0 auto;
                    place-items: center;
                    color: #8200db;
                    border-radius: 13px;
                    background: #f3e8ff;
                }
                .admin-stat:nth-child(2) .admin-stat__icon { color: #177448; background: #dcfce7; }
                .admin-stat:nth-child(3) .admin-stat__icon { color: #ae3442; background: #fee8eb; }
                .admin-stat__content { display: grid; gap: 3px; }
                .admin-stat strong { font-size: 1.55rem; line-height: 1; letter-spacing: -0.05em; }
                .admin-stat small { color: #6a6270; font-size: 0.8rem; font-weight: 650; }

                .admin-dashboard__workspace { display: grid; grid-template-columns: minmax(0, 1.04fr) minmax(360px, 0.96fr); gap: 16px; }
                .admin-students,
                .admin-student-details,
                .admin-courses {
                    border: 1px solid #ddd8e2;
                    border-radius: 20px;
                    background: rgb(255 255 255 / 86%);
                    box-shadow: 0 14px 35px rgb(45 27 62 / 6%);
                    backdrop-filter: blur(14px);
                }
                .admin-students { padding: 23px; }
                .admin-section-heading { justify-content: space-between; gap: 20px; }
                .admin-section-heading h2 { margin: 5px 0 0; font-size: clamp(1.75rem, 2.5vw, 2.35rem); line-height: 0.95; letter-spacing: -0.05em; }
                .admin-section-heading__count {
                    flex: 0 0 auto;
                    gap: 6px;
                    padding: 8px 10px;
                    color: #5a5060;
                    border: 1px solid #e5e0e8;
                    border-radius: 999px;
                    background: #faf9fb;
                    font-size: 0.76rem;
                    font-weight: 700;
                }

                .admin-search {
                    gap: 9px;
                    margin-top: 22px;
                    padding: 0 12px;
                    color: #766d7b;
                    border: 1px solid #ddd7e3;
                    border-radius: 12px;
                    background: #fbfaff;
                    transition: border-color 160ms ease, box-shadow 160ms ease;
                }
                .admin-search:focus-within { border-color: #a55ceb; box-shadow: 0 0 0 4px rgb(178 107 245 / 12%); }
                .admin-search input { width: 100%; height: 47px; min-width: 0; border: 0; outline: 0; color: #302837; background: transparent; font-size: 0.88rem; }
                .admin-search input::placeholder { color: #9c95a1; }
                .admin-search button,
                .admin-course__actions button { display: grid; width: 30px; height: 30px; flex: 0 0 auto; padding: 0; place-items: center; border: 0; border-radius: 9px; color: #766d7b; background: transparent; cursor: pointer; }
                .admin-search button:hover { color: #4b3a58; background: #efecf2; }
                .admin-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; }

                .admin-filters { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 13px; }
                .admin-filter {
                    padding: 7px 10px;
                    border: 1px solid #e1dce5;
                    border-radius: 999px;
                    color: #675f6c;
                    background: #fff;
                    font-size: 0.76rem;
                    font-weight: 700;
                    cursor: pointer;
                    transition: color 160ms ease, background 160ms ease, border-color 160ms ease;
                }
                .admin-filter:hover,
                .admin-filter--selected { color: #fff; border-color: #8200db; background: #8200db; }

                .admin-student-list { display: grid; gap: 8px; max-height: 480px; margin-top: 16px; overflow: auto; padding-right: 3px; }
                .admin-student {
                    justify-content: flex-start;
                    gap: 10px;
                    width: 100%;
                    min-width: 0;
                    padding: 11px;
                    border: 1px solid transparent;
                    border-radius: 14px;
                    color: inherit;
                    background: transparent;
                    text-align: left;
                    cursor: pointer;
                    transition: border-color 160ms ease, background 160ms ease;
                }
                .admin-student:hover { border-color: #e1d9e8; background: #fbf9fd; }
                .admin-student--selected { border-color: #d2acef; background: #f7efff; }
                .admin-student__avatar,
                .admin-student-details__avatar {
                    display: grid;
                    flex: 0 0 auto;
                    place-items: center;
                    color: #fff;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #7100c0, #d778f1);
                    font-weight: 800;
                    letter-spacing: -0.05em;
                }
                .admin-student__avatar { width: 39px; height: 39px; font-size: 0.78rem; }
                .admin-student__copy { display: grid; min-width: 0; gap: 3px; }
                .admin-student__copy strong { overflow: hidden; font-size: 0.89rem; font-weight: 760; text-overflow: ellipsis; white-space: nowrap; }
                .admin-student__copy small { overflow: hidden; color: #776f7b; font-size: 0.75rem; font-weight: 550; text-overflow: ellipsis; white-space: nowrap; }
                .admin-status { flex: 0 0 auto; margin-left: auto; padding: 5px 8px; border-radius: 999px; font-size: 0.68rem; font-weight: 800; white-space: nowrap; }
                .admin-status--active { color: #167048; background: #dcfce7; }
                .admin-status--inactive { color: #a0343d; background: #fee8eb; }
                .admin-status--applied { color: #6a3c92; background: #f2e5ff; }

                .admin-student-details { padding: 25px; }
                .admin-student-details__head { gap: 14px; }
                .admin-student-details__avatar { width: 58px; height: 58px; font-size: 1rem; }
                .admin-student-details h2 { margin: 4px 0 7px; font-size: clamp(1.8rem, 3.2vw, 2.5rem); line-height: 0.91; letter-spacing: -0.052em; }
                .admin-student-details__head .admin-status { display: inline-block; margin: 0; }
                .admin-detail-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 25px; }
                .admin-detail-grid > div { min-width: 0; padding: 11px; border-radius: 13px; background: #faf8fc; }
                .admin-detail-grid span { gap: 5px; color: #796f7d; font-size: 0.67rem; font-weight: 750; }
                .admin-detail-grid strong { display: block; margin-top: 7px; overflow: hidden; color: #34293d; font-size: 0.78rem; line-height: 1.35; text-overflow: ellipsis; white-space: nowrap; }
                .admin-detail-block { margin-top: 21px; }
                .admin-detail-block h3,
                .admin-status-actions > p { margin: 0 0 9px; color: #4a404e; font-family: inherit; font-size: 0.76rem; font-weight: 800; letter-spacing: 0.015em; }
                .admin-chip-list { display: flex; flex-wrap: wrap; gap: 7px; }
                .admin-chip { padding: 6px 9px; color: #5a287e; border: 1px solid #e4cafc; border-radius: 999px; background: #f8efff; font-size: 0.73rem; font-weight: 720; }
                .admin-detail-muted { color: #807682; font-size: 0.78rem; }
                .admin-contact-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; margin-top: 21px; padding-top: 20px; border-top: 1px solid #ece8ed; }
                .admin-contact-grid p { margin: 0 0 8px; color: #715d7d; font-size: 0.69rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
                .admin-contact-grid a { min-width: 0; gap: 7px; margin: 5px 0; overflow: hidden; color: #564d5a; font-size: 0.74rem; font-weight: 580; text-overflow: ellipsis; white-space: nowrap; }
                .admin-contact-grid a:hover { color: #8200db; text-decoration: underline; text-underline-offset: 3px; }
                .admin-contact-grid :global(svg) { flex: 0 0 auto; color: #8200db; }
                .admin-status-actions { margin-top: 23px; padding: 15px; border-radius: 15px; background: linear-gradient(135deg, #f6edff, #fff8fc); }
                .admin-status-actions > p { color: #552780; }
                .admin-status-actions > div { flex-wrap: wrap; gap: 7px; }
                .admin-status-action {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    min-height: 34px;
                    padding: 7px 9px;
                    border: 1px solid transparent;
                    border-radius: 10px;
                    font-size: 0.72rem;
                    font-weight: 800;
                    cursor: pointer;
                    transition: transform 160ms ease, box-shadow 160ms ease, opacity 160ms ease;
                }
                .admin-status-action:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 7px 14px rgb(61 23 88 / 13%); }
                .admin-status-action:disabled { opacity: 0.52; cursor: default; }
                .admin-status-action--active { color: #fff; background: #187249; }
                .admin-status-action--inactive { color: #a0343d; border-color: #f3c8cf; background: #fff; }
                .admin-status-action--applied { color: #65388a; border-color: #dcb9fb; background: #fff; }

                .admin-empty { display: grid; justify-items: center; gap: 7px; padding: 44px 18px; color: #746b77; text-align: center; }
                .admin-empty :global(svg) { color: #9a4ce0; }
                .admin-empty strong { color: #423847; font-size: 0.91rem; }
                .admin-empty span { max-width: 250px; font-size: 0.8rem; line-height: 1.5; }
                .admin-empty button { margin-top: 7px; padding: 7px 10px; border: 0; border-radius: 9px; color: #fff; background: #8200db; font-size: 0.75rem; font-weight: 800; cursor: pointer; }
                .admin-empty--details { min-height: 350px; align-content: center; }

                .admin-courses { margin-top: 16px; padding: 25px; }
                .admin-section-heading--courses { margin-bottom: 20px; }
                .admin-courses__layout { display: grid; grid-template-columns: minmax(280px, 0.72fr) minmax(0, 1.28fr); gap: 20px; }
                .admin-course-form { display: grid; align-content: start; gap: 13px; padding: 19px; border: 1px solid #e2d9e8; border-radius: 16px; background: #fbf9fd; }
                .admin-course-form__heading { gap: 10px; margin-bottom: 2px; }
                .admin-course-form__heading > span { justify-content: center; width: 37px; height: 37px; flex: 0 0 auto; color: #8200db; border-radius: 11px; background: #f0ddff; }
                .admin-course-form h3 { margin: 0; font-size: 1.4rem; letter-spacing: -0.04em; }
                .admin-course-form__heading p { margin: 3px 0 0; color: #766c7a; font-size: 0.73rem; line-height: 1.35; }
                .admin-course-form label { display: grid; gap: 6px; color: #4b424e; font-size: 0.74rem; font-weight: 780; }
                .admin-course-form input,
                .admin-course-form select,
                .admin-course-form textarea {
                    width: 100%;
                    border: 1px solid #ddd6e2;
                    border-radius: 10px;
                    outline: 0;
                    color: #332939;
                    background: #fff;
                    font-size: 0.81rem;
                    font-weight: 530;
                    transition: border-color 150ms ease, box-shadow 150ms ease;
                }
                .admin-course-form input,
                .admin-course-form select { height: 41px; padding: 0 10px; }
                .admin-course-form textarea { min-height: 75px; padding: 9px 10px; resize: vertical; }
                .admin-course-form input:focus,
                .admin-course-form select:focus,
                .admin-course-form textarea:focus { border-color: #a55ceb; box-shadow: 0 0 0 3px rgb(178 107 245 / 12%); }
                .admin-course-form label.admin-course-form__published {
                    display: flex;
                    flex-direction: row;
                    align-items: center;
                    gap: 12px;
                    width: 100%;
                    min-width: 0;
                    padding: 12px 13px;
                    border: 1px solid #e3d8ec;
                    border-radius: 12px;
                    color: #423549;
                    background: #fff;
                    cursor: pointer;
                    transition: border-color 160ms ease, background 160ms ease, box-shadow 160ms ease;
                }
                .admin-course-form label.admin-course-form__published:hover {
                    border-color: #c9a0e8;
                    box-shadow: 0 5px 16px rgb(77 32 103 / 6%);
                }
                .admin-course-form label.admin-course-form__published:has(input:checked) {
                    border-color: #d7b7f2;
                    background: linear-gradient(135deg, #fff 0%, #fbf6ff 100%);
                }
                .admin-course-form label.admin-course-form__published > input[type="checkbox"] {
                    display: grid;
                    flex: 0 0 19px;
                    place-content: center;
                    width: 19px;
                    min-width: 19px;
                    height: 19px;
                    margin: 0;
                    padding: 0;
                    appearance: none;
                    border: 1.5px solid #c8b9d3;
                    border-radius: 5px;
                    background: #fff;
                    cursor: pointer;
                    transition: border-color 160ms ease, background 160ms ease, box-shadow 160ms ease;
                }
                .admin-course-form label.admin-course-form__published > input[type="checkbox"]::after {
                    width: 5px;
                    height: 9px;
                    border: solid #fff;
                    border-width: 0 2px 2px 0;
                    content: "";
                    transform: rotate(45deg) scale(0);
                    transition: transform 120ms ease;
                }
                .admin-course-form label.admin-course-form__published > input[type="checkbox"]:checked {
                    border-color: #8200db;
                    background: #8200db;
                    box-shadow: 0 3px 8px rgb(130 0 219 / 22%);
                }
                .admin-course-form label.admin-course-form__published > input[type="checkbox"]:checked::after {
                    transform: rotate(45deg) scale(1);
                }
                .admin-course-form label.admin-course-form__published > input[type="checkbox"]:focus-visible {
                    outline: 3px solid rgb(130 0 219 / 22%);
                    outline-offset: 3px;
                }
                .admin-course-form__published > span {
                    display: grid;
                    flex: 1 1 auto;
                    min-width: 0;
                    gap: 3px;
                }
                .admin-course-form__published strong {
                    color: #3e2a49;
                    font-size: 0.81rem;
                    font-weight: 800;
                    line-height: 1.25;
                }
                .admin-course-form__published small {
                    color: #796f80;
                    font-size: 0.72rem;
                    font-weight: 500;
                    line-height: 1.45;
                }
                .admin-course-form__row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
                .admin-course-form__actions { justify-content: flex-end; gap: 8px; margin-top: 2px; }
                .admin-course-form__actions button { display: inline-flex; align-items: center; gap: 7px; min-height: 39px; padding: 8px 11px; border: 0; border-radius: 10px; color: #fff; background: #8200db; font-size: 0.76rem; font-weight: 800; cursor: pointer; }
                .admin-course-form__actions button:disabled { opacity: 0.68; cursor: wait; }
                .admin-course-form__actions .admin-course-form__cancel { color: #63586a; border: 1px solid #ded7e2; background: #fff; }

                .admin-course-list { display: grid; align-content: start; gap: 9px; }
                .admin-course { gap: 12px; min-width: 0; padding: 13px; border: 1px solid #e6e1e8; border-radius: 14px; background: #fff; }
                .admin-course__icon { justify-content: center; width: 41px; height: 41px; flex: 0 0 auto; color: #8200db; border-radius: 11px; background: #f3e8ff; }
                .admin-course__copy { min-width: 0; flex: 1 1 auto; }
                .admin-course__copy > div { flex-wrap: wrap; gap: 6px; }
                .admin-course__copy > div span { padding: 3px 6px; color: #6c5d74; border-radius: 5px; background: #f6f3f8; font-size: 0.62rem; font-weight: 780; text-transform: uppercase; }
                .admin-course__copy h3 { margin: 6px 0 0; color: #302737; font-size: 1.2rem; line-height: 1; letter-spacing: -0.04em; }
                .admin-course__copy p { display: -webkit-box; margin: 6px 0 0; overflow: hidden; color: #736a78; font-size: 0.75rem; line-height: 1.42; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
                .admin-course__copy a { display: inline-block; margin-top: 7px; color: #8200db; font-size: 0.72rem; font-weight: 800; }
                .admin-course__copy a:hover { text-decoration: underline; text-underline-offset: 3px; }
                .admin-course__actions { align-self: flex-start; flex: 0 0 auto; gap: 3px; }
                .admin-course__actions button:hover:not(:disabled) { color: #8200db; background: #f3e8ff; }
                .admin-course__actions button:last-child:hover:not(:disabled) { color: #b42433; background: #fee9eb; }
                .admin-course__actions button:disabled { opacity: 0.45; cursor: wait; }
                .admin-course-list__empty { display: grid; justify-items: center; gap: 8px; min-height: 260px; padding: 44px 20px; border: 1px dashed #d5c9dd; border-radius: 15px; color: #786c80; text-align: center; align-content: center; }
                .admin-course-list__empty :global(svg) { color: #9b4fdf; }
                .admin-course-list__empty strong { color: #44384b; font-size: 0.87rem; }
                .admin-course-list__empty span { max-width: 260px; font-size: 0.78rem; line-height: 1.45; }

                .admin-notice { position: fixed; z-index: 10; right: 22px; bottom: 22px; gap: 9px; max-width: min(360px, calc(100vw - 44px)); padding: 12px 15px; color: #fff; border-radius: 12px; background: #33203f; box-shadow: 0 16px 30px rgb(25 9 34 / 24%); font-size: 0.82rem; font-weight: 700; }
                .admin-notice :global(svg) { color: #9be5be; }

                @media (max-width: 940px) {
                    .admin-dashboard { padding-top: 102px; }
                    .admin-dashboard__workspace,
                    .admin-courses__layout { grid-template-columns: 1fr; }
                    .admin-student-details { min-height: auto; }
                    .admin-empty--details { min-height: 240px; }
                    .admin-student-list { max-height: 390px; }
                }

                @media (max-width: 620px) {
                    .admin-dashboard { padding: 92px 12px 58px; }
                    .admin-dashboard__header { align-items: flex-start; margin-bottom: 20px; }
                    .admin-dashboard__header-actions { flex: 0 0 auto; }
                    .admin-dashboard__sign-out { min-height: 39px; gap: 7px; padding: 0 11px; font-size: 0.75rem; }
                    .admin-dashboard__logo { width: 45px; height: 45px; }
                    .admin-dashboard h1 { font-size: 1.9rem; }
                    .admin-dashboard__secure { padding: 8px; }
                    .admin-dashboard__secure span { display: none; }
                    .admin-dashboard__stats { gap: 8px; }
                    .admin-stat { min-height: 76px; justify-content: center; padding: 10px; }
                    .admin-stat__icon { width: 34px; height: 34px; }
                    .admin-stat__content small { display: none; }
                    .admin-stat strong { font-size: 1.35rem; }
                    .admin-students,
                    .admin-student-details,
                    .admin-courses { padding: 17px; border-radius: 16px; }
                    .admin-section-heading { align-items: flex-start; }
                    .admin-section-heading h2 { font-size: 1.7rem; }
                    .admin-section-heading__count { margin-top: 3px; }
                    .admin-student { padding: 9px; }
                    .admin-student__copy { max-width: calc(100% - 130px); }
                    .admin-detail-grid,
                    .admin-contact-grid { grid-template-columns: 1fr; }
                    .admin-detail-grid { gap: 6px; }
                    .admin-detail-grid > div { padding: 10px; }
                    .admin-contact-grid { gap: 13px; }
                    .admin-status-actions > div { display: grid; grid-template-columns: 1fr; }
                    .admin-status-action { justify-content: center; }
                    .admin-course-form__row { grid-template-columns: 1fr; }
                    .admin-course { align-items: flex-start; }
                    .admin-course__actions { margin-left: auto; }
                    .admin-course__copy { min-width: 0; }
                    .admin-course__actions { flex-direction: column; }
                    .admin-course-form__actions { justify-content: stretch; }
                    .admin-course-form__actions button { flex: 1 1 auto; justify-content: center; }
                }
            `}</style>
        </main>
    );
}
