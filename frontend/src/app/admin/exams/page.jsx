"use client";

import { useMemo, useState } from "react";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Add,
  CalendarMonth,
  ContentCopy,
  Delete,
  Edit,
  Event,
  Lock,
  MenuBook,
  Search,
  School,
  SwapHoriz,
  Visibility,
} from "@mui/icons-material";

import {
  useCreateExam,
  useUpdateExam,
  useDeleteExam,
  useCopyExam,
  useAllExams,
} from "@/hooks/useExam";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useSubjects } from "@/hooks/useSubject";
import { usePrograms } from "@/hooks/useProgram";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";

// =====================================================
// CONSTANTS
// =====================================================

const PURPLE = "#6B12B7";

const EXAM_CATEGORIES = [
  { value: "PERIODIC_TEST", label: "Periodic Test" },
  { value: "UNIT_TEST", label: "Unit Test" },
  { value: "INTERNAL", label: "Internal" },
  { value: "MID_TERM", label: "Mid Term" },
  { value: "MID_SEMESTER", label: "Mid Semester" },
  { value: "HALF_YEARLY", label: "Half Yearly" },
  { value: "PRE_ANNUAL", label: "Pre Annual" },
  { value: "ANNUAL", label: "Annual" },
  { value: "END_SEMESTER", label: "End Semester" },
  { value: "PRACTICAL", label: "Practical" },
  { value: "PROJECT", label: "Project" },
  { value: "ASSIGNMENT", label: "Assignment" },
  { value: "OTHER", label: "Other" },
];

const SUBJECT_TYPES = [
  { value: "COMPULSORY", label: "Compulsory" },
  { value: "OPTIONAL", label: "Optional" },
  { value: "ELECTIVE", label: "Elective" },
  { value: "ADDITIONAL", label: "Additional" },
];

const STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "OPEN", label: "Open" },
  { value: "PUBLISHED", label: "Published" },
  { value: "LOCKED", label: "Locked" },
];

// FIX: backend ke EDITABLE_FIELDS_WHEN_PUBLISHED se match karta hai.
// PUBLISHED exam edit karte waqt sirf ye fields payload mein jaate
// hain — baaki sab (subjects, weightage, calculationMethod, etc.)
// backend se reject ho jaate the isliye ab UI khud hi lock karti hai.
const EDITABLE_FIELDS_WHEN_PUBLISHED = [
  "examName",
  "examCode",
  "periodName",
  "syllabusDescription",
  "status",
  "startDate",
  "endDate",
];

// =====================================================
// HELPERS
// =====================================================

const emptyComponent = () => ({
  name: "",
  maxMarks: "",
  passingMarks: "",
  weightage: 0,
});

// FIX: har subject ab "Components" ya "Direct Marks" mode mein ho
// sakta hai. Pehle sirf components mode tha, isliye Maths jaise
// direct-100-marks subject banana possible hi nahi tha.
const emptySubject = () => ({
  subject: "", // Subject master _id — dropdown se aayega
  subjectName: "",
  subjectCode: "",
  subjectType: "COMPULSORY",
  optionalGroup: "",
  useComponents: true,
  maxMarks: "", // sirf direct mode ke liye
  components: [emptyComponent()],
  passingMarks: "",
  weightage: 100,
  isOptional: false,
});

const emptyForm = () => ({
  examName: "",
  examCode: "",
  academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,

  institutionType: "SCHOOL",

  classId: "",

  programId: "",
  semester: "",
  totalSemesters: "",

  examCategory: "OTHER",
  periodName: "",

  syllabusType: "FULL_SYLLABUS",
  syllabusDescription: "",

  subjects: [emptySubject()],

  calculationMethod: "DIRECT_TOTAL",
  passingType: "NONE",
  passingPercentage: 0,

  resultContribution: true,
  weightage: 100,
  isFinal: false,

  status: "DRAFT",

  startDate: "",
  endDate: "",
});

// FIX: naya — pehle ye subject-mapping logic sirf openEdit ke andar
// inline likhi hui thi. Ab isko shared helper bana diya taaki
// openDuplicate aur "Copy Subjects From" dono isi ek jagah se subjects
// ko form-shape mein convert karein (duplicate logic maintain karne ka
// jhanjhat khatam).
const mapExamSubjectsToForm = (examSubjects) => {
  if (!examSubjects?.length) return [emptySubject()];

  return examSubjects.map((subject) => {
    const useComponents = Boolean(subject.components?.length);
    return {
      subject: subject.subject?._id || subject.subject || "",
      subjectName: subject.subjectName || subject.subject?.name || "",
      subjectCode: subject.subjectCode || subject.subject?.code || "",
      subjectType: subject.subjectType || "COMPULSORY",
      optionalGroup: subject.optionalGroup || "",
      useComponents,
      maxMarks: useComponents ? "" : (subject.maxMarks ?? ""),
      components: useComponents
        ? subject.components.map((component) => ({
            name: component.name || "",
            maxMarks: component.maxMarks ?? "",
            passingMarks: component.passingMarks ?? "",
            weightage: component.weightage ?? 0,
          }))
        : [emptyComponent()],
      passingMarks: subject.passingMarks ?? "",
      weightage: subject.weightage ?? 100,
      isOptional: Boolean(subject.isOptional),
    };
  });
};

// =====================================================
// COMPONENT
// =====================================================

