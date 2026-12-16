
"use client";

import { useState, useEffect, useMemo, useRef } from "react";

import {
  Avatar,
  Box,
  Button,
  Chip,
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
} from "@mui/material";

import {
  Assessment,
  CheckCircle,
  Close,
  DoneAll,
  EditNote,
  PictureAsPdf,
  Save,
  School,
  Description,
  PeopleAlt,
  MenuBook,
  PendingActions,
  FilterAlt,
  Refresh,
  PersonOff,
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
   THEME
========================================================= */

const COLORS = {
  primary: "#6D28D9",
  primaryDark: "#5B21B6",
  primaryDeep: "#3B0764",
  accent: "#8B5CF6",

  page: "#F7F7FB",
  white: "#FFFFFF",

  surface: "#FAF5FF",
  border: "#EAE5F3",

  text: "#1E1B2E",
  muted: "#7C8496",
  lightMuted: "#A1A8B5",

  green: "#15803D",
  greenBg: "#F0FDF4",
  greenBorder: "#BBF7D0",

  red: "#DC2626",
  redBg: "#FEF2F2",
  redBorder: "#FECACA",

  orange: "#C2410C",
  orangeBg: "#FFF7ED",
  orangeBorder: "#FED7AA",
};

const selectSx = {
  height: 40,
  bgcolor: "#fff",
  borderRadius: "8px",
  fontSize: 13,
  fontWeight: 500,

  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "#E2E5ED",
  },

  "&:hover .MuiOutlinedInput-notchedOutline": {
    borderColor: COLORS.accent,
  },

  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: COLORS.primary,
    borderWidth: 1,
  },

  "& .MuiSelect-select": {
    py: 1,
    px: 1.5,
  },
};

const inputSx = {
  "& .MuiOutlinedInput-root": {
    height: 36,
    borderRadius: "7px",
    bgcolor: "#fff",
    fontSize: 13,

    "& fieldset": {
      borderColor: "#E2E5ED",
    },

    "&:hover fieldset": {
      borderColor: COLORS.accent,
    },

    "&.Mui-focused fieldset": {
      borderColor: COLORS.primary,
      borderWidth: 1,
    },
  },

  "& .MuiInputLabel-root": {
    fontSize: 11,
  },

  "& .MuiInputLabel-root.Mui-focused": {
    color: COLORS.primary,
  },
};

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
   MAIN PAGE
========================================================= */

