"use client";

import { useState, useEffect, useMemo, useRef } from "react";

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
  Checkbox,
  FormControlLabel,
  IconButton,
  Tooltip,
  useMediaQuery,
  useTheme,
  LinearProgress,
  Collapse,
} from "@mui/material";

import {
  Assessment,
  CheckCircle,
  Close,
  DoneAll,
  EditNote,
  PictureAsPdf,
  Save,
  Description,
  PeopleAlt,
  MenuBook,
  PendingActions,
  FilterAlt,
  Refresh,
  PersonOff,
  School,
  ExpandMore,
} from "@mui/icons-material";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useExamsByClass } from "@/hooks/useExam";
import { useStudentsByClass } from "@/hooks/useStudent";
import { useEnterResult, useClassResults } from "@/hooks/useResult";

import {
  downloadExamResultPdf,
  downloadStudentExamReportCard,
} from "@/utils/examResultPdf";

import ExcelResultImportExport from "@/components/ExcelResultImportExport";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
  errorHover: "#e63e39",
  disabledBg: "#b0b3b8",
  disabledText: "#e0e0e0",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  muted: "#6b7280",

  success: "#1d9e75",
  successSoft: "#e1f5ee",
  warning: "#854f0b",
  warningSoft: "#faeeda",
  danger: "#a32d2d",
  dangerSoft: "#fcebeb",
  info: "#185fa5",
  infoSoft: "#e6f1fb",
};

const CONTROL_H = 32;

const BTN_SX = {
  height: `${CONTROL_H}px`,
  minHeight: `${CONTROL_H}px`,
  px: 1.5,
  fontWeight: 500,
  fontSize: "12.5px",
  textTransform: "none",
  boxShadow: "none",
  borderRadius: "6px",
  whiteSpace: "nowrap",
};

const ICON_SX = { fontSize: "16px", marginRight: "5px" };

const CARD_SX = {
  border: "1px solid",
  borderColor: THEME.divider,
  borderRadius: "8px",
  overflow: "hidden",
  bgcolor: "#fff",
};

const STRIP_SX = {
  px: 2,
  py: 1.25,
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  bgcolor: "#fcfcfd",
};

const TH_SX = {
  bgcolor: THEME.primary,
  color: THEME.headerText,
  fontWeight: 600,
  fontSize: "11.5px",
  letterSpacing: "0.5px",
  borderBottom: "none",
  py: 1,
  px: 1.75,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  py: 0.9,
  px: 1.75,
};

const selectSx = {
  height: `${CONTROL_H}px`,
  bgcolor: "#fff",
  borderRadius: "6px",
  fontSize: "12.5px",

  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
    borderWidth: 1,
  },

  "& .MuiSelect-select": {
    display: "flex",
    alignItems: "center",
    py: 0,
    px: 1.25,
    fontSize: "12.5px",
  },
};

const inputSx = {
  "& .MuiOutlinedInput-root": {
    height: 34,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "13px",

    "& fieldset": { borderColor: THEME.divider },
    "&:hover fieldset": { borderColor: THEME.primary },
    "&.Mui-focused fieldset": { borderColor: THEME.primary, borderWidth: 1 },
  },
};

const PAGE_SIZE_OPTIONS = [25, 50, 100];

/* =========================================================
   MARK CLAMP / VALIDATION HELPERS
   ---------------------------------------------------------
   Mirrors portal/teacher-results/page.jsx's helpers so admin
   entry gets the same "fill according to max marks" behaviour
   instead of only a non-enforced HTML `max` attribute.
========================================================= */

const clampMarkValue = (rawValue, max) => {
  if (rawValue === "" || rawValue === null || rawValue === undefined) {
    return "";
  }

  const numeric = Number(rawValue);

  if (Number.isNaN(numeric)) {
    return "";
  }

  let clamped = numeric;

  if (clamped < 0) {
    clamped = 0;
  }

  if (typeof max === "number" && max > 0 && clamped > max) {
    clamped = max;
  }

  return clamped;
};

const isMarkOverMax = (rawValue, max) => {
  if (rawValue === "" || rawValue === null || rawValue === undefined) {
    return false;
  }

  const numeric = Number(rawValue);

  if (Number.isNaN(numeric)) {
    return false;
  }

  return typeof max === "number" && max > 0 && numeric > max;
};

const isMarkNegative = (rawValue) => {
  if (rawValue === "" || rawValue === null || rawValue === undefined) {
    return false;
  }

  const numeric = Number(rawValue);

  return !Number.isNaN(numeric) && numeric < 0;
};

/* =========================================================
   TAG
========================================================= */

function Tag({ icon, label, bg, color }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        height: "21px",
        px: 1,
        borderRadius: "10px",
        bgcolor: bg,
        color,
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.2px",
        whiteSpace: "nowrap",
        "& svg": { fontSize: "13px" },
      }}
    >
      {icon}
      {label}
    </Box>
  );
}

/* =========================================================
   MAIN PAGE
========================================================= */

