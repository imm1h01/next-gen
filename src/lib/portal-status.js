export const STUDENT_STATUS = {
  APPLIED: "applied",
  ACTIVE: "active",
  INACTIVE: "inactive",
};

function normalize(value) {
  return String(value || "")
    .trim()
    .toLocaleLowerCase("ro-RO")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function normalizeStudentStatus(value) {
  const status = normalize(value);

  if (status === "active" || status === "activ" || status === "approved" || status === "aprobat") {
    return STUDENT_STATUS.ACTIVE;
  }

  if (status === "inactive" || status === "inactiv" || status === "dezactivat" || status === "dezactivata") {
    return STUDENT_STATUS.INACTIVE;
  }

  return STUDENT_STATUS.APPLIED;
}

export function statusLabel(value) {
  const status = normalizeStudentStatus(value);

  if (status === STUDENT_STATUS.ACTIVE) return "Activ";
  if (status === STUDENT_STATUS.INACTIVE) return "Inactiv";
  return "Cerere trimisă";
}

function valuesFromRule(value) {
  if (Array.isArray(value)) {
    return value.flatMap((item) => valuesFromRule(item));
  }

  if (typeof value === "object" && value !== null) {
    return Object.entries(value)
      .filter(([, enabled]) => Boolean(enabled))
      .flatMap(([key]) => valuesFromRule(key));
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => normalize(item))
      .filter(Boolean);
  }

  return [];
}

function isAllRule(value) {
  return ["all", "toti", "toate", "oricare", "orice", "everyone", "allstudents"].includes(value);
}

function matchesRule(value, expected) {
  const rules = valuesFromRule(value);

  if (rules.length === 0) return true;
  if (rules.some(isAllRule)) return true;

  const normalizedExpected = normalize(expected);
  return rules.includes(normalizedExpected);
}

function getStudentSubjects(subjects) {
  if (typeof subjects === "object" && subjects !== null && !Array.isArray(subjects)) {
    return Object.entries(subjects)
      .filter(([, enabled]) => Boolean(enabled))
      .map(([subject]) => normalize(subject));
  }

  return valuesFromRule(subjects);
}

function matchesSubjectRule(course, studentSubjects) {
  const subjectValue = course?.allowedSubjects || course?.subjects || course?.subject;
  const rules = valuesFromRule(subjectValue);

  if (rules.length === 0) return true;
  if (rules.some(isAllRule) || rules.includes("general")) return true;

  return rules.some((rule) => {
    if (rule === "matematica" || rule === "matematice") {
      return studentSubjects.includes("matematica");
    }

    if (rule === "fizica" || rule === "fizica") {
      return studentSubjects.includes("fizica");
    }

    if (rule === "astronomie" || rule === "astrofizica" || rule === "astrofizic") {
      return studentSubjects.includes("astronomie");
    }

    return studentSubjects.includes(rule);
  });
}

export function getAccessibleCourses(courses, student) {
  if (normalizeStudentStatus(student?.status) !== STUDENT_STATUS.ACTIVE) {
    return [];
  }

  const studentPlan = student?.plan || "";
  const studentSubjects = getStudentSubjects(student?.subjects);

  return Object.entries(courses || {})
    .map(([id, course]) => ({ id, ...(course || {}) }))
    .filter((course) => course.published !== false && course.isPublished !== false)
    .filter((course) => matchesRule(course.allowedPlans || course.accessPlans || course.plans || course.plan, studentPlan))
    .filter((course) => matchesSubjectRule(course, studentSubjects))
    .sort((first, second) => Number(second.updatedAt || 0) - Number(first.updatedAt || 0));
}

export function sortStudents(users) {
  const entries = Array.isArray(users)
    ? users.map((user, index) => [user?.id || user?.uid || String(index), user || {}])
    : Object.entries(users || {});

  return entries
    .map(([id, user]) => ({ id, ...(user || {}) }))
    .sort((first, second) => Number(second.updatedAt || second.createdAt || 0) - Number(first.updatedAt || first.createdAt || 0));
}