export default function ResultsPage() {
  const theme = useTheme();

  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const {
    data: classes = [],
    isLoading: classesLoading,
  } = useClasses();

  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [examId, setExamId] = useState("");

  /* =====================================================
     FILTER DATA
  ===================================================== */

  const selectedClassForSections = classes.find(
    (c) => c._id === classId
  );

  const classHasSections = Boolean(
    selectedClassForSections?.hasSections
  );

  const {
    data: sections = [],
    isLoading: sectionsLoading,
  } = useSectionsByClass(
    classHasSections ? classId : undefined
  );

  const sectionReady =
    !classHasSections || Boolean(sectionId);

  const {
    data: examsData,
    isLoading: examsLoading,
  } = useExamsByClass(classId);

  const exams = useMemo(
    () => examsData?.data || examsData?.exams || [],
    [examsData]
  );

  const {
    data: studentsData,
    isLoading: studentsLoading,
  } = useStudentsByClass(
    classId,
    { section: sectionId || undefined },
    {
      enabled: Boolean(classId) && sectionReady,
    }
  );

  const students = studentsData?.students ?? [];

  const {
    data: results = [],
  } = useClassResults(examId);

  const {
    mutate: enterResult,
    isPending,
  } = useEnterResult();

  const selectedExam = exams.find(
    (e) => e._id === examId
  );

  const subjects = selectedExam?.subjects || [];

  const selectedSection = sections.find(
    (s) => s._id === sectionId
  );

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
     STUDENT HELPERS
  ===================================================== */

  const getStudentId = (stu) =>
    stu.user?._id || stu._id;

  const getStudentName = (stu) =>
    stu.user?.name || stu.name || "Unknown Student";

  const getStudentRoll = (stu) =>
    stu.rollNumber ||
    stu.admissionNumber ||
    stu.user?.rollNumber ||
    "-";

  /* =====================================================
     EXISTING RESULT HELPERS
  ===================================================== */

  const findStudentResult = (studentId) => {
    if (!studentId) return null;

    const safeResults = Array.isArray(results)
      ? results
      : [];

    return (
      safeResults.find((r) => {
        const resultStudentId =
          r?.student?._id ??
          r?.studentId?._id ??
          r?.studentId ??
          null;

        return (
          resultStudentId &&
          String(resultStudentId) === String(studentId)
        );
      }) || null
    );
  };

  const findExistingSubjectMark = (
    studentId,
    subjectId
  ) => {
    const studentResult = findStudentResult(studentId);

    if (!studentResult) return null;

    const marks = Array.isArray(studentResult.marks)
      ? studentResult.marks
      : [];

    return (
      marks.find(
        (m) =>
          m?.subject &&
          String(m.subject?._id || m.subject) ===
            String(subjectId)
      ) || null
    );
  };

  const getExistingComponentValue = (
    studentId,
    subjectId,
    componentName
  ) => {
    const subjectMark = findExistingSubjectMark(
      studentId,
      subjectId
    );

    if (!subjectMark) return "";

    const components = Array.isArray(subjectMark.components)
      ? subjectMark.components
      : [];

    const componentMark = components.find(
      (c) =>
        String(c.component) === String(componentName)
    );

    return componentMark?.marksObtained ?? "";
  };

  const getExistingSimpleSubjectValue = (
    studentId,
    subjectId
  ) => {
    const subjectMark = findExistingSubjectMark(
      studentId,
      subjectId
    );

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
        const components = Array.isArray(s.components)
          ? s.components
          : [];

        if (components.length > 0) {
          const componentValues = {};

          components.forEach((c) => {
            const value = getExistingComponentValue(
              studentId,
              s.subject,
              c.name
            );

            if (value !== "") {
              componentValues[c.name] = value;
            }
          });

          if (Object.keys(componentValues).length) {
            studentMarks[s.subject] = componentValues;
          }
        } else {
          const value = getExistingSimpleSubjectValue(
            studentId,
            s.subject
          );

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

  const getMarkInputValue = (
    studentId,
    subjectId,
    componentName
  ) => {
    const hasValue =
      Object.prototype.hasOwnProperty.call(
        marksForm[studentId]?.[subjectId] || {},
        componentName
      );

    if (hasValue) {
      return marksForm[studentId][subjectId][componentName];
    }

    return componentName === "Marks"
      ? getExistingSimpleSubjectValue(studentId, subjectId)
      : getExistingComponentValue(
          studentId,
          subjectId,
          componentName
        );
  };

  /* =====================================================
     MARK CHANGE
  ===================================================== */

  const handleMarkChange = (
    studentId,
    subjectId,
    componentName,
    value
  ) => {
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
      const components = Array.isArray(s.components)
        ? s.components
        : [];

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

  const [isDownloadingPdf, setIsDownloadingPdf] =
    useState(false);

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

  const [
    downloadingReportCardId,
    setDownloadingReportCardId,
  ] = useState("");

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
          (Array.isArray(results) ? results : []).find(
            (r) => {
              const id =
                r?.student?._id ??
                r?.studentId?._id ??
                r?.studentId;

              return (
                id && String(id) === String(studentId)
              );
            }
          )
        )
      );
    }).length;
  }, [students, results, savedIds]);

  const pendingCount = Math.max(
    students.length - existingResultCount,
    0
  );

  const progress = students.length
    ? Math.round(
        (existingResultCount / students.length) * 100
      )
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

  const showResults =
    selectedExam && students.length > 0;

  return (
    <PageContainer>

      {/* =================================================
          PAGE HEADER
      ================================================= */}

      <Box
        sx={{
          display: "flex",
          alignItems: { xs: "flex-start", sm: "center" },
          justifyContent: "space-between",
          gap: 2,
          flexWrap: "wrap",
          mb: 2.5,
        }}
      >
        <Stack
          direction="row"
          spacing={1.5}
          alignItems="center"
        >
          <Avatar
            variant="rounded"
            sx={{
              width: 44,
              height: 44,
              borderRadius: "11px",
              bgcolor: COLORS.surface,
              color: COLORS.primary,
              border: `1px solid ${COLORS.border}`,
            }}
          >
            <Assessment sx={{ fontSize: 23 }} />
          </Avatar>

          <Box>
            <Typography
              sx={{
                fontSize: {
                  xs: 20,
                  sm: 22,
                  md: 24,
                },
                fontWeight: 800,
                color: COLORS.text,
                letterSpacing: "-0.7px",
                lineHeight: 1.3,
              }}
            >
              Enter Results
            </Typography>

            <Typography
              sx={{
                fontSize: 12,
                color: COLORS.muted,
                mt: 0.35,
              }}
            >
              Manage examination marks and student performance
            </Typography>
          </Box>
        </Stack>

        {showResults && (
          <Chip
            icon={<School sx={{ fontSize: 16 }} />}
            label={`${selectedClassForSections?.className || ""}${
              selectedSection ? ` - ${selectedSection.name}` : ""
            }`}
            sx={{
              height: 30,
              borderRadius: "7px",
              bgcolor: "#fff",
              border: `1px solid ${COLORS.border}`,
              color: COLORS.primaryDark,
              fontWeight: 700,
              fontSize: 11.5,
              "& .MuiChip-icon": {
                color: COLORS.primary,
              },
            }}
          />
        )}
      </Box>

      {/* =================================================
          FILTER SECTION
      ================================================= */}

      <Paper
        elevation={0}
        sx={{
          ...cardSx,
          mb: 2,
        }}
      >
        <Box
          sx={{
            px: 2,
            py: 1.35,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            borderBottom: `1px solid ${COLORS.border}`,
          }}
        >
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
          >
            <FilterAlt
              sx={{
                color: COLORS.primary,
                fontSize: 19,
              }}
            />

            <Typography
              sx={{
                fontSize: 13.5,
                fontWeight: 750,
                color: COLORS.text,
              }}
            >
              Result Filters
            </Typography>
          </Stack>

          <Button
            size="small"
            startIcon={<Refresh sx={{ fontSize: 15 }} />}
            onClick={handleResetFilters}
            disabled={!classId && !sectionId && !examId}
            sx={{
              textTransform: "none",
              fontSize: 11.5,
              fontWeight: 650,
              color: COLORS.muted,
              minWidth: "auto",
              "&:hover": {
                bgcolor: COLORS.surface,
                color: COLORS.primary,
              },
            }}
          >
            Reset
          </Button>
        </Box>

        <Box
          sx={{
            p: { xs: 1.5, sm: 2 },
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, minmax(0, 1fr))",
              md: "repeat(3, minmax(0, 1fr))",
            },
            gap: 1.75,
            alignItems: "end",
          }}
        >
          {/* CLASS */}

          <Box>
            <FieldLabel>Class</FieldLabel>

            <Select
              displayEmpty
              size="small"
              fullWidth
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                setSectionId("");
                setExamId("");
              }}
              disabled={classesLoading}
              sx={selectSx}
            >
              <MenuItem value="" disabled>
                {classesLoading
                  ? "Loading classes..."
                  : "Select class"}
              </MenuItem>

              {classes.map((c) => (
                <MenuItem key={c._id} value={c._id}>
                  {c.className}
                </MenuItem>
              ))}
            </Select>
          </Box>

          {/* SECTION */}

          <Box>
            <FieldLabel>Section</FieldLabel>

            {classHasSections ? (
              <Select
                displayEmpty
                size="small"
                fullWidth
                value={sectionId}
                onChange={(e) => {
                  setSectionId(e.target.value);
                  setExamId("");
                }}
                disabled={sectionsLoading || !classId}
                sx={selectSx}
              >
                <MenuItem value="" disabled>
                  {sectionsLoading
                    ? "Loading sections..."
                    : "Select section"}
                </MenuItem>

                {sections.map((s) => (
                  <MenuItem key={s._id} value={s._id}>
                    {s.name}
                  </MenuItem>
                ))}
              </Select>
            ) : (
              <Box
                sx={{
                  height: 40,
                  display: "flex",
                  alignItems: "center",
                  px: 1.5,
                  border: "1px solid #E2E5ED",
                  borderRadius: "8px",
                  bgcolor: "#FAFAFC",
                }}
              >
                <Typography
                  sx={{
                    fontSize: 12,
                    color: COLORS.muted,
                  }}
                >
                  {!classId
                    ? "Select a class first"
                    : "No sections available"}
                </Typography>
              </Box>
            )}
          </Box>

          {/* EXAM */}

          <Box>
            <FieldLabel>Examination</FieldLabel>

            <Select
              displayEmpty
              size="small"
              fullWidth
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              disabled={!classId || !sectionReady || examsLoading}
              sx={selectSx}
            >
              <MenuItem value="" disabled>
                {!classId
                  ? "Select class first"
                  : !sectionReady
                  ? "Select section first"
                  : examsLoading
                  ? "Loading examinations..."
                  : "Select examination"}
              </MenuItem>

              {exams.map((e) => (
                <MenuItem key={e._id} value={e._id}>
                  {e.examName}
                </MenuItem>
              ))}
            </Select>
          </Box>
        </Box>

        {/* FILTER FOOTER */}

        {classId && (
          <Box
            sx={{
              px: 2,
              py: 1,
              borderTop: `1px solid ${COLORS.border}`,
              bgcolor: "#FCFBFE",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1,
              flexWrap: "wrap",
            }}
          >
            <Typography
              sx={{
                fontSize: 11.5,
                color: COLORS.muted,
              }}
            >
              {selectedClassForSections?.className || "Selected class"}
              {selectedSection
                ? ` / ${selectedSection.name}`
                : ""}
            </Typography>

            {sectionReady && (
              <Chip
                size="small"
                icon={<PeopleAlt sx={{ fontSize: 14 }} />}
                label={`${students.length} Students`}
                sx={{
                  height: 24,
                  fontSize: 10.5,
                  fontWeight: 700,
                  bgcolor: COLORS.surface,
                  color: COLORS.primaryDark,
                  "& .MuiChip-icon": {
                    color: COLORS.primary,
                  },
                }}
              />
            )}
          </Box>
        )}
      </Paper>

      {/* =================================================
          EMPTY / LOADING STATES
      ================================================= */}

      {!classId && (
        <EmptyState
          icon={<School />}
          title="Select a class to get started"
          subtitle="Choose a class, section and examination to manage student results."
        />
      )}

      {classId && !sectionReady && (
        <EmptyState
          icon={<FilterAlt />}
          title="Select a section"
          subtitle="Choose a section to load the correct student list."
        />
      )}

      {classId && sectionReady && studentsLoading && (
        <Stack spacing={1.5}>
          <Skeleton variant="rounded" height={90} />
          <Skeleton variant="rounded" height={280} />
        </Stack>
      )}

      {classId &&
        sectionReady &&
        !studentsLoading &&
        !students.length && (
          <EmptyState
            icon={<PeopleAlt />}
            title="No students found"
            subtitle="There are no students available in this class or section."
          />
        )}

      {classId &&
        sectionReady &&
        students.length > 0 &&
        !examId && (
          <EmptyState
            icon={<Assessment />}
            title="Select an examination"
            subtitle="Choose an examination above to enter or view marks."
          />
        )}

      {/* =================================================
          SUMMARY CARDS
      ================================================= */}

      {showResults && (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "repeat(2, minmax(0, 1fr))",
                sm: "repeat(4, minmax(0, 1fr))",
              },
              gap: 1.5,
              mb: 2,
            }}
          >
            <SummaryCard
              icon={<PeopleAlt />}
              label="Total Students"
              value={students.length}
              color="#2563EB"
              bg="#EFF6FF"
            />

            <SummaryCard
              icon={<MenuBook />}
              label="Total Subjects"
              value={subjects.length}
              color="#7C3AED"
              bg="#F5F3FF"
            />

            <SummaryCard
              icon={<CheckCircle />}
              label="Saved Results"
              value={existingResultCount}
              color="#15803D"
              bg="#F0FDF4"
            />

            <SummaryCard
              icon={<PendingActions />}
              label="Pending Results"
              value={pendingCount}
              color="#D97706"
              bg="#FFFBEB"
            />
          </Box>

          {/* PROGRESS */}

          <Paper
            elevation={0}
            sx={{
              ...cardSx,
              p: 1.75,
              mb: 2,
            }}
          >
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                mb: 1,
              }}
            >
              <Typography
                sx={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: COLORS.text,
                }}
              >
                Result Entry Progress
              </Typography>

              <Typography
                sx={{
                  fontSize: 12,
                  fontWeight: 800,
                  color: COLORS.primary,
                }}
              >
                {progress}%
              </Typography>
            </Box>

            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{
                height: 7,
                borderRadius: 5,
                bgcolor: "#F1ECF9",
                "& .MuiLinearProgress-bar": {
                  borderRadius: 5,
                  bgcolor: "#7C3AED",
                },
              }}
            />

            <Typography
              sx={{
                mt: 0.8,
                fontSize: 10.5,
                color: COLORS.muted,
              }}
            >
              {existingResultCount} of {students.length} students have saved results.
            </Typography>
          </Paper>

          {/* =================================================
              EXCEL IMPORT EXPORT
          ================================================= */}

          <Paper
            elevation={0}
            sx={{
              ...cardSx,
              mb: 2,
            }}
          >
            <Box
              sx={{
                px: 2,
                py: 1.35,
                borderBottom: `1px solid ${COLORS.border}`,
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <Description
                sx={{
                  color: COLORS.primary,
                  fontSize: 18,
                }}
              />

              <Typography
                sx={{
                  fontSize: 13,
                  fontWeight: 750,
                  color: COLORS.text,
                }}
              >
                Excel Import / Export
              </Typography>
            </Box>

            <Box sx={{ p: 1.5 }}>
              <ExcelResultImportExport
                examId={examId}
                examName={selectedExam.examName}
                subjects={subjects}
              />
            </Box>
          </Paper>

          {/* =================================================
              RESULTS TABLE
          ================================================= */}

          <Paper
            elevation={0}
            sx={{
              ...cardSx,
              mb: 3,
            }}
          >
            {/* TABLE HEADER */}

            <Box
              sx={{
                px: { xs: 1.5, sm: 2 },
                py: 1.5,
                display: "flex",
                alignItems: {
                  xs: "flex-start",
                  md: "center",
                },
                justifyContent: "space-between",
                gap: 1.5,
                flexWrap: "wrap",
              }}
            >
              <Box>
                <Typography
                  sx={{
                    fontSize: 15,
                    fontWeight: 800,
                    color: COLORS.text,
                  }}
                >
                  {selectedExam.examName}
                </Typography>

                <Typography
                  sx={{
                    mt: 0.35,
                    fontSize: 11,
                    color: COLORS.muted,
                  }}
                >
                  {subjects.length} Subjects
                  {" · "}
                  {students.length} Students
                </Typography>
              </Box>

              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
                sx={{
                  width: {
                    xs: "100%",
                    md: "auto",
                  },
                }}
              >
                {existingResultCount > 0 && (
                  <Chip
                    size="small"
                    icon={<CheckCircle sx={{ fontSize: 15 }} />}
                    label={`${existingResultCount} Saved`}
                    sx={{
                      height: 30,
                      bgcolor: COLORS.greenBg,
                      color: COLORS.green,
                      fontWeight: 700,
                      fontSize: 11,
                      "& .MuiChip-icon": {
                        color: COLORS.green,
                      },
                    }}
                  />
                )}

                <Button
                  size="small"
                  variant="contained"
                  startIcon={<DoneAll sx={{ fontSize: 17 }} />}
                  onClick={handleSaveAll}
                  disabled={savingAll || isPending}
                  fullWidth={isMobile}
                  sx={btnSaveAll}
                >
                  {savingAll ? "Saving All..." : "Save All"}
                </Button>

                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<PictureAsPdf sx={{ fontSize: 17 }} />}
                  onClick={handleDownloadPdf}
                  disabled={isDownloadingPdf}
                  fullWidth={isMobile}
                  sx={btnPdf}
                >
                  {isDownloadingPdf
                    ? "Preparing..."
                    : "Download PDF"}
                </Button>
              </Stack>
            </Box>

            <Divider />

            {/* STUDENT LIST */}

            <TableContainer
              sx={{
                width: "100%",
                maxHeight: 650,
                overflow: "auto",

                "&::-webkit-scrollbar": {
                  width: 7,
                  height: 7,
                },

                "&::-webkit-scrollbar-thumb": {
                  bgcolor: "#D8D2E5",
                  borderRadius: 10,
                },

                "&::-webkit-scrollbar-track": {
                  bgcolor: "#F8F7FB",
                },
              }}
            >
              <Table stickyHeader size="small">
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...headCellSx, minWidth: 90 }}>
                      ROLL NO
                    </TableCell>

                    <TableCell sx={{ ...headCellSx, minWidth: 180 }}>
                      STUDENT NAME
                    </TableCell>

                    <TableCell sx={{ ...headCellSx, minWidth: 160 }}>
                      FATHER&apos;S NAME
                    </TableCell>

                    <TableCell
                      align="center"
                      sx={{ ...headCellSx, minWidth: 110 }}
                    >
                      STATUS
                    </TableCell>

                    <TableCell
                      align="right"
                      sx={{ ...headCellSx, minWidth: 230 }}
                    >
                      ACTIONS
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {students.map((stu, index) => {
                    const studentId = getStudentId(stu);
                    const name = getStudentName(stu);

                    const isSaved = Boolean(savedIds[studentId]);
                    const isRowSaving = Boolean(savingIds[studentId]);
                    const isAbsent = Boolean(absentMap[studentId]);
                    const invalidReason = getRowInvalidReason(studentId);

                    return (
                      <TableRow
                        key={`${studentId}-${examId}`}
                        hover
                        sx={{
                          bgcolor: invalidReason
                            ? COLORS.redBg
                            : isAbsent
                            ? "#FFFBFB"
                            : index % 2 === 0
                            ? "#fff"
                            : "#FCFBFE",

                          "&:hover": {
                            bgcolor: "#F9F6FF !important",
                          },

                          "&:last-child td": {
                            borderBottom: 0,
                          },
                        }}
                      >
                        {/* ROLL NO */}

                        <TableCell
                          sx={{
                            fontSize: 12.5,
                            fontWeight: 700,
                            color: COLORS.text,
                          }}
                        >
                          {getStudentRoll(stu)}
                        </TableCell>

                        {/* STUDENT NAME */}

                        <TableCell>
                          <Stack
                            direction="row"
                            spacing={1.2}
                            alignItems="center"
                          >
                            <Avatar
                              sx={{
                                width: 32,
                                height: 32,
                                bgcolor: COLORS.surface,
                                color: COLORS.primary,
                                border: `1px solid ${COLORS.border}`,
                                fontSize: 12.5,
                                fontWeight: 800,
                              }}
                            >
                              {name.charAt(0).toUpperCase()}
                            </Avatar>

                            <Typography
                              noWrap
                              sx={{
                                fontSize: 12.5,
                                fontWeight: 700,
                                color: COLORS.text,
                                maxWidth: 220,
                              }}
                            >
                              {name}
                            </Typography>
                          </Stack>
                        </TableCell>

                        {/* FATHER'S NAME */}

                        <TableCell
                          sx={{
                            fontSize: 12,
                            color: COLORS.muted,
                          }}
                        >
                          {stu.fatherName || "-"}
                        </TableCell>

                        {/* STATUS */}

                        <TableCell align="center">
                          {isAbsent ? (
                            <Chip
                              size="small"
                              icon={<PersonOff sx={{ fontSize: 13 }} />}
                              label="Absent"
                              sx={{
                                height: 24,
                                fontSize: 10.5,
                                fontWeight: 700,
                                bgcolor: COLORS.redBg,
                                color: COLORS.red,
                                "& .MuiChip-icon": { color: COLORS.red },
                              }}
                            />
                          ) : isSaved ? (
                            <Chip
                              size="small"
                              icon={<CheckCircle sx={{ fontSize: 13 }} />}
                              label="Saved"
                              sx={{
                                height: 24,
                                fontSize: 10.5,
                                fontWeight: 700,
                                bgcolor: COLORS.greenBg,
                                color: COLORS.green,
                                "& .MuiChip-icon": { color: COLORS.green },
                              }}
                            />
                          ) : (
                            <Chip
                              size="small"
                              label="Pending"
                              sx={{
                                height: 24,
                                fontSize: 10.5,
                                fontWeight: 700,
                                bgcolor: "#FFFBEB",
                                color: "#D97706",
                              }}
                            />
                          )}
                        </TableCell>

                        {/* ACTIONS */}

                        <TableCell align="right">
                          <Stack
                            direction="row"
                            spacing={0.7}
                            alignItems="center"
                            justifyContent="flex-end"
                          >
                            <Tooltip title="Download report card">
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() =>
                                    handleDownloadReportCard(stu)
                                  }
                                  disabled={
                                    downloadingReportCardId === studentId
                                  }
                                  sx={{
                                    width: 31,
                                    height: 31,
                                    borderRadius: "7px",
                                    border: "1px solid #E9D5FF",
                                    color: COLORS.primary,
                                    "&:hover": {
                                      bgcolor: COLORS.surface,
                                    },
                                  }}
                                >
                                  <Description sx={{ fontSize: 16 }} />
                                </IconButton>
                              </span>
                            </Tooltip>

                            <Button
                              size="small"
                              variant={isSaved ? "outlined" : "contained"}
                              startIcon={
                                isSaved ? (
                                  <CheckCircle sx={{ fontSize: 14 }} />
                                ) : (
                                  <EditNote sx={{ fontSize: 16 }} />
                                )
                              }
                              onClick={() => setEnterMarksStudent(stu)}
                              disabled={isRowSaving || savingAll}
                              sx={isSaved ? btnSaved : btnSave}
                            >
                              {isRowSaving
                                ? "Saving..."
                                : isSaved
                                ? "Saved"
                                : "Enter Marks"}
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* =================================================
              ENTER MARKS DIALOG
          ================================================= */}

          <Dialog
            open={Boolean(enterMarksStudent)}
            onClose={() => setEnterMarksStudent(null)}
            fullWidth
            maxWidth="sm"
            fullScreen={isMobile}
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
                    <DialogTitle
                      sx={{
                        display: "flex",
                        alignItems: "flex-start",
                        justifyContent: "space-between",
                        gap: 1,
                        pr: 1.5,
                      }}
                    >
                      <Box>
                        <Typography
                          sx={{
                            fontSize: 15,
                            fontWeight: 800,
                            color: COLORS.text,
                          }}
                        >
                          {name}
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: 11.5,
                            color: COLORS.muted,
                            mt: 0.2,
                          }}
                        >
                          Roll No: {getStudentRoll(stu)}
                          {stu.fatherName
                            ? ` · Father: ${stu.fatherName}`
                            : ""}
                        </Typography>
                      </Box>

                      <IconButton
                        size="small"
                        onClick={() => setEnterMarksStudent(null)}
                      >
                        <Close sx={{ fontSize: 19 }} />
                      </IconButton>
                    </DialogTitle>

                    <Divider />

                    <DialogContent sx={{ pt: 2 }}>
                      {/* ABSENT TOGGLE */}

                      <Box
                        sx={{
                          mb: 2,
                          p: 0.8,
                          borderRadius: "8px",
                          bgcolor: isAbsent ? COLORS.redBg : "#F8FAFC",
                          border: `1px solid ${
                            isAbsent ? COLORS.redBorder : "#EDF0F4"
                          }`,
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
                                color: "#CBD5E1",
                                "&.Mui-checked": { color: COLORS.red },
                              }}
                            />
                          }
                          label={
                            <Typography
                              sx={{
                                fontSize: 11.5,
                                fontWeight: 650,
                                color: isAbsent ? COLORS.red : "#475569",
                              }}
                            >
                              Mark student absent
                            </Typography>
                          }
                        />
                      </Box>

                      {/* SUBJECTS */}

                      <Stack spacing={1.5}>
                        {subjects.map((s) => {
                          const hasComponents =
                            Array.isArray(s.components) &&
                            s.components.length > 0;

                          return (
                            <Box
                              key={s.subject}
                              sx={{
                                p: 1.25,
                                border: "1px solid #EEEAF4",
                                borderRadius: "9px",
                                bgcolor: "#FCFBFE",
                              }}
                            >
                              <Box
                                sx={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  gap: 1,
                                  mb: 1,
                                }}
                              >
                                <Typography
                                  sx={{
                                    fontSize: 12,
                                    fontWeight: 750,
                                    color: COLORS.text,
                                  }}
                                >
                                  {s.subjectName}
                                </Typography>

                                <Typography
                                  sx={{
                                    fontSize: 10,
                                    color: COLORS.muted,
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  Max: {s.maxMarks}
                                </Typography>
                              </Box>

                              <Box
                                sx={{
                                  display: "grid",
                                  gridTemplateColumns:
                                    "repeat(2, minmax(0, 1fr))",
                                  gap: 1,
                                }}
                              >
                                {hasComponents ? (
                                  s.components.map((c) => (
                                    <Box key={c.name}>
                                      <Typography
                                        sx={{
                                          fontSize: 10,
                                          fontWeight: 600,
                                          color: COLORS.muted,
                                          mb: 0.6,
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
                                          getMarkInputValue(
                                            studentId,
                                            s.subject,
                                            c.name
                                          ),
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
                                        fontSize: 10,
                                        fontWeight: 600,
                                        color: COLORS.muted,
                                        mb: 0.6,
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
                                        getMarkInputValue(
                                          studentId,
                                          s.subject,
                                          "Marks"
                                        ),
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
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: COLORS.red,
                          }}
                        >
                          {invalidReason}
                        </Typography>
                      )}
                    </DialogContent>

                    <Divider />

                    <DialogActions sx={{ px: 2.5, py: 1.5 }}>
                      <Button
                        onClick={() => setEnterMarksStudent(null)}
                        sx={{
                          textTransform: "none",
                          fontWeight: 650,
                          color: COLORS.muted,
                        }}
                      >
                        Cancel
                      </Button>

                      <Button
                        variant="contained"
                        startIcon={<Save sx={{ fontSize: 16 }} />}
                        onClick={() =>
                          handleSave(studentId, {
                            onSuccess: () => setEnterMarksStudent(null),
                          })
                        }
                        disabled={
                          isRowSaving ||
                          savingAll ||
                          Boolean(invalidReason)
                        }
                        sx={btnSave}
                      >
                        {isRowSaving ? "Saving..." : "Save Marks"}
                      </Button>
                    </DialogActions>
                  </>
                );
              })()}
          </Dialog>
        </>
      )}
    </PageContainer>
  );
}