export default function ResultsPage() {
  const theme = useTheme();

  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const { data: classes = [], isLoading: classesLoading } = useClasses();

  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [examId, setExamId] = useState("");

  /* =====================================================
     FILTER DATA
  ===================================================== */

  const selectedClassForSections = classes.find((c) => c._id === classId);

  const classHasSections = Boolean(selectedClassForSections?.hasSections);

  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? classId : undefined
  );

  const sectionReady = !classHasSections || Boolean(sectionId);

  const { data: examsData, isLoading: examsLoading } = useExamsByClass(classId);

  const exams = useMemo(
    () => examsData?.data || examsData?.exams || [],
    [examsData]
  );

  const { data: studentsData, isLoading: studentsLoading } = useStudentsByClass(
    classId,
    { section: sectionId || undefined },
    {
      enabled: Boolean(classId) && sectionReady,
    }
  );

  const students = studentsData?.students ?? [];

  const { data: results = [], refetch: refetchResults } = useClassResults(examId);

  const { mutate: enterResult, isPending } = useEnterResult();

  const selectedExam = exams.find((e) => e._id === examId);

  const subjects = selectedExam?.subjects || [];

  const selectedSection = sections.find((s) => s._id === sectionId);

  /* =====================================================
     FORM STATE
  ===================================================== */

  const [marksForm, setMarksForm] = useState({});
  const [absentMap, setAbsentMap] = useState({});

  const [savedIds, setSavedIds] = useState({});
  const [savingIds, setSavingIds] = useState({});

  const [savingAll, setSavingAll] = useState(false);

  const [enterMarksStudent, setEnterMarksStudent] = useState(null);

  const hydratedForRef = useRef("");
  const userEditedRef = useRef(false);

  useEffect(() => {
    setMarksForm({});
    setAbsentMap({});
    setSavedIds({});
    setSavingIds({});

    hydratedForRef.current = "";
    userEditedRef.current = false;
  }, [examId]);

  /* =====================================================
     PAGINATION
  ===================================================== */

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  useEffect(() => {
    setPage(0);
  }, [examId, classId, sectionId, students.length]);

  const pagedStudents = useMemo(() => {
    const start = page * rowsPerPage;
    return students.slice(start, start + rowsPerPage);
  }, [students, page, rowsPerPage]);

  /* =====================================================
     STUDENT HELPERS
  ===================================================== */

  const getStudentId = (stu) => stu.user?._id || stu._id;

  const getStudentName = (stu) => stu.user?.name || stu.name || "Unknown Student";

  const getStudentRoll = (stu) =>
    stu.rollNumber || stu.admissionNumber || stu.user?.rollNumber || "-";

  /* =====================================================
     EXISTING RESULT HELPERS
  ===================================================== */

  const findStudentResult = (studentId) => {
    if (!studentId) return null;

    const safeResults = Array.isArray(results) ? results : [];

    return (
      safeResults.find((r) => {
        const resultStudentId =
          r?.student?._id ?? r?.studentId?._id ?? r?.studentId ?? null;

        return resultStudentId && String(resultStudentId) === String(studentId);
      }) || null
    );
  };

  const findExistingSubjectMark = (studentId, subjectId) => {
    const studentResult = findStudentResult(studentId);

    if (!studentResult) return null;

    const marks = Array.isArray(studentResult.marks) ? studentResult.marks : [];

    return (
      marks.find(
        (m) =>
          m?.subject && String(m.subject?._id || m.subject) === String(subjectId)
      ) || null
    );
  };

  const getExistingComponentValue = (studentId, subjectId, componentName) => {
    const subjectMark = findExistingSubjectMark(studentId, subjectId);

    if (!subjectMark) return "";

    const components = Array.isArray(subjectMark.components)
      ? subjectMark.components
      : [];

    const componentMark = components.find(
      (c) => String(c.component) === String(componentName)
    );

    return componentMark?.marksObtained ?? "";
  };

  const getExistingSimpleSubjectValue = (studentId, subjectId) => {
    const subjectMark = findExistingSubjectMark(studentId, subjectId);

    return subjectMark?.marksObtained ?? "";
  };

  /* =====================================================
     HYDRATE EXISTING MARKS
  ===================================================== */

  useEffect(() => {
    if (
      !selectedExam ||
      !students.length ||
      !Array.isArray(results) ||
      !results.length
    ) {
      return;
    }

    if (hydratedForRef.current === examId) {
      return;
    }

    // Never overwrite marks typed by the admin.
    if (userEditedRef.current) {
      return;
    }

    const nextMarksForm = {};

    students.forEach((stu) => {
      const studentId = getStudentId(stu);

      if (!studentId) return;

      const studentMarks = {};

      subjects.forEach((s) => {
        const components = Array.isArray(s.components) ? s.components : [];

        if (components.length > 0) {
          const componentValues = {};

          components.forEach((c) => {
            const value = getExistingComponentValue(studentId, s.subject, c.name);

            if (value !== "") {
              componentValues[c.name] = value;
            }
          });

          if (Object.keys(componentValues).length) {
            studentMarks[s.subject] = componentValues;
          }
        } else {
          const value = getExistingSimpleSubjectValue(studentId, s.subject);

          if (value !== "") {
            studentMarks[s.subject] = {
              Marks: value,
            };
          }
        }
      });

      if (Object.keys(studentMarks).length) {
        nextMarksForm[studentId] = studentMarks;
      }
    });

    setMarksForm(nextMarksForm);

    hydratedForRef.current = examId;
  }, [selectedExam, students, results, examId]);

  /* =====================================================
     INPUT VALUE
  ===================================================== */

  const getMarkInputValue = (studentId, subjectId, componentName) => {
    const hasValue = Object.prototype.hasOwnProperty.call(
      marksForm[studentId]?.[subjectId] || {},
      componentName
    );

    if (hasValue) {
      return marksForm[studentId][subjectId][componentName];
    }

    return componentName === "Marks"
      ? getExistingSimpleSubjectValue(studentId, subjectId)
      : getExistingComponentValue(studentId, subjectId, componentName);
  };

  /* =====================================================
     MARK CHANGE
  ===================================================== */

  const handleMarkChange = (studentId, subjectId, componentName, value) => {
    userEditedRef.current = true;

    setMarksForm((prev) => ({
      ...prev,

      [studentId]: {
        ...prev[studentId],

        [subjectId]: {
          ...prev[studentId]?.[subjectId],

          [componentName]: value,
        },
      },
    }));

    setSavedIds((prev) => ({
      ...prev,
      [studentId]: false,
    }));
  };

  /* =====================================================
     MARK BLUR (clamp into 0..max once the user leaves the
     field — not on every keystroke, that would fight typing
     e.g. "15" against a max of 10 truncating to "1")
  ===================================================== */

  const handleMarkBlur = (studentId, subjectId, componentName, max) => {
    setMarksForm((prev) => {
      const current = prev[studentId]?.[subjectId]?.[componentName];
      const clamped = clampMarkValue(current, max);

      if (clamped === current) {
        return prev;
      }

      return {
        ...prev,

        [studentId]: {
          ...prev[studentId],

          [subjectId]: {
            ...prev[studentId]?.[subjectId],

            [componentName]: clamped,
          },
        },
      };
    });
  };

  /* =====================================================
     ROW VALIDATION — a row can't be saved while any mark
     exceeds its subject/component max, or is negative.
  ===================================================== */

  const getRowInvalidReason = (studentId) => {
    if (!selectedExam || absentMap[studentId]) {
      return null;
    }

    for (const s of subjects) {
      const components = Array.isArray(s.components) ? s.components : [];

      if (components.length > 0) {
        for (const c of components) {
          const value = getMarkInputValue(studentId, s.subject, c.name);

          if (isMarkNegative(value) || isMarkOverMax(value, c.maxMarks)) {
            return `${c.name} exceeds allowed marks`;
          }
        }
      } else {
        const value = getMarkInputValue(studentId, s.subject, "Marks");

        if (isMarkNegative(value) || isMarkOverMax(value, s.maxMarks)) {
          return `${s.subjectName} exceeds allowed marks`;
        }
      }
    }

    return null;
  };

  /* =====================================================
     ABSENT
  ===================================================== */

  const toggleAbsent = (studentId) => {
    userEditedRef.current = true;

    setAbsentMap((prev) => ({
      ...prev,
      [studentId]: !prev[studentId],
    }));

    setSavedIds((prev) => ({
      ...prev,
      [studentId]: false,
    }));
  };

  /* =====================================================
     BUILD MARKS PAYLOAD
  ===================================================== */

  const buildMarksPayload = (studentId) => {
    if (!selectedExam) return [];

    const isAbsent = Boolean(absentMap[studentId]);

    return subjects.map((s) => {
      const components = Array.isArray(s.components) ? s.components : [];

      if (components.length > 0) {
        return {
          subject: s.subject,

          status: isAbsent ? "ABSENT" : "PRESENT",

          components: components.map((c) => ({
            component: c.name,

            marksObtained: isAbsent
              ? 0
              : Number(
                  clampMarkValue(
                    getMarkInputValue(studentId, s.subject, c.name),
                    c.maxMarks
                  ) || 0
                ),
          })),
        };
      }

      return {
        subject: s.subject,

        status: isAbsent ? "ABSENT" : "PRESENT",

        marksObtained: isAbsent
          ? 0
          : Number(
              clampMarkValue(
                getMarkInputValue(studentId, s.subject, "Marks"),
                s.maxMarks
              ) || 0
            ),
      };
    });
  };

  /* =====================================================
     SAVE SINGLE STUDENT
  ===================================================== */

  const handleSave = (studentId, { onSuccess } = {}) => {
    if (!selectedExam || getRowInvalidReason(studentId)) return;

    setSavingIds((prev) => ({
      ...prev,
      [studentId]: true,
    }));

    enterResult(
      {
        examId,
        studentId,
        marks: buildMarksPayload(studentId),
      },
      {
        onSuccess: () => {
          setSavedIds((prev) => ({
            ...prev,
            [studentId]: true,
          }));

          onSuccess?.();
        },

        onSettled: () => {
          setSavingIds((prev) => ({
            ...prev,
            [studentId]: false,
          }));
        },
      }
    );
  };

  /* =====================================================
     SAVE ALL
  ===================================================== */

  const handleSaveAll = async () => {
    if (!selectedExam || !students.length || savingAll) {
      return;
    }

    setSavingAll(true);

    for (const stu of students) {
      const studentId = getStudentId(stu);

      if (!studentId || getRowInvalidReason(studentId)) continue;

      await new Promise((resolve) => {
        enterResult(
          {
            examId,
            studentId,
            marks: buildMarksPayload(studentId),
          },
          {
            onSuccess: () => {
              setSavedIds((prev) => ({
                ...prev,
                [studentId]: true,
              }));
            },

            onSettled: resolve,
          }
        );
      });
    }

    setSavingAll(false);
  };

  /* =====================================================
     DOWNLOAD PDF
  ===================================================== */

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!selectedExam || !students.length) return;

    setIsDownloadingPdf(true);

    try {
      await downloadExamResultPdf({
        examName: selectedExam.examName,

        className: selectedClassForSections?.className,

        sectionName: selectedSection?.name,

        academicYear: selectedExam.academicYear,

        subjects,

        students,

        results,
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  /* =====================================================
     STUDENT REPORT CARD
  ===================================================== */

  const [downloadingReportCardId, setDownloadingReportCardId] = useState("");

  const handleDownloadReportCard = async (stu) => {
    if (!selectedExam) return;

    const studentId = getStudentId(stu);

    const studentResult = findStudentResult(studentId);

    setDownloadingReportCardId(studentId);

    try {
      await downloadStudentExamReportCard({
        examName: selectedExam.examName,

        className: selectedClassForSections?.className,

        sectionName: selectedSection?.name,

        academicYear: selectedExam.academicYear,

        subjects,

        student: stu,

        result: studentResult,
      });
    } finally {
      setDownloadingReportCardId("");
    }
  };

  /* =====================================================
     SUMMARY
  ===================================================== */

  const existingResultCount = useMemo(() => {
    return students.filter((stu) => {
      const studentId = getStudentId(stu);

      return (
        Boolean(savedIds[studentId]) ||
        Boolean(
          (Array.isArray(results) ? results : []).find((r) => {
            const id = r?.student?._id ?? r?.studentId?._id ?? r?.studentId;

            return id && String(id) === String(studentId);
          })
        )
      );
    }).length;
  }, [students, results, savedIds]);

  const pendingCount = Math.max(students.length - existingResultCount, 0);

  const progress = students.length
    ? Math.round((existingResultCount / students.length) * 100)
    : 0;

  /* =====================================================
     RESET FILTERS
  ===================================================== */

  const handleResetFilters = () => {
    setClassId("");
    setSectionId("");
    setExamId("");
  };

  /* =====================================================
     LOADING STATES
  ===================================================== */

  const showResults = Boolean(selectedExam && students.length > 0);

  const studentsReady = Boolean(classId && sectionReady && !studentsLoading);

  /* =====================================================
     EXCEL PANEL (results box ke andar, toggle)
  ===================================================== */

  const [excelOpen, setExcelOpen] = useState(false);

  // bulk import ke baad: results dobara lao aur hydration reset karo,
  // warna table pe purana "Pending" hi dikhta rehta tha.
  const handleImported = () => {
    hydratedForRef.current = "";
    userEditedRef.current = false;

    setMarksForm({});
    setSavedIds({});

    refetchResults();
  };

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* =================================================
          SUMMARY — sabse upar, progress bhi isi row me
      ================================================= */}

      <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(3, minmax(0, 1fr))",
              lg: "repeat(5, minmax(0, 1fr))",
            },
            gap: 1,
            mb: 1.25,
          }}
        >
          <SummaryCard
            icon={<PeopleAlt />}
            label="Students"
            value={studentsReady ? students.length : "--"}
            color={THEME.info}
            bg={THEME.infoSoft}
          />

          <SummaryCard
            icon={<MenuBook />}
            label="Subjects"
            value={showResults ? subjects.length : "--"}
            color={THEME.primary}
            bg={THEME.primarySoft}
          />

          <SummaryCard
            icon={<CheckCircle />}
            label="Saved"
            value={showResults ? existingResultCount : "--"}
            color={THEME.success}
            bg={THEME.successSoft}
          />

          <SummaryCard
            icon={<PendingActions />}
            label="Pending"
            value={showResults ? pendingCount : "--"}
            color={THEME.warning}
            bg={THEME.warningSoft}
          />

          <ProgressCard
            ready={showResults}
            value={progress}
            done={existingResultCount}
            total={students.length}
          />
        </Box>

      {/* =================================================
          MAIN BOX — actions + filters + table, sab ek box
      ================================================= */}

      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* ROW 1 — actions, filter line ke bilkul upar */}
        <Stack
          direction="row"
          justifyContent="flex-end"
          alignItems="center"
          spacing={0.75}
          flexWrap="wrap"
          rowGap={0.75}
          sx={{
            px: 2,
            py: 1,
            borderBottom: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
          }}
        >
          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={() => setExcelOpen((prev) => !prev)}
            disabled={!showResults}
            sx={{
              ...BTN_SX,
              minWidth: 150,
              color: excelOpen ? THEME.primary : THEME.muted,
              borderColor: excelOpen ? THEME.primary : THEME.divider,
              bgcolor: excelOpen ? THEME.primarySoft : "#fff",
              "&:hover": {
                borderColor: THEME.primary,
                backgroundColor: THEME.primarySoft,
                color: THEME.primary,
              },
              "&.Mui-disabled": {
                borderColor: THEME.divider,
                color: THEME.disabledBg,
                bgcolor: "#fff",
              },
            }}
          >
            <Description sx={ICON_SX} />
            Import / Export
            <ExpandMore
              sx={{
                fontSize: "16px",
                ml: 0.25,
                transition: "transform .2s ease",
                transform: excelOpen ? "rotate(180deg)" : "none",
              }}
            />
          </Button>

          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf || !showResults}
            sx={{
              ...BTN_SX,
              minWidth: 124,
              color: "#2a2929",
              borderColor: "#787878",
              bgcolor: "#ffb413",
              "&:hover": {
                borderColor:"white",
                backgroundColor: "#ffb412",
                color: "white"
              },
              "&.Mui-disabled": {
                borderColor: THEME.divider,
                color: THEME.disabledBg,
                bgcolor: "#fff",
              },
            }}
          >
            <PictureAsPdf sx={ICON_SX} />
            {isDownloadingPdf ? "Preparing..." : "Export PDF"}
          </Button>

          <Button
            size="small"
            variant="contained"
            color="inherit"
            onClick={handleSaveAll}
            disabled={savingAll || isPending || !showResults}
            sx={{
              ...BTN_SX,
              minWidth: 112,
              background: `${THEME.primary} !important`,
              color: "#fff",
              "&:hover": { background: `${THEME.primary} !important` },
              "&.Mui-disabled": {
                background: `${THEME.disabledBg} !important`,
                color: THEME.disabledText,
              },
            }}
          >
            <DoneAll sx={ICON_SX} />
            {savingAll ? "Saving..." : "Save All"}
          </Button>
        </Stack>

        {/* ROW 2 — title left, filters right */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          spacing={1}
          sx={{
            px: 2,
            py: 1.25,
            borderBottom: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fff",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
            >
              {selectedExam ? selectedExam.examName : "Enter Results"}
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {classId
                  ? `Class ${selectedClassForSections?.className || ""}${
                      selectedSection ? ` / ${selectedSection.name}` : ""
                    }`
                  : "No class selected"}
              </Typography>

              {showResults && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {subjects.length} subjects
                  </Typography>

                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {existingResultCount}/{students.length} saved
                  </Typography>
                </>
              )}

              {savingAll && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.primary, fontWeight: 500 }}>
                    saving all
                  </Typography>
                </>
              )}
            </Stack>
          </Box>

          {/* FILTERS — title ke right side me */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={0.75}
            sx={{ flexShrink: 0 }}
          >
            <FilterAlt
              sx={{ fontSize: "16px", color: THEME.muted, display: { xs: "none", sm: "block" } }}
            />

            {/* CLASS */}
            <Select
              displayEmpty
              size="small"
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                setSectionId("");
                setExamId("");
              }}
              disabled={classesLoading}
              sx={{ ...selectSx, width: { xs: "100%", sm: 142 }, flexShrink: 0 }}
            >
              <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                {classesLoading ? "Loading classes..." : "Select class"}
              </MenuItem>

              {classes.map((c) => (
                <MenuItem key={c._id} value={c._id} sx={{ fontSize: "13px" }}>
                  {c.className}
                </MenuItem>
              ))}
            </Select>

            {/* SECTION */}
            {classHasSections ? (
              <Select
                displayEmpty
                size="small"
                value={sectionId}
                onChange={(e) => {
                  setSectionId(e.target.value);
                  setExamId("");
                }}
                disabled={sectionsLoading || !classId}
                sx={{ ...selectSx, width: { xs: "100%", sm: 132 }, flexShrink: 0 }}
              >
                <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                  {sectionsLoading ? "Loading sections..." : "Select section"}
                </MenuItem>

                {sections.map((sec) => (
                  <MenuItem key={sec._id} value={sec._id} sx={{ fontSize: "13px" }}>
                    {sec.name}
                  </MenuItem>
                ))}
              </Select>
            ) : (
              <Box
                sx={{
                  height: CONTROL_H,
                  width: { xs: "100%", sm: 132 },
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  px: 1.25,
                  border: "1px solid",
                  borderColor: THEME.divider,
                  borderRadius: "6px",
                  bgcolor: "#f6f7f9",
                }}
              >
                <Typography noWrap sx={{ fontSize: "12px", color: THEME.muted }}>
                  {!classId ? "Select class" : "No sections"}
                </Typography>
              </Box>
            )}

            {/* EXAM */}
            <Select
              displayEmpty
              size="small"
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              disabled={!classId || !sectionReady || examsLoading}
              sx={{ ...selectSx, width: { xs: "100%", sm: 180 }, flexShrink: 0 }}
            >
              <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                {!classId
                  ? "Select class first"
                  : !sectionReady
                    ? "Select section first"
                    : examsLoading
                      ? "Loading examinations..."
                      : "Select examination"}
              </MenuItem>

              {exams.map((ex) => (
                <MenuItem key={ex._id} value={ex._id} sx={{ fontSize: "13px" }}>
                  {ex.examName}
                </MenuItem>
              ))}
            </Select>

            <Tooltip title="Reset filters">
              <span>
                <IconButton
                  onClick={handleResetFilters}
                  disabled={!classId && !sectionId && !examId}
                  sx={{
                    width: CONTROL_H,
                    height: CONTROL_H,
                    flexShrink: 0,
                    border: "1px solid",
                    borderColor: THEME.divider,
                    borderRadius: "6px",
                    color: THEME.muted,
                    bgcolor: "#fff",
                    "&:hover": {
                      color: THEME.primary,
                      bgcolor: THEME.primarySoft,
                      borderColor: THEME.primary,
                    },
                    "&.Mui-disabled": { borderColor: THEME.divider, color: THEME.disabledBg },
                  }}
                >
                  <Refresh sx={{ fontSize: "17px" }} />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Stack>

        {/* EXCEL IMPORT / EXPORT — collapsible */}
        <Collapse in={excelOpen && showResults} unmountOnExit>
          <Box
            sx={{
              px: 1.75,
              py: 1.5,
              borderBottom: "1px solid",
              borderColor: THEME.divider,
              bgcolor: THEME.zebra,
            }}
          >
            {selectedExam && (
              <ExcelResultImportExport
                examId={examId}
                examName={selectedExam.examName}
                subjects={subjects}
                onImported={handleImported}
              />
            )}
          </Box>
        </Collapse>

        {/* EMPTY / LOADING STATES */}

        {!classId && (
          <StatePanel
            icon={<School />}
            title="Select a class to get started"
            description="Choose a class, section and examination to manage student results."
          />
        )}

        {classId && !sectionReady && (
          <StatePanel
            icon={<FilterAlt />}
            title="Select a section"
            description="Choose a section to load the correct student list."
          />
        )}

        {classId && sectionReady && studentsLoading && (
          <Box sx={{ p: 2 }}>
            <Stack spacing={0.75}>
              <Skeleton variant="rounded" height={30} />
              <Skeleton variant="rounded" height={30} />
              <Skeleton variant="rounded" height={30} />
            </Stack>
          </Box>
        )}

        {classId && sectionReady && !studentsLoading && !students.length && (
          <StatePanel
            icon={<PeopleAlt />}
            title="No students found"
            description="There are no students available in this class or section."
          />
        )}

        {classId && sectionReady && students.length > 0 && !examId && (
          <StatePanel
            icon={<Assessment />}
            title="Select an examination"
            description="Choose an examination above to enter or view marks."
          />
        )}

        {/* STUDENT LIST */}
        {showResults && (
          <>
            <TableContainer
              sx={{
                width: "100%",
                overflowX: "auto",

                "&::-webkit-scrollbar": { width: 6, height: 6 },
                "&::-webkit-scrollbar-thumb": {
                  bgcolor: THEME.divider,
                  borderRadius: 10,
                },
              }}
            >
              <Table size="small" sx={{ minWidth: 860 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...TH_SX, width: 90 }}>ROLL NO</TableCell>

                    <TableCell sx={{ ...TH_SX, minWidth: 200 }}>STUDENT NAME</TableCell>

                    <TableCell sx={{ ...TH_SX, minWidth: 170 }}>FATHER&apos;S NAME</TableCell>

                    <TableCell align="center" sx={{ ...TH_SX, width: 120 }}>
                      STATUS
                    </TableCell>

                    <TableCell align="center" sx={{ ...TH_SX, width: 190 }}>
                      ACTION
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {pagedStudents.map((stu, index) => {
                    const studentId = getStudentId(stu);
                    const name = getStudentName(stu);

                    const isSaved = Boolean(savedIds[studentId]);
                    const isRowSaving = Boolean(savingIds[studentId]);
                    const isAbsent = Boolean(absentMap[studentId]);
                    const invalidReason = getRowInvalidReason(studentId);

                    return (
                      <TableRow
                        key={`${studentId}-${examId}`}
                        sx={{
                          bgcolor: invalidReason
                            ? THEME.dangerSoft
                            : index % 2 === 1
                              ? THEME.zebra
                              : "#fff",

                          "&:hover": { bgcolor: THEME.primarySoft },

                          "&:last-child td": { borderBottom: 0 },
                        }}
                      >
                        {/* ROLL NO */}
                        <TableCell sx={{ ...TD_SX, fontWeight: 500, color: "#111" }}>
                          {getStudentRoll(stu)}
                        </TableCell>

                        {/* STUDENT NAME */}
                        <TableCell sx={TD_SX}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Box
                              sx={{
                                width: 26,
                                height: 26,
                                flexShrink: 0,
                                borderRadius: "50%",
                                bgcolor: THEME.primarySoft,
                                color: THEME.primary,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "11px",
                                fontWeight: 600,
                              }}
                            >
                              {name.charAt(0).toUpperCase()}
                            </Box>

                            <Typography
                              noWrap
                              sx={{
                                fontSize: "13px",
                                fontWeight: 500,
                                color: "#111",
                                maxWidth: 220,
                              }}
                            >
                              {name}
                            </Typography>
                          </Stack>
                        </TableCell>

                        {/* FATHER'S NAME */}
                        <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                          {stu.fatherName || "--"}
                        </TableCell>

                        {/* STATUS */}
                        <TableCell align="center" sx={TD_SX}>
                          {isAbsent ? (
                            <Tag
                              icon={<PersonOff />}
                              label="Absent"
                              bg={THEME.dangerSoft}
                              color={THEME.danger}
                            />
                          ) : isSaved ? (
                            <Tag
                              icon={<CheckCircle />}
                              label="Saved"
                              bg={THEME.successSoft}
                              color={THEME.success}
                            />
                          ) : (
                            <Tag
                              label="Pending"
                              bg={THEME.warningSoft}
                              color={THEME.warning}
                            />
                          )}
                        </TableCell>

                        {/* ACTION */}
                        <TableCell align="center" sx={TD_SX}>
                          <Stack
                            direction="row"
                            spacing={0.5}
                            alignItems="center"
                            justifyContent="center"
                          >
                            <Tooltip title="Download report card">
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => handleDownloadReportCard(stu)}
                                  disabled={downloadingReportCardId === studentId}
                                  sx={{
                                    color: THEME.primary,
                                    "&:hover": { bgcolor: THEME.primarySoft },
                                  }}
                                >
                                  <Description sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>

                            <Button
                              size="small"
                              variant={isSaved ? "outlined" : "contained"}
                              color="inherit"
                              onClick={() => setEnterMarksStudent(stu)}
                              disabled={isRowSaving || savingAll}
                              sx={{
                                height: "28px",
                                minHeight: "28px",
                                minWidth: 104,
                                px: 1,
                                fontSize: "11.5px",
                                fontWeight: 500,
                                textTransform: "none",
                                boxShadow: "none",
                                borderRadius: "6px",
                                ...(isSaved
                                  ? {
                                      color: THEME.success,
                                      borderColor: THEME.success,
                                      bgcolor: "#fff",
                                      "&:hover": {
                                        borderColor: THEME.success,
                                        bgcolor: THEME.successSoft,
                                      },
                                    }
                                  : {
                                      background: `${THEME.primary} !important`,
                                      color: "#fff",
                                      "&:hover": {
                                        background: `${THEME.primary} !important`,
                                      },
                                      "&.Mui-disabled": {
                                        background: `${THEME.disabledBg} !important`,
                                        color: THEME.disabledText,
                                      },
                                    }),
                              }}
                            >
                              {isSaved ? (
                                <CheckCircle sx={{ fontSize: "14px", mr: 0.5 }} />
                              ) : (
                                <EditNote sx={{ fontSize: "15px", mr: 0.5 }} />
                              )}
                              {isRowSaving ? "Saving..." : isSaved ? "Saved" : "Enter Marks"}
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            {/* PAGINATION */}
            <TablePagination
              component="div"
              count={students.length}
              page={page}
              onPageChange={(e, newPage) => setPage(newPage)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setPage(0);
              }}
              rowsPerPageOptions={PAGE_SIZE_OPTIONS}
              labelRowsPerPage="Rows:"
              labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
              sx={{
                borderTop: "1px solid",
                borderColor: THEME.divider,
                minHeight: "42px",
                "& .MuiTablePagination-toolbar": { minHeight: "42px", px: 1.75 },
                "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
                  fontSize: "12.5px",
                  color: THEME.muted,
                },
                "& .MuiTablePagination-select": { fontSize: "12.5px" },
                "& .MuiTablePagination-actions .MuiIconButton-root": {
                  color: THEME.muted,
                  "&:hover": { backgroundColor: THEME.primarySoft, color: THEME.primary },
                  "&.Mui-disabled": { color: THEME.disabledBg },
                },
              }}
            />
          </>
        )}
      </Paper>

      {showResults && (
        <>
          {/* =================================================
              ENTER MARKS DIALOG
          ================================================= */}

          <Dialog
            open={Boolean(enterMarksStudent)}
            onClose={() => setEnterMarksStudent(null)}
            fullWidth
            maxWidth="sm"
            fullScreen={isMobile}
            PaperProps={{ sx: { borderRadius: isMobile ? 0 : "8px" } }}
          >
            {enterMarksStudent &&
              (() => {
                const stu = enterMarksStudent;
                const studentId = getStudentId(stu);
                const name = getStudentName(stu);

                const isAbsent = Boolean(absentMap[studentId]);
                const isRowSaving = Boolean(savingIds[studentId]);
                const invalidReason = getRowInvalidReason(studentId);

                return (
                  <>
                    <DialogTitle sx={{ pb: 1, pt: 2 }}>
                      <Stack direction="row" alignItems="flex-start" spacing={1}>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}
                          >
                            {name}
                          </Typography>

                          <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                            Roll No: {getStudentRoll(stu)}
                            {stu.fatherName ? ` · Father: ${stu.fatherName}` : ""}
                          </Typography>
                        </Box>

                        <IconButton
                          size="small"
                          onClick={() => setEnterMarksStudent(null)}
                          sx={{ mt: -0.5 }}
                        >
                          <Close sx={{ fontSize: "18px" }} />
                        </IconButton>
                      </Stack>
                    </DialogTitle>

                    <Divider sx={{ borderColor: THEME.divider }} />

                    <DialogContent sx={{ pt: 2.5 }}>
                      {/* ABSENT TOGGLE */}
                      <Box
                        sx={{
                          mb: 2,
                          px: 1.25,
                          py: 0.5,
                          borderRadius: "6px",
                          bgcolor: isAbsent ? THEME.dangerSoft : "#f6f7f9",
                          border: "1px solid",
                          borderColor: isAbsent ? THEME.dangerSoft : THEME.divider,
                        }}
                      >
                        <FormControlLabel
                          sx={{ m: 0, width: "100%" }}
                          control={
                            <Checkbox
                              size="small"
                              checked={isAbsent}
                              onChange={() => toggleAbsent(studentId)}
                              sx={{
                                p: 0.5,
                                color: THEME.disabledBg,
                                "&.Mui-checked": { color: THEME.danger },
                              }}
                            />
                          }
                          label={
                            <Typography
                              sx={{
                                fontSize: "12.5px",
                                fontWeight: 500,
                                color: isAbsent ? THEME.danger : "#111",
                              }}
                            >
                              Mark student absent
                            </Typography>
                          }
                        />
                      </Box>

                      {/* SUBJECTS */}
                      <Stack spacing={1.25}>
                        {subjects.map((s) => {
                          const hasComponents =
                            Array.isArray(s.components) && s.components.length > 0;

                          return (
                            <Box
                              key={s.subject}
                              sx={{
                                p: 1.25,
                                border: "1px solid",
                                borderColor: THEME.divider,
                                borderRadius: "6px",
                                bgcolor: THEME.zebra,
                              }}
                            >
                              <Stack
                                direction="row"
                                justifyContent="space-between"
                                alignItems="center"
                                spacing={1}
                                sx={{ mb: 1 }}
                              >
                                <Typography
                                  sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}
                                >
                                  {s.subjectName}
                                </Typography>

                                <Typography
                                  sx={{
                                    fontSize: "11px",
                                    color: THEME.muted,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  Max: {s.maxMarks}
                                </Typography>
                              </Stack>

                              <Box
                                sx={{
                                  display: "grid",
                                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                                  gap: 1,
                                }}
                              >
                                {hasComponents ? (
                                  s.components.map((c) => (
                                    <Box key={c.name}>
                                      <Typography
                                        sx={{
                                          fontSize: "11px",
                                          fontWeight: 500,
                                          color: THEME.muted,
                                          mb: 0.5,
                                        }}
                                      >
                                        {c.name} / {c.maxMarks}
                                      </Typography>

                                      <TextField
                                        fullWidth
                                        size="small"
                                        type="number"
                                        value={getMarkInputValue(
                                          studentId,
                                          s.subject,
                                          c.name
                                        )}
                                        onChange={(e) =>
                                          handleMarkChange(
                                            studentId,
                                            s.subject,
                                            c.name,
                                            e.target.value
                                          )
                                        }
                                        onBlur={() =>
                                          handleMarkBlur(
                                            studentId,
                                            s.subject,
                                            c.name,
                                            c.maxMarks
                                          )
                                        }
                                        error={isMarkOverMax(
                                          getMarkInputValue(studentId, s.subject, c.name),
                                          c.maxMarks
                                        )}
                                        disabled={isAbsent}
                                        inputProps={{
                                          min: 0,
                                          max: c.maxMarks,
                                          step: "any",
                                        }}
                                        sx={inputSx}
                                      />
                                    </Box>
                                  ))
                                ) : (
                                  <Box>
                                    <Typography
                                      sx={{
                                        fontSize: "11px",
                                        fontWeight: 500,
                                        color: THEME.muted,
                                        mb: 0.5,
                                      }}
                                    >
                                      Marks / {s.maxMarks}
                                    </Typography>

                                    <TextField
                                      fullWidth
                                      size="small"
                                      type="number"
                                      value={getMarkInputValue(
                                        studentId,
                                        s.subject,
                                        "Marks"
                                      )}
                                      onChange={(e) =>
                                        handleMarkChange(
                                          studentId,
                                          s.subject,
                                          "Marks",
                                          e.target.value
                                        )
                                      }
                                      onBlur={() =>
                                        handleMarkBlur(
                                          studentId,
                                          s.subject,
                                          "Marks",
                                          s.maxMarks
                                        )
                                      }
                                      error={isMarkOverMax(
                                        getMarkInputValue(studentId, s.subject, "Marks"),
                                        s.maxMarks
                                      )}
                                      disabled={isAbsent}
                                      inputProps={{
                                        min: 0,
                                        max: s.maxMarks,
                                        step: "any",
                                      }}
                                      sx={inputSx}
                                    />
                                  </Box>
                                )}
                              </Box>
                            </Box>
                          );
                        })}
                      </Stack>

                      {invalidReason && (
                        <Typography
                          sx={{
                            mt: 1.5,
                            fontSize: "12px",
                            fontWeight: 500,
                            color: THEME.danger,
                          }}
                        >
                          {invalidReason}
                        </Typography>
                      )}
                    </DialogContent>

                    <Divider sx={{ borderColor: THEME.divider }} />

                    <DialogActions sx={{ px: 2.5, py: 1.5 }}>
                      <Button
                        onClick={() => setEnterMarksStudent(null)}
                        sx={{ ...BTN_SX, color: THEME.muted }}
                      >
                        Cancel
                      </Button>

                      <Button
                        variant="contained"
                        color="inherit"
                        onClick={() =>
                          handleSave(studentId, {
                            onSuccess: () => setEnterMarksStudent(null),
                          })
                        }
                        disabled={isRowSaving || savingAll || Boolean(invalidReason)}
                        sx={{
                          ...BTN_SX,
                          minWidth: 130,
                          background: `${THEME.primary} !important`,
                          color: "#fff",
                          "&:hover": { background: `${THEME.primary} !important` },
                          "&.Mui-disabled": {
                            background: `${THEME.disabledBg} !important`,
                            color: THEME.disabledText,
                          },
                        }}
                      >
                        <Save sx={ICON_SX} />
                        {isRowSaving ? "Saving..." : "Save Marks"}
                      </Button>
                    </DialogActions>
                  </>
                );
              })()}
          </Dialog>
        </>
      )}
    </Box>
  );
}