export default function ExamsPage() {
  const [search, setSearch] = useState("");
  const [institutionType, setInstitutionType] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  const [open, setOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);

  const [editingExam, setEditingExam] = useState(null);
  const [viewExam, setViewExam] = useState(null);
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState(emptyForm());

  // FIX: naya — "Copy Subjects From" dropdown ki current selection.
  // Sirf create-mode mein dikhta/use hota hai; dialog band/khulte hi
  // reset ho jaata hai.
  const [copySourceExamId, setCopySourceExamId] = useState("");

  // FIX: PUBLISHED exam edit karte waqt structural fields lock ho
  // jaate hain — backend ki EDITABLE_FIELDS_WHEN_PUBLISHED policy
  // yahan bhi mirror hoti hai taaki user ko pehle hi pata chale.
  const isPublishedLocked =
    Boolean(editingExam) && editingExam.status === "PUBLISHED";

  // ===================================================
  // HOOKS
  // ===================================================

  const { data, isLoading, isError, refetch } = useAllExams({
    ...(institutionType !== "ALL" ? { institutionType } : {}),
    ...(status !== "ALL" ? { status } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  });

  const createMutation = useCreateExam();
  const updateMutation = useUpdateExam();
  const deleteMutation = useDeleteExam();
  const copyMutation = useCopyExam();

  // FIX: naya — "Copy to Another Class" dialog state. Alag se, "Duplicate"
  // (jo poora Create form prefill karta hai) se independent — isme sirf
  // target class choose karna hota hai, exam seedha backend ke naye
  // POST /exams/:id/copy se server-side clone ho jaata hai (koi marks/
  // results kabhi copy nahi hote, naya exam hamesha fresh DRAFT hota hai).
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const [copySourceExam, setCopySourceExam] = useState(null);
  const [copyTargetClassId, setCopyTargetClassId] = useState("");
  const [copyExamName, setCopyExamName] = useState("");
  const [copyAcademicYear, setCopyAcademicYear] = useState("");
  const [copyError, setCopyError] = useState("");

  const { data: classesData, isLoading: classesLoading } = useClasses();
  const { data: subjectsData, isLoading: subjectsLoading } = useSubjects();
  const { data: programsData, isLoading: programsLoading } = usePrograms();
  const { data: academicSessions = [] } = useAcademicSessions();

  // ===================================================
  // NORMALIZE API DATA
  // ===================================================

  const exams = useMemo(() => data?.data || data?.exams || [], [data]);
  const classes = useMemo(
    () => classesData?.data || classesData?.classes || classesData || [],
    [classesData],
  );
  const subjects = useMemo(() => subjectsData || [], [subjectsData]);
  const programs = useMemo(() => programsData || [], [programsData]);

  // FIX: naya — Exam is intentionally CLASS-level (no sectionId on the
  // Exam schema — see backend/src/models/Exam.js and resultController.js,
  // where section-scoping happens entirely via StudentProfile.section /
  // TeacherAssignment.section joins at marks-entry time, never on Exam
  // itself). Adding a real, savable Section field here would be
  // misleading (nothing would persist it) or would force one exam per
  // section (breaking the "one exam per class" model the rest of the
  // app — including FinalResult generation — depends on). This is a
  // read-only, informational lookup only: it tells the admin which
  // sections exist under the selected class, nothing more.
  const examFormClassHasSections = useMemo(() => {
    if (form.institutionType !== "SCHOOL" || !form.classId) return false;
    const selected = classes.find((c) => c._id === form.classId);
    return Boolean(selected?.hasSections);
  }, [classes, form.institutionType, form.classId]);

  const { data: examFormSections = [], isLoading: examFormSectionsLoading } =
    useSectionsByClass(
      form.institutionType === "SCHOOL" && examFormClassHasSections
        ? form.classId
        : undefined,
    );

  // FIX: naya — "Copy Subjects From" dropdown ke liye options. Sirf
  // wahi exams dikhaye jaate hain jinke subjects hain aur jo current
  // form ke institutionType (SCHOOL/COLLEGE) se match karte hain,
  // taaki School exam mein College exam ke subjects copy karke
  // confusion na ho.
  const copySourceOptions = useMemo(
    () =>
      exams.filter(
        (exam) =>
          exam.institutionType === form.institutionType &&
          Array.isArray(exam.subjects) &&
          exam.subjects.length > 0,
      ),
    [exams, form.institutionType],
  );

  // ===================================================
  // FORM HANDLERS
  // ===================================================

  const openCreate = () => {
    setEditingExam(null);
    // Default to the active session's code instead of a computed
    // "thisYear-nextYear" string that likely doesn't match any real
    // session's code format, which would otherwise show the new
    // Academic Year dropdown as blank until the admin touches it.
    const activeSession = academicSessions.find((s) => s.isActive);
    setForm({ ...emptyForm(), academicYear: activeSession?.code || "" });
    setFormError("");
    setCopySourceExamId("");
    setOpen(true);
  };

  const openEdit = (exam) => {
    setEditingExam(exam);

    setForm({
      examName: exam.examName || "",
      examCode: exam.examCode || "",
      academicYear: exam.academicYear || "",

      institutionType: exam.institutionType || "SCHOOL",

      classId: exam.class?._id || exam.class || "",

      programId: exam.program?._id || exam.program || "",
      semester: exam.semester ?? "",
      totalSemesters: exam.totalSemesters ?? "",

      examCategory: exam.examCategory || "OTHER",
      periodName: exam.periodName || "",

      syllabusType: exam.syllabusType || "FULL_SYLLABUS",
      syllabusDescription: exam.syllabusDescription || "",

      subjects: mapExamSubjectsToForm(exam.subjects),

      calculationMethod: exam.calculationMethod || "DIRECT_TOTAL",
      passingType: exam.passingType || "NONE",
      passingPercentage: exam.passingPercentage ?? 0,

      resultContribution: exam.resultContribution !== false,
      weightage: exam.weightage ?? 100,
      isFinal: Boolean(exam.isFinal),

      status: exam.status || "DRAFT",

      startDate: exam.startDate
        ? new Date(exam.startDate).toISOString().slice(0, 10)
        : "",
      endDate: exam.endDate
        ? new Date(exam.endDate).toISOString().slice(0, 10)
        : "",
    });

    setFormError("");
    setCopySourceExamId("");
    setOpen(true);
  };

  // FIX: naya — "Duplicate" ek existing exam ko poori tarah copy
  // karke Create form khol deta hai (subjects, marks, weightage,
  // calculation settings — sab kuch). User ko bas Class/Academic
  // Year/Period jo badalna hai wahi badalna padta hai, poore subjects
  // dobara nahi bharne padte. Kaam aata hai dono cases mein:
  //  1) Same exam next cycle ke liye phir se banana (academicYear badlo)
  //  2) Kisi doosri class ke liye same subjects wala exam banana (classId badlo)
  // examCode aur status jaanbujh kar reset kiye hain — naye exam ka
  // apna unique code hoga aur wo hamesha DRAFT se shuru hoga, chahe
  // source exam PUBLISHED/LOCKED hi kyun na ho (duplicate isiliye
  // published/locked exams pe bhi allowed hai).
  const openDuplicate = (exam) => {
    setEditingExam(null);

    setForm({
      examName: exam.examName ? `${exam.examName} (Copy)` : "",
      examCode: "",
      academicYear:
        exam.academicYear ||
        `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,

      institutionType: exam.institutionType || "SCHOOL",

      classId: exam.class?._id || exam.class || "",

      programId: exam.program?._id || exam.program || "",
      semester: exam.semester ?? "",
      totalSemesters: exam.totalSemesters ?? "",

      examCategory: exam.examCategory || "OTHER",
      periodName: exam.periodName || "",

      syllabusType: exam.syllabusType || "FULL_SYLLABUS",
      syllabusDescription: exam.syllabusDescription || "",

      subjects: mapExamSubjectsToForm(exam.subjects),

      calculationMethod: exam.calculationMethod || "DIRECT_TOTAL",
      passingType: exam.passingType || "NONE",
      passingPercentage: exam.passingPercentage ?? 0,

      resultContribution: exam.resultContribution !== false,
      weightage: exam.weightage ?? 100,
      isFinal: false, // naya exam by default final nahi — original already final ho sakta hai

      status: "DRAFT",

      startDate: "",
      endDate: "",
    });

    setFormError("");
    setCopySourceExamId("");
    setOpen(true);
  };

  const closeDialog = () => {
    if (createMutation.isPending || updateMutation.isPending) return;
    setOpen(false);
    setEditingExam(null);
    setForm(emptyForm());
    setFormError("");
    setCopySourceExamId("");
  };

  // FIX: naya — "Copy to Another Class" dialog. Sirf SCHOOL (class-based)
  // exams ke liye available hai, server-side copyExam bhi isi scope tak
  // limited hai.
  const openCopyDialog = (exam) => {
    setCopySourceExam(exam);
    setCopyTargetClassId("");
    setCopyExamName(exam.examName || "");
    setCopyAcademicYear(exam.academicYear || "");
    setCopyError("");
    setCopyDialogOpen(true);
  };

  const closeCopyDialog = () => {
    if (copyMutation.isPending) return;
    setCopyDialogOpen(false);
    setCopySourceExam(null);
    setCopyTargetClassId("");
    setCopyExamName("");
    setCopyAcademicYear("");
    setCopyError("");
  };

  const handleConfirmCopy = async () => {
    setCopyError("");

    if (!copyTargetClassId) {
      setCopyError("Please select a target class");
      return;
    }
    if (!copyExamName.trim()) {
      setCopyError("Exam name is required");
      return;
    }

    try {
      await copyMutation.mutateAsync({
        examId: copySourceExam._id,
        payload: {
          targetClassId: copyTargetClassId,
          examName: copyExamName.trim(),
          academicYear: copyAcademicYear.trim(),
        },
      });
      closeCopyDialog();
      refetch();
    } catch (error) {
      setCopyError(
        error?.response?.data?.message || error?.message || "Failed to copy exam",
      );
    }
  };

  const updateForm = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  // FIX: naya — user create dialog khol chuka hai (kisi bhi wajah se
  // — Create Exam button se, ya kisi field ke saath) aur ab kisi
  // existing exam ke subjects yahin copy karna chahta hai, to poora
  // dialog band karke dobara Duplicate se shuru karne ki zaroorat
  // nahi. Sirf `subjects` array replace hota hai — baaki form
  // (class, category, dates, etc.) jo already bhara hai wo waisa hi
  // rehta hai.
  const handleCopySubjectsFrom = (examId) => {
    setCopySourceExamId(examId);

    if (!examId) return;

    const sourceExam = exams.find((item) => item._id === examId);
    if (!sourceExam) return;

    setForm((prev) => ({
      ...prev,
      subjects: mapExamSubjectsToForm(sourceExam.subjects),
    }));
  };

  // FIX: isFinal aur resultContribution ka business rule (backend:
  // isFinal:true + resultContribution:false = reject) UI mein bhi
  // enforce karte hain — Final Exam "Yes" karte hi Contribution
  // automatically "Yes" ho jaata hai aur uska dropdown lock ho jaata hai.
  const handleIsFinalChange = (value) => {
    setForm((prev) => ({
      ...prev,
      isFinal: value,
      resultContribution: value ? true : prev.resultContribution,
    }));
  };

  // ===================================================
  // PROGRAM SELECT — auto-fill totalSemesters
  // ===================================================

  const handleProgramChange = (programId) => {
    const selectedProgram = programs.find((p) => p._id === programId);
    setForm((prev) => ({
      ...prev,
      programId,
      totalSemesters: selectedProgram
        ? selectedProgram.totalSemesters
        : prev.totalSemesters,
    }));
  };

  // ===================================================
  // SUBJECT HANDLERS
  // ===================================================

  const addSubject = () => {
    setForm((prev) => ({
      ...prev,
      subjects: [...prev.subjects, emptySubject()],
    }));
  };

  const removeSubject = (index) => {
    setForm((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((_, i) => i !== index),
    }));
  };

  const updateSubject = (index, field, value) => {
    setForm((prev) => {
      const subjects = [...prev.subjects];
      subjects[index] = { ...subjects[index], [field]: value };
      return { ...prev, subjects };
    });
  };

  // FIX: naya — Components vs Direct Marks mode switch karta hai.
  // Direct mode pe switch karte waqt components reset ho jaate hain
  // (backend ko empty/absent components array chahiye direct mode ke
  // liye), aur Components mode pe wapas aane par ek empty row milta hai.
  const toggleSubjectMode = (index, useComponents) => {
    setForm((prev) => {
      const subjects = [...prev.subjects];
      subjects[index] = {
        ...subjects[index],
        useComponents,
        components: useComponents ? [emptyComponent()] : [],
        maxMarks: useComponents ? "" : subjects[index].maxMarks,
      };
      return { ...prev, subjects };
    });
  };

  // Subject master se select hone par subjectName/subjectCode auto-fill
  //
  // FIX: naya — same subject do alag rows mein select ho jaata tha,
  // koi feedback nahi milta tha jab tak submit pe backend's
  // validateSubjects() 400 na de deta. Ab yahin turant reject hota hai
  // (row ka purana value wapas rakh dete hain) aur dropdown mein wo
  // subject jo kisi doosri row mein already liya hua hai disabled bhi
  // dikhta hai (neeche MenuItem rendering mein).
  const handleSubjectSelect = (index, subjectId) => {
    const alreadyUsed = form.subjects.some(
      (s, i) => i !== index && s.subject === subjectId,
    );

    if (alreadyUsed) {
      const selected = subjects.find((s) => s._id === subjectId);
      setFormError(
        `"${selected?.name || "This subject"}" is already added to this exam — each subject can only be added once`,
      );
      return;
    }

    const selected = subjects.find((s) => s._id === subjectId);
    setFormError("");
    setForm((prev) => {
      const updatedSubjects = [...prev.subjects];
      updatedSubjects[index] = {
        ...updatedSubjects[index],
        subject: subjectId,
        subjectName: selected?.name || "",
        subjectCode: selected?.code || "",
      };
      return { ...prev, subjects: updatedSubjects };
    });
  };

  // ===================================================
  // COMPONENT HANDLERS
  // ===================================================

  const addComponent = (subjectIndex) => {
    setForm((prev) => {
      const subjects = [...prev.subjects];
      subjects[subjectIndex] = {
        ...subjects[subjectIndex],
        components: [...subjects[subjectIndex].components, emptyComponent()],
      };
      return { ...prev, subjects };
    });
  };

  const removeComponent = (subjectIndex, componentIndex) => {
    setForm((prev) => {
      const subjects = [...prev.subjects];
      const components = subjects[subjectIndex].components.filter(
        (_, index) => index !== componentIndex,
      );
      subjects[subjectIndex] = {
        ...subjects[subjectIndex],
        components: components.length ? components : [emptyComponent()],
      };
      return { ...prev, subjects };
    });
  };

  const updateComponent = (subjectIndex, componentIndex, field, value) => {
    setForm((prev) => {
      const subjects = [...prev.subjects];
      const components = [...subjects[subjectIndex].components];
      components[componentIndex] = {
        ...components[componentIndex],
        [field]: value,
      };
      subjects[subjectIndex] = { ...subjects[subjectIndex], components };
      return { ...prev, subjects };
    });
  };

  // FIX: naya — component weightage total 100 hai ya nahi, taaki
  // backend reject karne se pehle hi user ko dikh jaaye. Sirf tab
  // enforce karte hain jab koi bhi component weightage use kar raha ho.
  const getComponentWeightageStatus = (subject) => {
    if (!subject.useComponents) return null;
    const total = subject.components.reduce(
      (sum, c) => sum + Number(c.weightage || 0),
      0,
    );
    const anyUsed = subject.components.some(
      (c) => Number(c.weightage || 0) > 0,
    );
    if (!anyUsed) return null;
    return { total, ok: Math.abs(total - 100) < 0.01 };
  };

  // NEW — live cross-exam weightage total (Half Yearly 30 + Annual 70 =
  // 100, etc.) while the admin is still filling the form, instead of
  // only finding out after Save that validateSiblingCombination
  // rejected it. Mirrors that backend rule exactly: siblings = same
  // institutionType + class (or program+semester) + academicYear,
  // excluding this exam itself when editing, counting only exams that
  // actually contribute to the final result.
  const siblingWeightageStatus = useMemo(() => {
    if (!form.resultContribution) return null;
    if (form.institutionType === "SCHOOL" && !form.classId) return null;
    if (form.institutionType === "COLLEGE" && (!form.programId || !form.semester)) return null;

    const siblings = exams.filter((e) => {
      if (editingExam && String(e._id) === String(editingExam._id)) return false;
      if (e.institutionType !== form.institutionType) return false;
      if (e.academicYear !== form.academicYear) return false;
      if (!e.resultContribution) return false;
      if (form.institutionType === "SCHOOL") {
        return String(e.class?._id || e.class) === String(form.classId);
      }
      return String(e.program?._id || e.program) === String(form.programId) && Number(e.semester) === Number(form.semester);
    });

    const existingTotal = siblings.reduce((sum, e) => sum + Number(e.weightage || 0), 0);
    const combined = existingTotal + Number(form.weightage || 0);
    return { existingTotal, combined, ok: combined <= 100, siblingCount: siblings.length };
  }, [exams, editingExam, form.resultContribution, form.institutionType, form.classId, form.programId, form.semester, form.academicYear, form.weightage]);

  // ===================================================
  // SUBMIT
  // ===================================================

  const handleSubmit = async () => {
    setFormError("");

    // FIX: PUBLISHED exam ke liye sirf allowed fields hi bhejte hain —
    // pehle poora form object bhej diya jaata tha jisse backend har
    // update ko "Published exam cannot be modified" bolke reject karta
    // tha, chahe values same hi kyun na hon.
    if (isPublishedLocked) {
      const payload = {
        examName: form.examName,
        examCode: form.examCode,
        periodName: form.periodName,
        syllabusDescription: form.syllabusDescription,
        status: form.status,
        startDate: form.startDate,
        endDate: form.endDate,
      };

      try {
        await updateMutation.mutateAsync({ examId: editingExam._id, payload });
        closeDialog();
        refetch();
      } catch (error) {
        // mutation hook already toasts the error
      }
      return;
    }

    if (!form.examName.trim()) {
      setFormError("Exam name is required");
      return;
    }
    if (!form.academicYear.trim()) {
      setFormError("Academic year is required");
      return;
    }
    if (form.institutionType === "SCHOOL" && !form.classId) {
      setFormError("Class is required for school exam");
      return;
    }
    if (
      form.institutionType === "COLLEGE" &&
      (!form.programId || !form.semester || !form.totalSemesters)
    ) {
      setFormError(
        "Program, semester and total semesters are required for college exam",
      );
      return;
    }
    if (form.subjects.some((s) => !s.subject)) {
      setFormError(
        "Please select a subject (from the dropdown) for every subject row",
      );
      return;
    }

    // FIX: naya — defense-in-depth. handleSubjectSelect/MenuItem disable
    // already prevent picking a duplicate from the UI, but this still
    // catches it at submit time (e.g. a stale/edited row) instead of
    // relying only on the backend's 400 response.
    {
      const seen = new Set();
      const dup = form.subjects.find((s) => {
        if (seen.has(s.subject)) return true;
        seen.add(s.subject);
        return false;
      });
      if (dup) {
        setFormError(
          `"${dup.subjectName || "This subject"}" is added more than once — each subject can only be added once`,
        );
        return;
      }
    }

    // FIX: direct-marks subjects ke liye maxMarks required; component
    // mode subjects ke liye weightage-sum client side pe bhi check.
    for (const s of form.subjects) {
      if (!s.useComponents) {
        if (!s.maxMarks || Number(s.maxMarks) <= 0) {
          setFormError(
            `Enter valid max marks for "${s.subjectName || "subject"}" (direct marks mode)`,
          );
          return;
        }
      } else {
        const weightageStatus = getComponentWeightageStatus(s);
        if (weightageStatus && !weightageStatus.ok) {
          setFormError(
            `Component weightage for "${s.subjectName || "subject"}" must total 100 (currently ${weightageStatus.total})`,
          );
          return;
        }
      }
    }

    const payload = {
      ...form,

      semester:
        form.institutionType === "COLLEGE" ? Number(form.semester) : null,
      totalSemesters:
        form.institutionType === "COLLEGE" ? Number(form.totalSemesters) : null,

      classId: form.institutionType === "SCHOOL" ? form.classId : null,
      programId: form.institutionType === "COLLEGE" ? form.programId : null,

      passingPercentage: Number(form.passingPercentage || 0),
      weightage: Number(form.weightage || 0),

      subjects: form.subjects.map((subject) => {
        const base = {
          subject: subject.subject,
          subjectName: subject.subjectName,
          subjectCode: subject.subjectCode,
          subjectType: subject.subjectType,
          optionalGroup: subject.optionalGroup,
          passingMarks: Number(subject.passingMarks || 0),
          weightage: Number(subject.weightage || 0),
          isOptional: subject.isOptional,
        };

        // FIX: direct mode mein components empty bhejte hain, maxMarks
        // subject-level se; component mode mein components bhejte hain,
        // maxMarks backend khud sum kar leta hai.
        if (subject.useComponents) {
          return {
            ...base,
            components: subject.components.map((component) => ({
              ...component,
              maxMarks: Number(component.maxMarks || 0),
              passingMarks: Number(component.passingMarks || 0),
              weightage: Number(component.weightage || 0),
            })),
          };
        }

        return {
          ...base,
          components: [],
          maxMarks: Number(subject.maxMarks || 0),
        };
      }),
    };

    try {
      if (editingExam) {
        await updateMutation.mutateAsync({ examId: editingExam._id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      closeDialog();
      refetch();
    } catch (error) {
      // mutation hook already toasts the error
    }
  };

  // ===================================================
  // DELETE
  // ===================================================

  const handleDelete = async (exam) => {
    const confirmed = window.confirm(`Delete "${exam.examName}"?`);
    if (!confirmed) return;
    await deleteMutation.mutateAsync(exam._id);
  };

  // ===================================================
  // VIEW
  // ===================================================

  const handleView = (exam) => {
    setViewExam(exam);
    setViewOpen(true);
  };

  // ===================================================
  // TOTAL MARKS
  // ===================================================

  // FIX: direct-mode subject ke liye maxMarks seedhe subject se aata
  // hai (components empty hote hain), isliye components-sum fallback
  // se pehle subject.maxMarks ko priority di.
  const getSubjectTotal = (subject) => {
    if (subject.components?.length) {
      return subject.components.reduce(
        (total, component) => total + Number(component.maxMarks || 0),
        0,
      );
    }
    return Number(subject.maxMarks || 0);
  };

  const getExamTotal = (exam) =>
    exam.subjects?.reduce(
      (total, subject) => total + getSubjectTotal(subject),
      0,
    ) || 0;

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#f7f8fc",
        p: { xs: 1.5, sm: 2, md: 3 },
      }}
    >
      {/* HEADER */}
      <Card
        elevation={0}
        sx={{ borderRadius: 3, mb: 2, border: "1px solid #ececf2" }}
      >
        <CardContent
          sx={{
            p: { xs: 2, md: 2.5 },
            "&:last-child": { pb: { xs: 2, md: 2.5 } },
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", md: "center" }}
            spacing={2}
          >
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar sx={{ bgcolor: PURPLE, width: 46, height: 46 }}>
                <Event />
              </Avatar>
              <Box>
                <Typography
                  variant="h5"
                  fontWeight={800}
                  sx={{ fontSize: { xs: "1.2rem", md: "1.5rem" } }}
                >
                  Exams
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Manage school and college examinations
                </Typography>
              </Box>
            </Stack>

            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={openCreate}
              sx={{
                bgcolor: PURPLE,
                borderRadius: 2,
                px: 2.5,
                py: 1.2,
                fontWeight: 700,
                "&:hover": { bgcolor: "#57109a" },
              }}
            >
              Create Exam
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* FILTERS */}
      <Card
        elevation={0}
        sx={{ borderRadius: 3, mb: 2, border: "1px solid #ececf2" }}
      >
        <CardContent>
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, md: 5 }}>
              <TextField
                fullWidth
                size="small"
                placeholder="Search exam..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>

            <Grid size={{ xs: 6, md: 3 }}>
              <FormControl fullWidth size="small">
                <Select
                  value={institutionType}
                  onChange={(e) => setInstitutionType(e.target.value)}
                >
                  <MenuItem value="ALL">All Institutions</MenuItem>
                  <MenuItem value="SCHOOL">School</MenuItem>
                  <MenuItem value="COLLEGE">College</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 6, md: 3 }}>
              <FormControl fullWidth size="small">
                <Select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <MenuItem value="ALL">All Status</MenuItem>
                  {STATUS_OPTIONS.map((item) => (
                    <MenuItem key={item.value} value={item.value}>
                      {item.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, md: 1 }}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => {
                  setSearch("");
                  setInstitutionType("ALL");
                  setStatus("ALL");
                }}
                sx={{ height: 40, borderRadius: 2 }}
              >
                Reset
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Failed to load exams.
        </Alert>
      )}

      {isLoading ? (
        <Box
          sx={{
            minHeight: 250,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <CircularProgress sx={{ color: PURPLE }} />
        </Box>
      ) : exams.length === 0 ? (
        <Card
          elevation={0}
          sx={{ borderRadius: 3, border: "1px solid #ececf2" }}
        >
          <CardContent sx={{ py: 7, textAlign: "center" }}>
            <Avatar
              sx={{
                mx: "auto",
                mb: 2,
                bgcolor: "#f0e7f8",
                color: PURPLE,
                width: 60,
                height: 60,
              }}
            >
              <MenuBook />
            </Avatar>
            <Typography fontWeight={800} variant="h6">
              No Exams Found
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Create your first exam to get started.
            </Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={openCreate}
              sx={{ bgcolor: PURPLE, borderRadius: 2 }}
            >
              Create Exam
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Grid container spacing={2}>
          {exams.map((exam) => (
            <Grid key={exam._id} size={{ xs: 12, sm: 6, lg: 4 }}>
              <Card
                elevation={0}
                sx={{
                  height: "100%",
                  borderRadius: 3,
                  border: "1px solid #ececf2",
                  transition: "all .2s ease",
                  "&:hover": {
                    transform: "translateY(-2px)",
                    boxShadow: "0 8px 25px rgba(0,0,0,.07)",
                  },
                }}
              >
                <CardContent>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="flex-start"
                    spacing={1}
                  >
                    <Box>
                      <Typography fontWeight={800} sx={{ lineHeight: 1.3 }}>
                        {exam.examName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {exam.examCode || "No exam code"}
                      </Typography>
                    </Box>
                    <Chip
                      size="small"
                      icon={
                        exam.status === "PUBLISHED" ? (
                          <Lock sx={{ fontSize: 14 }} />
                        ) : undefined
                      }
                      label={exam.status}
                      color={
                        exam.status === "PUBLISHED"
                          ? "success"
                          : exam.status === "OPEN"
                            ? "info"
                            : exam.status === "LOCKED"
                              ? "error"
                              : "default"
                      }
                    />
                  </Stack>

                  <Divider sx={{ my: 1.5 }} />

                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <School fontSize="small" sx={{ color: PURPLE }} />
                      <Typography variant="body2">
                        {exam.institutionType}
                      </Typography>
                    </Stack>

                    <Stack direction="row" spacing={1} alignItems="center">
                      <CalendarMonth fontSize="small" sx={{ color: PURPLE }} />
                      <Typography variant="body2">
                        {exam.academicYear}
                      </Typography>
                    </Stack>

                    <Typography variant="body2" color="text.secondary">
                      {EXAM_CATEGORIES.find(
                        (item) => item.value === exam.examCategory,
                      )?.label || exam.examCategory}
                    </Typography>

                    {exam.institutionType === "SCHOOL" ? (
                      <Typography variant="body2" color="text.secondary">
                        Class: {exam.class?.className || "N/A"}
                      </Typography>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        {exam.program?.name || "Program"} — Semester{" "}
                        {exam.semester || "N/A"}
                      </Typography>
                    )}

                    <Stack direction="row" spacing={1} flexWrap="wrap">
                      <Chip
                        size="small"
                        variant="outlined"
                        label={`${exam.subjects?.length || 0} Subjects`}
                      />
                      <Chip
                        size="small"
                        variant="outlined"
                        label={`${getExamTotal(exam)} Marks`}
                      />
                      {exam.isFinal && (
                        <Chip
                          size="small"
                          color="secondary"
                          label="Final Exam"
                        />
                      )}
                    </Stack>
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    <Button
                      fullWidth
                      size="small"
                      variant="outlined"
                      startIcon={<Visibility />}
                      onClick={() => handleView(exam)}
                    >
                      View
                    </Button>

                    <Tooltip
                      title={
                        exam.status === "PUBLISHED"
                          ? "Only basic details can be edited"
                          : "Edit"
                      }
                    >
                      <IconButton
                        onClick={() => openEdit(exam)}
                        sx={{ border: "1px solid #ddd", borderRadius: 2 }}
                      >
                        <Edit fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {/* FIX: naya — Duplicate button. Har status (DRAFT/OPEN/
                        PUBLISHED/LOCKED) ke exam pe available hai, kyunki ye
                        naya exam banata hai, existing ko touch nahi karta. */}
                    <Tooltip title="Duplicate this exam (same subjects)">
                      <IconButton
                        onClick={() => openDuplicate(exam)}
                        sx={{ border: "1px solid #ddd", borderRadius: 2 }}
                      >
                        <ContentCopy fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {/* FIX: naya — "Copy to Another Class". Duplicate se
                        alag: ye poora Create form nahi khulta, sirf target
                        class puchhta hai aur server-side (POST /exams/:id/
                        copy) seedha naya exam bana deta hai. Sirf SCHOOL
                        exams ke liye (college/semester exams scope mein
                        nahi). */}
                    {exam.institutionType === "SCHOOL" && (
                      <Tooltip title="Copy this exam to another class">
                        <IconButton
                          onClick={() => openCopyDialog(exam)}
                          sx={{ border: "1px solid #ddd", borderRadius: 2 }}
                        >
                          <SwapHoriz fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    <IconButton
                      color="error"
                      disabled={
                        exam.status === "PUBLISHED" ||
                        exam.status === "LOCKED" ||
                        deleteMutation.isPending
                      }
                      onClick={() => handleDelete(exam)}
                      sx={{ border: "1px solid #ddd", borderRadius: 2 }}
                    >
                      <Delete fontSize="small" />
                    </IconButton>
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* CREATE / EDIT DIALOG */}
      <Dialog
        open={open}
        onClose={closeDialog}
        fullWidth
        maxWidth="lg"
        PaperProps={{
          sx: { borderRadius: { xs: 0, sm: 3 }, maxHeight: "95vh" },
        }}
      >
        <DialogTitle sx={{ bgcolor: PURPLE, color: "#fff", fontWeight: 800 }}>
          {editingExam ? "Edit Exam" : "Create Exam"}
        </DialogTitle>

        <DialogContent sx={{ bgcolor: "#f8f9fc", p: { xs: 1.5, sm: 2.5 } }}>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {formError && <Alert severity="error">{formError}</Alert>}

            {isPublishedLocked && (
              <Alert severity="info" icon={<Lock fontSize="small" />}>
                This exam is Published — only name, code, period, syllabus
                notes, status and dates can be changed. Subjects, marks and
                weightage are locked.
              </Alert>
            )}

            {/* BASIC INFORMATION */}
            <Card
              elevation={0}
              sx={{ borderRadius: 2.5, border: "1px solid #e8e8ee" }}
            >
              <CardContent>
                <Typography fontWeight={800} sx={{ mb: 2 }}>
                  Basic Information
                </Typography>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      required
                      label="Exam Name"
                      value={form.examName}
                      onChange={(e) => updateForm("examName", e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 3 }}>
                    <TextField
                      fullWidth
                      label="Exam Code"
                      value={form.examCode}
                      onChange={(e) =>
                        updateForm("examCode", e.target.value.toUpperCase())
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 3 }}>
                    {/* FIX: was a free-text field — any typo/format
                        difference from the real AcademicSession's code
                        ("2026-27" vs "2026-2027") silently broke anything
                        matching by that string (sibling-exam checks,
                        promotion's result-linking, etc.). Constrained to
                        the real session catalog now; the stored value is
                        still a plain string underneath (Exam schema is
                        unchanged), it just can't drift from a real
                        session's code anymore. */}
                    <TextField
                      select
                      fullWidth
                      label="Academic Year / Session"
                      value={form.academicYear}
                      disabled={isPublishedLocked}
                      onChange={(e) =>
                        updateForm("academicYear", e.target.value)
                      }
                    >
                      {academicSessions.length === 0 && (
                        <MenuItem value={form.academicYear} disabled>
                          No academic sessions found
                        </MenuItem>
                      )}
                      {academicSessions.map((session) => (
                        <MenuItem key={session._id} value={session.code}>
                          {session.displayName || session.code}
                          {session.isActive ? " (Active)" : ""}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      select
                      label="Institution"
                      value={form.institutionType}
                      disabled={isPublishedLocked}
                      onChange={(e) =>
                        updateForm("institutionType", e.target.value)
                      }
                    >
                      <MenuItem value="SCHOOL">School</MenuItem>
                      <MenuItem value="COLLEGE">College</MenuItem>
                    </TextField>
                  </Grid>

                  {form.institutionType === "SCHOOL" ? (
                    <>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <TextField
                          fullWidth
                          select
                          label="Class"
                          value={form.classId}
                          disabled={isPublishedLocked}
                          onChange={(e) => {
                            // FIX: class badalte waqt purani class ke
                            // sections ka stale info na reh jaaye — isme
                            // koi form field reset nahi karna hai (sections
                            // yahan save hi nahi hote), sirf display
                            // (examFormSections) khud classId change hote
                            // hi naya data fetch kar leta hai.
                            updateForm("classId", e.target.value);
                          }}
                        >
                          {classesLoading ? (
                            <MenuItem disabled>Loading classes...</MenuItem>
                          ) : classes.length === 0 ? (
                            <MenuItem disabled>No classes found</MenuItem>
                          ) : (
                            classes.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                {item.className}
                              </MenuItem>
                            ))
                          )}
                        </TextField>
                      </Grid>

                      {/* FIX: naya — read-only info, NOT a selector. Exam
                          yahan hamesha pure class ke liye banta hai (sab
                          sections ke students ke marks isi exam ke against
                          enter honge) — section sirf marks-entry time pe
                          matter karta hai, Exam document mein kabhi save
                          nahi hota. Ye sirf admin ko batata hai ki selected
                          class mein sections hain ya nahi. */}
                      {form.classId && (
                        <Grid size={{ xs: 12, md: 8 }}>
                          <Box
                            sx={{
                              height: "100%",
                              display: "flex",
                              alignItems: "center",
                              flexWrap: "wrap",
                              gap: 1,
                              px: 1.5,
                              py: 1,
                              borderRadius: 2,
                              border: "1px dashed #ddd",
                              bgcolor: "#fafafa",
                            }}
                          >
                            <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>
                              {examFormSectionsLoading
                                ? "Loading sections..."
                                : examFormClassHasSections
                                  ? "This exam applies to all sections of this class:"
                                  : "This class has no sections — the exam applies to the whole class."}
                            </Typography>
                            {!examFormSectionsLoading &&
                              examFormClassHasSections &&
                              examFormSections.map((s) => (
                                <Chip key={s._id} size="small" label={s.name} />
                              ))}
                          </Box>
                        </Grid>
                      )}
                    </>
                  ) : (
                    <>
                      <Grid size={{ xs: 12, md: 4 }}>
                        <TextField
                          fullWidth
                          select
                          label="Program"
                          value={form.programId}
                          disabled={isPublishedLocked}
                          onChange={(e) => handleProgramChange(e.target.value)}
                        >
                          {programsLoading ? (
                            <MenuItem disabled>Loading programs...</MenuItem>
                          ) : programs.length === 0 ? (
                            <MenuItem disabled>
                              No programs found — create one first
                            </MenuItem>
                          ) : (
                            programs.map((program) => (
                              <MenuItem key={program._id} value={program._id}>
                                {program.name}{" "}
                                {program.code ? `(${program.code})` : ""}
                              </MenuItem>
                            ))
                          )}
                        </TextField>
                      </Grid>

                      <Grid size={{ xs: 6, md: 2 }}>
                        <TextField
                          fullWidth
                          type="number"
                          label="Semester"
                          value={form.semester}
                          disabled={isPublishedLocked}
                          onChange={(e) =>
                            updateForm("semester", e.target.value)
                          }
                        />
                      </Grid>

                      <Grid size={{ xs: 6, md: 2 }}>
                        <TextField
                          fullWidth
                          type="number"
                          label="Total Semesters"
                          value={form.totalSemesters}
                          disabled={isPublishedLocked}
                          onChange={(e) =>
                            updateForm("totalSemesters", e.target.value)
                          }
                          helperText="Auto-filled from program"
                        />
                      </Grid>
                    </>
                  )}

                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      select
                      label="Exam Category"
                      value={form.examCategory}
                      disabled={isPublishedLocked}
                      onChange={(e) =>
                        updateForm("examCategory", e.target.value)
                      }
                    >
                      {EXAM_CATEGORIES.map((item) => (
                        <MenuItem key={item.value} value={item.value}>
                          {item.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* SCHEDULE */}
            <Card
              elevation={0}
              sx={{ borderRadius: 2.5, border: "1px solid #e8e8ee" }}
            >
              <CardContent>
                <Typography fontWeight={800} sx={{ mb: 2 }}>
                  Exam Schedule
                </Typography>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      type="date"
                      label="Start Date"
                      InputLabelProps={{ shrink: true }}
                      value={form.startDate}
                      onChange={(e) => updateForm("startDate", e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      type="date"
                      label="End Date"
                      InputLabelProps={{ shrink: true }}
                      value={form.endDate}
                      onChange={(e) => updateForm("endDate", e.target.value)}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      label="Period Name"
                      placeholder="Term 1 / Semester Exam / Unit Test 1"
                      helperText="Also used to tell apart repeats of the same category (e.g. Unit Test 1 vs 2)"
                      value={form.periodName}
                      onChange={(e) => updateForm("periodName", e.target.value)}
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>

            {/* SUBJECTS */}
            <Card
              elevation={0}
              sx={{
                borderRadius: 2.5,
                border: "1px solid #e8e8ee",
                opacity: isPublishedLocked ? 0.6 : 1,
              }}
            >
              <CardContent>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  spacing={1}
                  sx={{ mb: 2 }}
                >
                  <Box>
                    <Typography fontWeight={800}>Subjects & Marks</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Select from the subject master list; name/code auto-fill.
                    </Typography>
                  </Box>

                  <Button
                    startIcon={<Add />}
                    variant="outlined"
                    disabled={isPublishedLocked}
                    onClick={addSubject}
                    sx={{ borderColor: PURPLE, color: PURPLE, borderRadius: 2 }}
                  >
                    Add Subject
                  </Button>
                </Stack>

                {/* FIX: naya — "Copy Subjects From" dropdown. Sirf naya exam
                    banate waqt dikhta hai (edit mein subjects already bhare
                    hain aur PUBLISHED exam mein locked hain). Same class ke
                    liye naya exam-category banate waqt, ya kisi bhi doosre
                    exam se subjects list uthane ke liye — bina Duplicate flow
                    mein wapas jaaye. */}
                {!editingExam && (
                  <TextField
                    fullWidth
                    select
                    size="small"
                    label="Copy Subjects From Existing Exam (optional)"
                    value={copySourceExamId}
                    onChange={(e) => handleCopySubjectsFrom(e.target.value)}
                    helperText="Pick a previous exam to instantly fill the same subjects below, then adjust as needed"
                    sx={{ mb: 2 }}
                  >
                    <MenuItem value="">— Don't copy —</MenuItem>
                    {copySourceOptions.length === 0 ? (
                      <MenuItem disabled>
                        No exams with subjects found for this institution type
                      </MenuItem>
                    ) : (
                      copySourceOptions.map((item) => (
                        <MenuItem key={item._id} value={item._id}>
                          {item.examName}
                          {item.class?.className ? ` — ${item.class.className}` : ""}
                          {item.program?.name
                            ? ` — ${item.program.name} Sem ${item.semester || ""}`
                            : ""}
                          {` (${item.academicYear})`}
                        </MenuItem>
                      ))
                    )}
                  </TextField>
                )}

                <Stack spacing={2}>
                  {form.subjects.map((subject, subjectIndex) => {
                    const weightageStatus =
                      getComponentWeightageStatus(subject);

                    return (
                      <Paper
                        key={subjectIndex}
                        elevation={0}
                        sx={{
                          p: { xs: 1.5, md: 2 },
                          border: "1px solid #e2e2e8",
                          borderRadius: 2.5,
                        }}
                      >
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          sx={{ mb: 1.5 }}
                        >
                          <Typography fontWeight={800}>
                            Subject {subjectIndex + 1}
                          </Typography>
                          {form.subjects.length > 1 && !isPublishedLocked && (
                            <IconButton
                              color="error"
                              onClick={() => removeSubject(subjectIndex)}
                            >
                              <Delete />
                            </IconButton>
                          )}
                        </Stack>

                        <Grid container spacing={1.5}>
                          {/* SUBJECT — dropdown from master list */}
                          <Grid size={{ xs: 12, md: 4 }}>
                            <TextField
                              fullWidth
                              required
                              select
                              label="Subject"
                              value={subject.subject}
                              disabled={isPublishedLocked}
                              onChange={(e) =>
                                handleSubjectSelect(
                                  subjectIndex,
                                  e.target.value,
                                )
                              }
                            >
                              {subjectsLoading ? (
                                <MenuItem disabled>
                                  Loading subjects...
                                </MenuItem>
                              ) : subjects.length === 0 ? (
                                <MenuItem disabled>
                                  No subjects found — create one first
                                </MenuItem>
                              ) : (
                                subjects.map((s) => {
                                  const usedElsewhere = form.subjects.some(
                                    (sub, i) =>
                                      i !== subjectIndex && sub.subject === s._id,
                                  );
                                  return (
                                    <MenuItem
                                      key={s._id}
                                      value={s._id}
                                      disabled={usedElsewhere}
                                    >
                                      {s.name} {s.code ? `(${s.code})` : ""}
                                      {usedElsewhere ? " — already added" : ""}
                                    </MenuItem>
                                  );
                                })
                              )}
                            </TextField>
                          </Grid>

                          <Grid size={{ xs: 12, md: 3 }}>
                            <TextField
                              fullWidth
                              label="Subject Code"
                              value={subject.subjectCode}
                              disabled
                              helperText="From subject master"
                            />
                          </Grid>

                          <Grid size={{ xs: 12, md: 3 }}>
                            <TextField
                              fullWidth
                              select
                              label="Subject Type"
                              value={subject.subjectType}
                              disabled={isPublishedLocked}
                              onChange={(e) =>
                                updateSubject(
                                  subjectIndex,
                                  "subjectType",
                                  e.target.value,
                                )
                              }
                            >
                              {SUBJECT_TYPES.map((item) => (
                                <MenuItem key={item.value} value={item.value}>
                                  {item.label}
                                </MenuItem>
                              ))}
                            </TextField>
                          </Grid>

                          <Grid size={{ xs: 6, md: 2 }}>
                            <TextField
                              fullWidth
                              type="number"
                              label="Passing Marks"
                              value={subject.passingMarks}
                              disabled={isPublishedLocked}
                              onChange={(e) =>
                                updateSubject(
                                  subjectIndex,
                                  "passingMarks",
                                  e.target.value,
                                )
                              }
                            />
                          </Grid>

                          <Grid size={{ xs: 6, md: 2 }}>
                            <TextField
                              fullWidth
                              type="number"
                              label="Weightage %"
                              value={subject.weightage}
                              disabled={isPublishedLocked}
                              onChange={(e) =>
                                updateSubject(
                                  subjectIndex,
                                  "weightage",
                                  e.target.value,
                                )
                              }
                            />
                          </Grid>

                          {/* FIX: naya — Components vs Direct Marks toggle */}
                          <Grid size={{ xs: 12, md: 4 }}>
                            <TextField
                              fullWidth
                              select
                              label="Marks Entry Mode"
                              value={
                                subject.useComponents ? "components" : "direct"
                              }
                              disabled={isPublishedLocked}
                              onChange={(e) =>
                                toggleSubjectMode(
                                  subjectIndex,
                                  e.target.value === "components",
                                )
                              }
                            >
                              <MenuItem value="components">
                                Components (Theory + Practical etc.)
                              </MenuItem>
                              <MenuItem value="direct">
                                Direct Marks (single total)
                              </MenuItem>
                            </TextField>
                          </Grid>

                          {!subject.useComponents && (
                            <Grid size={{ xs: 12, md: 2 }}>
                              <TextField
                                fullWidth
                                required
                                type="number"
                                label="Max Marks"
                                value={subject.maxMarks}
                                disabled={isPublishedLocked}
                                onChange={(e) =>
                                  updateSubject(
                                    subjectIndex,
                                    "maxMarks",
                                    e.target.value,
                                  )
                                }
                              />
                            </Grid>
                          )}

                          <Grid
                            size={{
                              xs: 12,
                              md: subject.useComponents ? 2 : 12,
                            }}
                          >
                            <Chip
                              label={`${getSubjectTotal(subject)} Marks`}
                              sx={{ height: 40, width: "100%" }}
                            />
                          </Grid>
                        </Grid>

                        {/* COMPONENTS */}
                        {subject.useComponents && (
                          <Box sx={{ mt: 2 }}>
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              sx={{ mb: 1 }}
                            >
                              <Typography variant="body2" fontWeight={700}>
                                Components
                              </Typography>
                              <Stack
                                direction="row"
                                spacing={1}
                                alignItems="center"
                              >
                                {weightageStatus && (
                                  <Chip
                                    size="small"
                                    color={
                                      weightageStatus.ok ? "success" : "error"
                                    }
                                    label={`Weightage total: ${weightageStatus.total}${weightageStatus.ok ? "" : " (must be 100)"}`}
                                  />
                                )}
                                <Button
                                  size="small"
                                  startIcon={<Add />}
                                  disabled={isPublishedLocked}
                                  onClick={() => addComponent(subjectIndex)}
                                >
                                  Add Component
                                </Button>
                              </Stack>
                            </Stack>

                            <Stack spacing={1}>
                              {subject.components.map(
                                (component, componentIndex) => (
                                  <Paper
                                    key={componentIndex}
                                    elevation={0}
                                    sx={{
                                      p: 1,
                                      bgcolor: "#f8f8fb",
                                      borderRadius: 2,
                                    }}
                                  >
                                    <Grid
                                      container
                                      spacing={1}
                                      alignItems="center"
                                    >
                                      <Grid size={{ xs: 12, sm: 5, md: 4 }}>
                                        <TextField
                                          fullWidth
                                          size="small"
                                          label="Component"
                                          placeholder="Theory"
                                          value={component.name}
                                          disabled={isPublishedLocked}
                                          onChange={(e) =>
                                            updateComponent(
                                              subjectIndex,
                                              componentIndex,
                                              "name",
                                              e.target.value,
                                            )
                                          }
                                        />
                                      </Grid>

                                      <Grid size={{ xs: 6, sm: 2 }}>
                                        <TextField
                                          fullWidth
                                          size="small"
                                          type="number"
                                          label="Max"
                                          value={component.maxMarks}
                                          disabled={isPublishedLocked}
                                          onChange={(e) =>
                                            updateComponent(
                                              subjectIndex,
                                              componentIndex,
                                              "maxMarks",
                                              e.target.value,
                                            )
                                          }
                                        />
                                      </Grid>

                                      <Grid size={{ xs: 6, sm: 2 }}>
                                        <TextField
                                          fullWidth
                                          size="small"
                                          type="number"
                                          label="Pass"
                                          value={component.passingMarks}
                                          disabled={isPublishedLocked}
                                          onChange={(e) =>
                                            updateComponent(
                                              subjectIndex,
                                              componentIndex,
                                              "passingMarks",
                                              e.target.value,
                                            )
                                          }
                                        />
                                      </Grid>

                                      <Grid size={{ xs: 10, sm: 2 }}>
                                        <TextField
                                          fullWidth
                                          size="small"
                                          type="number"
                                          label="Weightage"
                                          value={component.weightage}
                                          disabled={isPublishedLocked}
                                          onChange={(e) =>
                                            updateComponent(
                                              subjectIndex,
                                              componentIndex,
                                              "weightage",
                                              e.target.value,
                                            )
                                          }
                                        />
                                      </Grid>

                                      <Grid size={{ xs: 2, sm: 1 }}>
                                        <IconButton
                                          color="error"
                                          disabled={isPublishedLocked}
                                          onClick={() =>
                                            removeComponent(
                                              subjectIndex,
                                              componentIndex,
                                            )
                                          }
                                        >
                                          <Delete fontSize="small" />
                                        </IconButton>
                                      </Grid>
                                    </Grid>
                                  </Paper>
                                ),
                              )}
                            </Stack>
                          </Box>
                        )}
                      </Paper>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>

            {/* RESULT SETTINGS */}
            <Card
              elevation={0}
              sx={{
                borderRadius: 2.5,
                border: "1px solid #e8e8ee",
                opacity: isPublishedLocked ? 0.6 : 1,
              }}
            >
              <CardContent>
                <Typography fontWeight={800} sx={{ mb: 2 }}>
                  Result Settings
                </Typography>

                <Grid container spacing={1.5}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      select
                      label="Calculation Method"
                      value={form.calculationMethod}
                      disabled={isPublishedLocked}
                      onChange={(e) =>
                        updateForm("calculationMethod", e.target.value)
                      }
                    >
                      <MenuItem value="DIRECT_TOTAL">Direct Total</MenuItem>
                      <MenuItem value="WEIGHTED">Weighted</MenuItem>
                    </TextField>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      select
                      label="Passing Type"
                      value={form.passingType}
                      disabled={isPublishedLocked}
                      onChange={(e) =>
                        updateForm("passingType", e.target.value)
                      }
                    >
                      <MenuItem value="NONE">None</MenuItem>
                      <MenuItem value="PERCENTAGE">Percentage</MenuItem>
                      <MenuItem value="MARKS">Marks</MenuItem>
                    </TextField>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      type="number"
                      label="Passing Percentage"
                      value={form.passingPercentage}
                      disabled={
                        isPublishedLocked || form.passingType !== "PERCENTAGE"
                      }
                      onChange={(e) =>
                        updateForm("passingPercentage", e.target.value)
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      select
                      label="Status"
                      value={form.status}
                      onChange={(e) => updateForm("status", e.target.value)}
                    >
                      {STATUS_OPTIONS.map((item) => (
                        <MenuItem key={item.value} value={item.value}>
                          {item.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>

                  <Grid size={{ xs: 6, md: 4 }}>
                    <TextField
                      fullWidth
                      type="number"
                      label="Exam Weightage % (for final result)"
                      value={form.weightage}
                      disabled={isPublishedLocked}
                      onChange={(e) => updateForm("weightage", e.target.value)}
                      helperText="e.g. Half Yearly 30, Annual 70"
                    />
                    {siblingWeightageStatus && (
                      <Chip
                        size="small"
                        color={siblingWeightageStatus.ok ? "success" : "error"}
                        sx={{ mt: 0.75 }}
                        label={
                          siblingWeightageStatus.siblingCount > 0
                            ? `Other exams already use ${siblingWeightageStatus.existingTotal}% — combined total ${siblingWeightageStatus.combined}%${siblingWeightageStatus.ok ? "" : " (exceeds 100)"}`
                            : `Combined total ${siblingWeightageStatus.combined}%${siblingWeightageStatus.ok ? "" : " (exceeds 100)"}`
                        }
                      />
                    )}
                  </Grid>

                  <Grid size={{ xs: 6, md: 4 }}>
                    <TextField
                      fullWidth
                      select
                      label="Contributes to Final Result?"
                      value={form.resultContribution ? "yes" : "no"}
                      disabled={isPublishedLocked || form.isFinal}
                      helperText={
                        form.isFinal
                          ? "Final exam must contribute — locked to Yes"
                          : ""
                      }
                      onChange={(e) =>
                        updateForm(
                          "resultContribution",
                          e.target.value === "yes",
                        )
                      }
                    >
                      <MenuItem value="yes">Yes</MenuItem>
                      <MenuItem value="no">No (practice exam)</MenuItem>
                    </TextField>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <TextField
                      fullWidth
                      select
                      label="Is this the Final Exam?"
                      value={form.isFinal ? "yes" : "no"}
                      disabled={isPublishedLocked}
                      onChange={(e) =>
                        handleIsFinalChange(e.target.value === "yes")
                      }
                      helperText="e.g. Annual / End Semester"
                    >
                      <MenuItem value="no">No</MenuItem>
                      <MenuItem value="yes">Yes</MenuItem>
                    </TextField>
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      multiline
                      minRows={3}
                      label="Syllabus Description"
                      value={form.syllabusDescription}
                      onChange={(e) =>
                        updateForm("syllabusDescription", e.target.value)
                      }
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2, borderTop: "1px solid #eee" }}>
          <Button
            onClick={closeDialog}
            disabled={createMutation.isPending || updateMutation.isPending}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={createMutation.isPending || updateMutation.isPending}
            sx={{ bgcolor: PURPLE, borderRadius: 2, px: 3 }}
          >
            {createMutation.isPending || updateMutation.isPending ? (
              <CircularProgress size={22} sx={{ color: "#fff" }} />
            ) : editingExam ? (
              "Update Exam"
            ) : (
              "Create Exam"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* VIEW DIALOG */}
      <Dialog
        open={viewOpen}
        onClose={() => setViewOpen(false)}
        fullWidth
        maxWidth="md"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Exam Details</DialogTitle>

        <DialogContent>
          {viewExam && (
            <Stack spacing={2}>
              <Paper
                elevation={0}
                sx={{ p: 2, borderRadius: 2, bgcolor: "#f8f5fb" }}
              >
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  spacing={1}
                >
                  <Box>
                    <Typography variant="h6" fontWeight={800}>
                      {viewExam.examName}
                    </Typography>
                    <Typography color="text.secondary">
                      {viewExam.examCode || "No Code"}
                    </Typography>
                  </Box>
                  <Chip label={viewExam.status} />
                </Stack>
              </Paper>

              <Grid container spacing={1.5}>
                <Grid size={{ xs: 6, md: 3 }}>
                  <Typography variant="caption" color="text.secondary">
                    Institution
                  </Typography>
                  <Typography fontWeight={700}>
                    {viewExam.institutionType}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 6, md: 3 }}>
                  <Typography variant="caption" color="text.secondary">
                    Academic Year
                  </Typography>
                  <Typography fontWeight={700}>
                    {viewExam.academicYear}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 6, md: 3 }}>
                  <Typography variant="caption" color="text.secondary">
                    Category
                  </Typography>
                  <Typography fontWeight={700}>
                    {EXAM_CATEGORIES.find(
                      (item) => item.value === viewExam.examCategory,
                    )?.label || viewExam.examCategory}
                  </Typography>
                </Grid>

                <Grid size={{ xs: 6, md: 3 }}>
                  <Typography variant="caption" color="text.secondary">
                    Total Marks
                  </Typography>
                  <Typography fontWeight={700}>
                    {getExamTotal(viewExam)}
                  </Typography>
                </Grid>
              </Grid>

              <Divider />

              <Typography fontWeight={800}>Subjects</Typography>

              <Stack spacing={1.5}>
                {viewExam.subjects?.map((subject, index) => (
                  <Paper
                    key={index}
                    elevation={0}
                    sx={{
                      p: 1.5,
                      border: "1px solid #e5e5ea",
                      borderRadius: 2,
                    }}
                  >
                    <Stack
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      spacing={1}
                    >
                      <Box>
                        <Typography fontWeight={800}>
                          {subject.subjectName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {subject.subjectCode} • {subject.subjectType}
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        label={`${getSubjectTotal(subject)} Marks`}
                      />
                    </Stack>

                    {subject.components?.length > 0 ? (
                      <Stack spacing={0.5} sx={{ mt: 1 }}>
                        {subject.components.map((component, componentIndex) => (
                          <Stack
                            key={componentIndex}
                            direction="row"
                            justifyContent="space-between"
                          >
                            <Typography variant="body2">
                              {component.name}
                            </Typography>
                            <Typography variant="body2" fontWeight={700}>
                              {component.maxMarks} marks
                            </Typography>
                          </Stack>
                        ))}
                      </Stack>
                    ) : (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mt: 0.5 }}
                      >
                        Direct marks (no components)
                      </Typography>
                    )}
                  </Paper>
                ))}
              </Stack>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setViewOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* COPY TO ANOTHER CLASS DIALOG */}
      <Dialog
        open={copyDialogOpen}
        onClose={closeCopyDialog}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 800 }}>Copy Exam to Another Class</DialogTitle>

        <DialogContent>
          {copySourceExam && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              {copyError && <Alert severity="error">{copyError}</Alert>}

              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, bgcolor: "#f8f5fb" }}>
                <Typography variant="caption" color="text.secondary">Source Exam (read-only)</Typography>
                <Typography fontWeight={800}>{copySourceExam.examName}</Typography>
                <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap">
                  <Chip size="small" label={`Class: ${copySourceExam.class?.className || "N/A"}`} />
                  <Chip size="small" label={`${copySourceExam.subjects?.length || 0} Subjects`} />
                  <Chip size="small" label={`${getExamTotal(copySourceExam)} Marks`} />
                </Stack>
              </Paper>

              <Typography variant="body2" color="text.secondary">
                Subjects, marks, passing criteria and weightage will be copied exactly.
                No student marks or results are ever copied. The new exam always starts
                as a fresh Draft.
              </Typography>

              <TextField
                fullWidth
                select
                required
                label="Target Class"
                value={copyTargetClassId}
                onChange={(e) => setCopyTargetClassId(e.target.value)}
              >
                {classesLoading ? (
                  <MenuItem disabled>Loading classes...</MenuItem>
                ) : (
                  classes
                    .filter((c) => String(c._id) !== String(copySourceExam.class?._id || copySourceExam.class))
                    .map((item) => (
                      <MenuItem key={item._id} value={item._id}>
                        {item.className}
                      </MenuItem>
                    ))
                )}
              </TextField>

              <TextField
                fullWidth
                required
                label="New Exam Name"
                value={copyExamName}
                onChange={(e) => setCopyExamName(e.target.value)}
              />

              <TextField
                select
                fullWidth
                label="Academic Year / Session"
                value={copyAcademicYear}
                onChange={(e) => setCopyAcademicYear(e.target.value)}
              >
                {academicSessions.length === 0 && (
                  <MenuItem value={copyAcademicYear}>{copyAcademicYear}</MenuItem>
                )}
                {academicSessions.map((session) => (
                  <MenuItem key={session._id} value={session.code}>
                    {session.displayName || session.code}
                    {session.isActive ? " (Active)" : ""}
                  </MenuItem>
                ))}
              </TextField>
            </Stack>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, borderTop: "1px solid #eee" }}>
          <Button onClick={closeCopyDialog} disabled={copyMutation.isPending}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmCopy}
            disabled={copyMutation.isPending}
            sx={{ bgcolor: PURPLE, borderRadius: 2, px: 3 }}
          >
            {copyMutation.isPending ? (
              <CircularProgress size={22} sx={{ color: "#fff" }} />
            ) : (
              "Confirm Copy"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