/* =========================================================
   FIELD LABEL
========================================================= */

function FieldLabel({ children }) {
  return (
    <Typography
      sx={{
        display: "block",
        fontSize: 11.5,
        fontWeight: 700,
        color: "#475569",
        mb: 0.7,
      }}
    >
      {children}
    </Typography>
  );
}

/* =========================================================
   SUMMARY CARD
========================================================= */

function SummaryCard({
  icon,
  label,
  value,
  color,
  bg,
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.25, sm: 1.6 },
        border: `1px solid ${COLORS.border}`,
        borderRadius: "10px",
        display: "flex",
        alignItems: "center",
        gap: { xs: 1, sm: 1.4 },
        minWidth: 0,
        bgcolor: "#fff",
        transition: "all .2s ease",

        "&:hover": {
          borderColor: color,
          boxShadow: "0 4px 14px rgba(30,27,46,0.05)",
          transform: "translateY(-2px)",
        },
      }}
    >
      <Box
        sx={{
          width: { xs: 34, sm: 40 },
          height: { xs: 34, sm: 40 },
          flexShrink: 0,
          borderRadius: "9px",
          bgcolor: bg,
          color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",

          "& svg": {
            fontSize: {
              xs: 18,
              sm: 21,
            },
          },
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: {
              xs: 19,
              sm: 22,
            },
            fontWeight: 800,
            color: COLORS.text,
            lineHeight: 1.2,
          }}
        >
          {value}
        </Typography>

        <Typography
          noWrap
          sx={{
            fontSize: {
              xs: 9.5,
              sm: 10.5,
            },
            color: COLORS.muted,
            fontWeight: 550,
            mt: 0.35,
          }}
        >
          {label}
        </Typography>
      </Box>
    </Paper>
  );
}