/* =========================================================
   DOT — meta separator
========================================================= */

function Dot() {
  return (
    <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted, flexShrink: 0 }} />
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({ icon, label, value, color, bg }) {
  return (
    <Paper elevation={0} sx={{ ...CARD_SX, px: 1.25, py: 1 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
        <Box
          sx={{
            width: 30,
            height: 30,
            flexShrink: 0,
            borderRadius: "6px",
            bgcolor: bg,
            color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            "& svg": { fontSize: 17 },
          }}
        >
          {icon}
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            noWrap
            sx={{
              fontSize: "10.5px",
              fontWeight: 600,
              color: THEME.muted,
              letterSpacing: "0.4px",
              textTransform: "uppercase",
              lineHeight: 1.3,
            }}
          >
            {label}
          </Typography>

          <Typography
            sx={{
              fontSize: "18px",
              lineHeight: 1.2,
              fontWeight: 600,
              color: value === "--" ? THEME.muted : "#111",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {value}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

/* =========================================================
   PROGRESS CARD — % complete, cards ke saath hi
========================================================= */

function ProgressCard({ ready, value, done, total }) {
  return (
    <Paper elevation={0} sx={{ ...CARD_SX, px: 1.25, py: 1 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
        <Box
          sx={{
            width: 30,
            height: 30,
            flexShrink: 0,
            borderRadius: "6px",
            bgcolor: THEME.primarySoft,
            color: THEME.primary,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            "& svg": { fontSize: 17 },
          }}
        >
          <Assessment />
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" alignItems="baseline" justifyContent="space-between" spacing={1}>
            <Typography
              noWrap
              sx={{
                fontSize: "10.5px",
                fontWeight: 600,
                color: THEME.muted,
                letterSpacing: "0.4px",
                textTransform: "uppercase",
                lineHeight: 1.3,
              }}
            >
              Complete
            </Typography>

            <Typography
              sx={{
                fontSize: "10.5px",
                color: THEME.muted,
                whiteSpace: "nowrap",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {ready ? `${done}/${total}` : ""}
            </Typography>
          </Stack>

          <Typography
            sx={{
              fontSize: "18px",
              lineHeight: 1.2,
              fontWeight: 600,
              color: ready ? "#111" : THEME.muted,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {ready ? `${value}%` : "--"}
          </Typography>

          <LinearProgress
            variant="determinate"
            value={ready ? value : 0}
            sx={{
              mt: 0.5,
              height: 3,
              borderRadius: 2,
              bgcolor: THEME.primarySoft,
              "& .MuiLinearProgress-bar": { bgcolor: THEME.primary, borderRadius: 2 },
            }}
          />
        </Box>
      </Stack>
    </Paper>
  );
}

/* =========================================================
   STATE PANEL
========================================================= */

function StatePanel({ icon, title, description }) {
  return (
    <Stack alignItems="center" justifyContent="center" spacing={0.75} sx={{ py: 5, px: 2 }}>
      <Box
        sx={{
          width: 44,
          height: 44,
          mb: 0.5,
          borderRadius: "8px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: THEME.primarySoft,
          color: THEME.primary,
          "& svg": { fontSize: 22 },
        }}
      >
        {icon}
      </Box>

      <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>{title}</Typography>

      <Typography
        sx={{ fontSize: "11.5px", color: THEME.muted, textAlign: "center", maxWidth: 420 }}
      >
        {description}
      </Typography>
    </Stack>
  );
}