/* =========================================================
   EMPTY STATE
========================================================= */

function EmptyState({
  title,
  subtitle,
  icon,
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        ...cardSx,
        textAlign: "center",
        py: {
          xs: 4,
          sm: 5.5,
        },
        px: 2,
      }}
    >
      <Avatar
        variant="rounded"
        sx={{
          mx: "auto",
          mb: 1.5,
          width: 48,
          height: 48,
          borderRadius: "12px",
          bgcolor: COLORS.surface,
          color: COLORS.primary,
          border: `1px solid ${COLORS.border}`,
        }}
      >
        {icon || <Assessment />}
      </Avatar>

      <Typography
        sx={{
          fontSize: 14,
          fontWeight: 750,
          color: COLORS.text,
        }}
      >
        {title}
      </Typography>

      <Typography
        sx={{
          fontSize: 12,
          color: COLORS.muted,
          mt: 0.6,
          maxWidth: 380,
          mx: "auto",
          lineHeight: 1.6,
        }}
      >
        {subtitle}
      </Typography>
    </Paper>
  );
}

/* =========================================================
   PAGE CONTAINER
========================================================= */

function PageContainer({ children }) {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100%",
        boxSizing: "border-box",
        bgcolor: COLORS.page,
        px: {
          xs: 1.25,
          sm: 2,
          md: 2.5,
        },
        py: {
          xs: 2,
          sm: 2.5,
        },
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 1600,
          mx: "auto",
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

/* =========================================================
   COMMON STYLES
========================================================= */

const cardSx = {
  border: `1px solid ${COLORS.border}`,
  borderRadius: "11px",
  overflow: "hidden",
  bgcolor: "#fff",
  boxShadow: "0 2px 8px rgba(30,27,46,0.025)",
};

const headCellSx = {
  bgcolor: "#F8F5FD",
  color: "#625B71",
  fontSize: 10.5,
  fontWeight: 800,
  letterSpacing: "0.45px",
  whiteSpace: "nowrap",
  py: 1.5,
  px: 1.5,
  borderBottom: "1px solid #EAE5F3",
};

const btnSave = {
  minWidth: 78,
  height: 30,
  px: 1.2,
  borderRadius: "7px",
  textTransform: "none",
  fontSize: 11,
  fontWeight: 700,
  bgcolor: COLORS.primary,
  color: "#fff",
  boxShadow: "none",

  "&:hover": {
    bgcolor: COLORS.primaryDark,
    boxShadow: "none",
  },

  "& .MuiButton-startIcon": {
    mr: 0.5,
  },
};

const btnSaveAll = {
  height: 34,
  px: 1.8,
  borderRadius: "8px",
  textTransform: "none",
  fontSize: 11.5,
  fontWeight: 700,
  bgcolor: "#15803D",
  color: "#fff",
  boxShadow: "none",

  "&:hover": {
    bgcolor: "#166534",
    boxShadow: "none",
  },
};

const btnPdf = {
  height: 34,
  px: 1.5,
  borderRadius: "8px",
  textTransform: "none",
  fontSize: 11.5,
  fontWeight: 700,
  color: COLORS.primary,
  borderColor: "#D8B4FE",

  "&:hover": {
    bgcolor: COLORS.surface,
    borderColor: COLORS.primary,
  },
};

const btnSaved = {
  ...btnSave,
  bgcolor: "#fff",
  color: COLORS.green,
  border: `1px solid ${COLORS.greenBorder}`,

  "&:hover": {
    bgcolor: COLORS.greenBg,
    borderColor: "#86EFAC",
    boxShadow: "none",
  },
};
