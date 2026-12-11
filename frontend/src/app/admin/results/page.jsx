"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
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
} from "@mui/material";

import { Assessment, CheckCircle, DoneAll, PictureAsPdf, Save, School, Description } from "@mui/icons-material";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useExamsByClass } from "@/hooks/useExam";
import { useStudentsByClass } from "@/hooks/useStudent";
import { useEnterResult, useClassResults } from "@/hooks/useResult";
import { downloadExamResultPdf, downloadStudentExamReportCard } from "@/utils/examResultPdf";
import ExcelResultImportExport from "@/components/ExcelResultImportExport";

const COLORS = {
  primary: "#5B21B6",
  primaryDark: "#4C1D95",
  primaryDeep: "#3B0764",
  accent: "#7C3AED",
  surfaceTint: "#FAF5FF",
  border: "#E9D5FF",
  bgPage: "#F8F7FC",
  textMuted: "#6B7280",
  textDark: "#1E1B2E",
};

export default function ResultsPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const { data: classes = [], isLoading: classesLoading } = useClasses();
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [examId, setExamId] = useState("");

  const selectedClassForSections = classes.find((c) => c._id === classId);
  const classHasSections = Boolean(selectedClassForSections?.hasSections);
  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? classId : undefined,
  );
  const sectionReady = !classHasSections || Boolean(sectionId);

  const { data: examsData, isLoading: examsLoading } = useExamsByClass(classId);
  const exams = useMemo(() => examsData?.data || examsData?.exams || [], [examsData]);

  // FIX: this never scoped by section at all — a class with 2 sections
  // had BOTH sections' students pooled into one roster, including
  // roll-number collisions across sections (each section's own roll
  // numbers restart at 1). Entering marks here could silently save
  // against the wrong student if two sections shared a roll number.
  const { data: studentsData, isLoading: studentsLoading } = useStudentsByClass(
    classId,
    { section: sectionId || undefined },
    { enabled: Boolean(classId) && sectionReady },
  );
  const students = studentsData?.students ?? [];

  const { data: results = [] } = useClassResults(examId);
  const { mutate: enterResult, isPending } = useEnterResult();

  const selectedExam = exams.find((e) => e._id === examId);

  // marksForm[studentId][subjectName][componentName] = value
  const [marksForm, setMarksForm] = useState({});
  const [absentMap, setAbsentMap] = useState({});
  const [savedIds, setSavedIds] = useState({});
  const [savingIds, setSavingIds] = useState({});
  const [savingAll, setSavingAll] = useState(false);

  // Guards the hydration effect below so it only pre-fills marksForm
  // ONCE per exam — otherwise a background refetch of `results` would
  // stomp on marks the admin is actively typing.
  const hydratedForRef = useRef("");

  useEffect(() => {
    setMarksForm({});
    setAbsentMap({});
    setSavedIds({});
    hydratedForRef.current = "";
  }, [examId]);

  const getStudentId = (stu) => stu.user?._id || stu._id;
  const getStudentName = (stu) => stu.user?.name || stu.name || "Unknown Student";

  // FIX: this and buildMarksPayload/getExistingComponentValue below used
  // to key everything off `subjectName` (a free-text string on the exam
  // document) and send THAT as `marks[].subject` when saving — but
  // Result.marks[].subject is a real Subject ObjectId (deliberately
  // changed from a string earlier specifically to avoid typo-based
  // mismatches — see the comment on Result.js's subjectMarksSchema).
  // Every save from this admin page was being rejected by the backend's
  // "Subject does not belong to this exam" check, since the id it
  // expected never matched a subject NAME. Re-keyed by `subjectId`
  // throughout; `subjectName` is kept only for display labels below.
  const handleMarkChange = (studentId, subjectId, componentName, value) => {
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
    setSavedIds((prev) => ({ ...prev, [studentId]: false }));
  };

  const toggleAbsent = (studentId) => {
    setAbsentMap((prev) => ({ ...prev, [studentId]: !prev[studentId] }));
    setSavedIds((prev) => ({ ...prev, [studentId]: false }));
  };

  // FIX: naya — exam ka subject ya to "components" (Theory+Practical
  // etc., har ek apna maxMarks) use karta hai, ya "direct marks" mode
  // (sirf ek maxMarks, components: []) — Exam model dono support karta
  // hai (see admin/exams' Components vs Direct Marks toggle). Ye page
  // pehle SIRF component mode handle karta tha: `(s.components ||
  // []).map(...)` kisi bhi direct-marks subject ke liye hamesha khali
  // array deta, matlab us subject ka marks-entry input hi kabhi render
  // nahi hota tha. Ab dono mode handle hote hain — exact same pattern
  // jo portal/teacher-results already use karta hai.
  const buildMarksPayload = (studentId) => {
    if (!selectedExam) return [];
    const isAbsent = Boolean(absentMap[studentId]);

    return selectedExam.subjects.map((s) => {
      const components = Array.isArray(s.components) ? s.components : [];

      if (components.length > 0) {
        return {
          subject: s.subject,
          status: isAbsent ? "ABSENT" : "PRESENT",
          components: components.map((c) => ({
            component: c.name,
            marksObtained: isAbsent ? 0 : Number(marksForm[studentId]?.[s.subject]?.[c.name] || 0),
          })),
        };
      }

      return {
        subject: s.subject,
        status: isAbsent ? "ABSENT" : "PRESENT",
        marksObtained: isAbsent ? 0 : Number(marksForm[studentId]?.[s.subject]?.Marks || 0),
      };
    });
  };

  const findExistingSubjectMark = (studentId, subjectId) => {
    if (!studentId) return null;

    const safeResults = Array.isArray(results) ? results : [];

    const existingResult = safeResults.find((r) => {
      if (!r) return false;

      const resultStudentId =
        r?.student?._id ??
        r?.studentId?._id ??
        r?.studentId ??
        null;

      return (
        resultStudentId &&
        String(resultStudentId) === String(studentId)
      );
    });

    if (!existingResult) return null;

    const marks = Array.isArray(existingResult?.marks)
      ? existingResult.marks
      : [];

    return (
      marks.find(
        (m) =>
          m &&
          m.subject &&
          String(m.subject?._id || m.subject) === String(subjectId)
      ) || null
    );
  };

const getExistingComponentValue = (
  studentId,
  subjectId,
  componentName
) => {
  try {
    const subjectMark = findExistingSubjectMark(studentId, subjectId);

    if (!subjectMark) return "";

    const components = Array.isArray(subjectMark?.components)
      ? subjectMark.components
      : [];

    const compMark = components.find(
      (c) =>
        c &&
        c.component &&
        String(c.component) === String(componentName)
    );

    return compMark?.marksObtained ?? "";
  } catch (error) {
    console.error("RESULT VALUE ERROR:", {
      error,
      studentId,
      componentName,
      results,
    });

    return "";
  }
};

  // FIX: naya — direct-marks (no components) subjects ke liye existing
  // saved value, same tareeke se jaise component-mode ke liye upar.
  const getExistingSimpleSubjectValue = (studentId, subjectId) => {
    try {
      const subjectMark = findExistingSubjectMark(studentId, subjectId);
      return subjectMark?.marksObtained ?? "";
    } catch (error) {
      console.error("RESULT VALUE ERROR:", { error, studentId, results });
      return "";
    }
  };

  // BUG FIX: buildMarksPayload only reads from `marksForm`, which was
  // only ever populated for subjects the admin actually typed into this
  // session. Every OTHER subject — shown correctly on screen via
  // `defaultValue={getExisting...Value(...)}` but never typed into —
  // had no entry in `marksForm`, so buildMarksPayload defaulted it to 0.
  // Since enterResult's backend REPLACES the whole marks array on save,
  // editing just one subject was zeroing out every other already-saved
  // subject for that student. Pre-filling marksForm with the already-
  // saved values once per exam (mirrors portal/teacher-results' same
  // hydration pattern) fixes this without changing what gets submitted
  // for subjects the admin DOES edit.
  useEffect(() => {
    if (
      !selectedExam ||
      !Array.isArray(students) ||
      !students.length ||
      !Array.isArray(results) ||
      !results.length
    ) {
      return;
    }

    if (hydratedForRef.current === examId) {
      return;
    }

    const nextMarksForm = {};

    students.forEach((stu) => {
      const studentId = getStudentId(stu);
      if (!studentId) return;

      const studentMarks = {};

      selectedExam.subjects.forEach((s) => {
        const components = Array.isArray(s.components) ? s.components : [];

        if (components.length > 0) {
          const componentValues = {};

          components.forEach((c) => {
            const value = getExistingComponentValue(studentId, s.subject, c.name);
            if (value !== "") {
              componentValues[c.name] = value;
            }
          });

          if (Object.keys(componentValues).length > 0) {
            studentMarks[s.subject] = componentValues;
          }
        } else {
          const value = getExistingSimpleSubjectValue(studentId, s.subject);
          if (value !== "") {
            studentMarks[s.subject] = { Marks: value };
          }
        }
      });

      if (Object.keys(studentMarks).length > 0) {
        nextMarksForm[studentId] = studentMarks;
      }
    });

    setMarksForm(nextMarksForm);
    hydratedForRef.current = examId;
  }, [selectedExam, students, results, examId]);
  const handleSave = (studentId) => {
    if (!selectedExam) return;
    setSavingIds((prev) => ({ ...prev, [studentId]: true }));

    enterResult(
      { examId, studentId, marks: buildMarksPayload(studentId) },
      {
        onSuccess: () => setSavedIds((prev) => ({ ...prev, [studentId]: true })),
        onSettled: () => setSavingIds((prev) => ({ ...prev, [studentId]: false })),
      }
    );
  };

  const handleSaveAll = async () => {
    if (!selectedExam || !students.length) return;
    setSavingAll(true);

    for (const stu of students) {
      const studentId = getStudentId(stu);
      if (!studentId) continue;

      await new Promise((resolve) => {
        enterResult(
          { examId, studentId, marks: buildMarksPayload(studentId) },
          {
            onSuccess: () => setSavedIds((prev) => ({ ...prev, [studentId]: true })),
            onSettled: () => resolve(),
          }
        );
      });
    }

    setSavingAll(false);
  };

  const savedCount = useMemo(() => Object.values(savedIds).filter(Boolean).length, [savedIds]);

  // FIX: naya — ek click mein pure selected class/section ke saare
  // students ka is exam ka result ek single PDF file mein download ho
  // jaata hai (jo students ka marks abhi nahi bhara, unke liye "Not
  // Entered" dikhta hai — koi silently skip nahi hota). Already-loaded
  // `students`/`results` data reuse karta hai, koi extra API call nahi.
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    if (!selectedExam || !students.length) return;
    setIsDownloadingPdf(true);
    try {
      await downloadExamResultPdf({
        examName: selectedExam.examName,
        className: selectedClassForSections?.className,
        sectionName: sections.find((s) => s._id === sectionId)?.name,
        academicYear: selectedExam.academicYear,
        subjects: selectedExam.subjects || [],
        students,
        results,
      });
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  // FIX: naya — ek single student ka, is single exam ka report card
  // (final-result report card jaisa, lekin kisi bhi regular exam ke
  // liye) — ek click se us student ki row se hi download ho jaata hai.
  // Already-loaded `results` se us student ka Result dhoondh leta hai.
  const [downloadingReportCardId, setDownloadingReportCardId] = useState("");

  const handleDownloadReportCard = async (stu) => {
    if (!selectedExam) return;
    const studentId = getStudentId(stu);
    const studentResult = (Array.isArray(results) ? results : []).find((r) => {
      const resultStudentId = r?.student?._id ?? r?.studentId?._id ?? r?.studentId ?? null;
      return resultStudentId && String(resultStudentId) === String(studentId);
    });

    setDownloadingReportCardId(studentId);
    try {
      await downloadStudentExamReportCard({
        examName: selectedExam.examName,
        className: selectedClassForSections?.className,
        sectionName: sections.find((s) => s._id === sectionId)?.name,
        academicYear: selectedExam.academicYear,
        subjects: selectedExam.subjects || [],
        student: stu,
        result: studentResult,
      });
    } finally {
      setDownloadingReportCardId("");
    }
  };

  return (
    <PageContainer>
      {/* HEADER */}
      <Box sx={{ mb: 2.5, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Avatar
          sx={{
            width: { xs: 40, sm: 46 },
            height: { xs: 40, sm: 46 },
            background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.primaryDark})`,
            color: "#fff",
            boxShadow: "0 4px 14px rgba(91,33,182,0.35)",
          }}
        >
          <Assessment fontSize="small" />
        </Avatar>
        <Box>
          <Typography sx={{ fontSize: { xs: 19, sm: 21, md: 25 }, fontWeight: 800, color: COLORS.textDark }}>
            Enter Results
          </Typography>
          <Typography variant="body2" sx={{ color: COLORS.textMuted, mt: 0.3 }}>
            Record marks for any class (admin access)
          </Typography>
        </Box>
      </Box>

      {/* FILTERS */}
      <Paper elevation={0} sx={cardSx}>
        <Box sx={{ px: { xs: 1.5, md: 2 }, py: 1.25, background: `linear-gradient(90deg, ${COLORS.primaryDeep}, ${COLORS.primaryDark})`, color: "#fff" }}>
          <Typography fontSize={14} fontWeight={800}>Select Class & Exam</Typography>
        </Box>

        <Box sx={{ p: { xs: 1.5, md: 2 } }}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
            <Select
              displayEmpty
              size="small"
              fullWidth={isMobile}
              value={classId}
              onChange={(e) => { setClassId(e.target.value); setSectionId(""); setExamId(""); }}
              disabled={classesLoading}
              sx={{ minWidth: { sm: 220 } }}
            >
              <MenuItem value="" disabled>{classesLoading ? "Loading classes..." : "Select Class"}</MenuItem>
              {/* FIX: Class has no `section` field (sections are
                  separate documents) — this always rendered "ClassName -"
                  with nothing after the dash. */}
              {classes.map((c) => (
                <MenuItem key={c._id} value={c._id}>{c.className}</MenuItem>
              ))}
            </Select>

            {classHasSections ? (
              <Select
                displayEmpty
                size="small"
                fullWidth={isMobile}
                value={sectionId}
                onChange={(e) => { setSectionId(e.target.value); setExamId(""); }}
                disabled={sectionsLoading}
                sx={{ minWidth: { sm: 160 } }}
              >
                <MenuItem value="" disabled>{sectionsLoading ? "Loading sections..." : "Select Section"}</MenuItem>
                {sections.map((s) => (
                  <MenuItem key={s._id} value={s._id}>{s.name}</MenuItem>
                ))}
              </Select>
            ) : (
              // FIX: naya — jab class ke sections hi nahi hote, pehle
              // yahan kuch bhi nahi dikhta tha (dropdown gayab, no
              // acknowledgment) — look-and-feel se "kuch missing hai"
              // jaisa lagta tha. Ab explicit state dikhata hai.
              classId && (
                <Chip
                  size="small"
                  label="No sections for this class"
                  sx={{ alignSelf: { xs: "flex-start", sm: "center" }, color: COLORS.textMuted }}
                />
              )
            )}

            <Select
              displayEmpty
              size="small"
              fullWidth={isMobile}
              value={examId}
              onChange={(e) => setExamId(e.target.value)}
              disabled={!classId || examsLoading}
              sx={{ minWidth: { sm: 220 } }}
            >
              <MenuItem value="" disabled>{!classId ? "Select a class first" : examsLoading ? "Loading exams..." : "Select Exam"}</MenuItem>
              {exams.map((e) => (
                <MenuItem key={e._id} value={e._id}>{e.examName}</MenuItem>
              ))}
            </Select>

            {classId && (
              <Chip
                size="small"
                icon={<School sx={{ fontSize: 16 }} />}
                label={`${students.length} student${students.length === 1 ? "" : "s"}`}
                sx={{ alignSelf: { xs: "flex-start", sm: "center" }, backgroundColor: COLORS.surfaceTint, color: COLORS.primaryDark, fontWeight: 700 }}
              />
            )}
          </Stack>
        </Box>
      </Paper>

      {/* STATES */}
      {!classId && <EmptyState title="Choose a class to begin" subtitle="Select a class and exam above to start entering results." />}
      {classId && !sectionReady && <EmptyState title="Select a section" subtitle="This class has sections — pick one above to load its students." />}
      {classId && sectionReady && studentsLoading && (
        <Stack spacing={1}>
          <Skeleton variant="rounded" height={48} />
          <Skeleton variant="rounded" height={220} />
        </Stack>
      )}
      {classId && sectionReady && !studentsLoading && !students.length && <EmptyState title="No students found" subtitle="This class/section doesn't have any students yet." />}
      {classId && sectionReady && students.length > 0 && !examId && <EmptyState title="Select an exam" subtitle="Choose an exam above to enter or view marks." />}

      {/* EXCEL IMPORT / EXPORT — same component portal/teacher-results
          already uses; backend's /results/template and /results/bulk
          routes already allow SUPER_ADMIN/ADMIN/PRINCIPAL, this page
          just never surfaced the UI for it. */}
      {selectedExam && students.length > 0 && (
        <ExcelResultImportExport
          examId={examId}
          examName={selectedExam.examName}
          subjects={selectedExam.subjects || []}
        />
      )}

      {/* RESULTS */}
      {selectedExam && students.length > 0 && (
        <Paper elevation={0} sx={cardSx}>
          <Box sx={{ px: { xs: 1.5, md: 2 }, py: 1.25, display: "flex", alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between", gap: 1.25, flexWrap: "wrap" }}>
            <Box>
              <Typography fontSize={15} fontWeight={800} color="#1F2937">{selectedExam.examName}</Typography>
              <Typography variant="caption" color="text.secondary">
                {selectedExam.subjects.length} subject{selectedExam.subjects.length === 1 ? "" : "s"}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              {savedCount > 0 && (
                <Chip size="small" icon={<CheckCircle sx={{ fontSize: 16 }} />} label={`${savedCount} saved`} sx={{ backgroundColor: "#DCFCE7", color: "#166534", fontWeight: 700 }} />
              )}
              <Button
                size="small"
                variant="contained"
                startIcon={<DoneAll sx={{ fontSize: 16 }} />}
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
                startIcon={<PictureAsPdf sx={{ fontSize: 16 }} />}
                onClick={handleDownloadPdf}
                disabled={isDownloadingPdf}
                fullWidth={isMobile}
                sx={{ textTransform: "none", fontWeight: 700, borderColor: COLORS.primary, color: COLORS.primary }}
              >
                {isDownloadingPdf ? "Preparing PDF..." : "Download Result (PDF)"}
              </Button>
            </Stack>
          </Box>

          <Divider />

          {!isMobile ? (
            <TableContainer sx={{ overflowX: "auto" }}>
              <Table sx={{ minWidth: 720 }}>
                <TableHead>
                  <TableRow sx={{ backgroundColor: COLORS.surfaceTint }}>
                    <TableCell sx={headCellSx}>Student</TableCell>
                    <TableCell sx={headCellSx}>Absent</TableCell>
                    {selectedExam.subjects.map((s) => (
                      <TableCell key={s.subjectName} sx={headCellSx}>
                        {s.subjectName}
                        <Typography component="span" sx={{ display: "block", fontWeight: 500, fontSize: 11, color: COLORS.textMuted }}>
                          max {s.maxMarks}
                        </Typography>
                      </TableCell>
                    ))}
                    <TableCell sx={{ ...headCellSx, textAlign: "right" }}>Action</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {students.map((stu) => {
                    const studentId = getStudentId(stu);
                    const isSaved = savedIds[studentId];
                    const isRowSaving = savingIds[studentId];
                    const isAbsent = Boolean(absentMap[studentId]);
                    const name = getStudentName(stu);

                    return (
                      <TableRow key={`${studentId}-${examId}`} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                        <TableCell>
                          <Stack direction="row" spacing={1.2} alignItems="center">
                            <Avatar sx={{ width: 32, height: 32, bgcolor: COLORS.primary, fontSize: 13, fontWeight: 800 }}>
                              {name.charAt(0).toUpperCase()}
                            </Avatar>
                            <Typography variant="body2" fontWeight={600}>{name}</Typography>
                          </Stack>
                        </TableCell>

                        <TableCell>
                          <Checkbox size="small" checked={isAbsent} onChange={() => toggleAbsent(studentId)} />
                        </TableCell>

                        {selectedExam.subjects.map((s) => {
                          const hasComponents = Array.isArray(s.components) && s.components.length > 0;
                          return (
                            <TableCell key={s.subjectName}>
                              <Stack direction="row" spacing={0.75}>
                                {hasComponents ? (
                                  s.components.map((c) => (
                                    <TextField
                                      key={c.name}
                                      size="small"
                                      type="number"
                                      label={c.name}
                                      // FIX: naya — label kabhi shrink nahi hota tha jab
                                      // tak field focused na ho, isliye typed value label
                                      // ke peeche/upar overlap kar jaata tha (especially
                                      // itne narrow box mein). shrink: true label ko hamesha
                                      // top par rakhta hai — same fix jo app mein date/time
                                      // fields ke liye already use hoti hai.
                                      InputLabelProps={{ shrink: true }}
                                      disabled={isAbsent}
                                      defaultValue={getExistingComponentValue(studentId, s.subject, c.name)}
                                      onChange={(e) => handleMarkChange(studentId, s.subject, c.name, e.target.value)}
                                      inputProps={{ min: 0, max: c.maxMarks, style: { textAlign: "center", width: 48 } }}
                                      sx={{ width: 64 }}
                                    />
                                  ))
                                ) : (
                                  <TextField
                                    size="small"
                                    type="number"
                                    label="Marks"
                                    InputLabelProps={{ shrink: true }}
                                    disabled={isAbsent}
                                    defaultValue={getExistingSimpleSubjectValue(studentId, s.subject)}
                                    onChange={(e) => handleMarkChange(studentId, s.subject, "Marks", e.target.value)}
                                    inputProps={{ min: 0, max: s.maxMarks, style: { textAlign: "center", width: 60 } }}
                                    sx={{ width: 80 }}
                                  />
                                )}
                              </Stack>
                            </TableCell>
                          );
                        })}

                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Tooltip title="Download this student's report card for this exam">
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => handleDownloadReportCard(stu)}
                                  disabled={downloadingReportCardId === studentId}
                                >
                                  <Description sx={{ fontSize: 18, color: COLORS.primary }} />
                                </IconButton>
                              </span>
                            </Tooltip>
                            <Button
                              size="small"
                              variant={isSaved ? "outlined" : "contained"}
                              startIcon={isSaved ? <CheckCircle sx={{ fontSize: 16 }} /> : <Save sx={{ fontSize: 16 }} />}
                              onClick={() => handleSave(studentId)}
                              disabled={isRowSaving || savingAll}
                              sx={isSaved ? btnSaved : btnSave}
                            >
                              {isRowSaving ? "..." : isSaved ? "Saved" : "Save"}
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Stack divider={<Divider />}>
              {students.map((stu) => {
                const studentId = getStudentId(stu);
                const isSaved = savedIds[studentId];
                const isRowSaving = savingIds[studentId];
                const isAbsent = Boolean(absentMap[studentId]);
                const name = getStudentName(stu);

                return (
                  <Box key={`${studentId}-${examId}`} sx={{ p: 1.5 }}>
                    <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mb: 1 }}>
                      <Avatar sx={{ width: 34, height: 34, bgcolor: COLORS.primary, fontSize: 13, fontWeight: 800 }}>
                        {name.charAt(0).toUpperCase()}
                      </Avatar>
                      <Typography variant="body2" fontWeight={700} sx={{ flex: 1 }}>{name}</Typography>
                      {isSaved && <Chip size="small" icon={<CheckCircle sx={{ fontSize: 14 }} />} label="Saved" sx={{ backgroundColor: "#DCFCE7", color: "#166534", fontWeight: 700 }} />}
                    </Stack>

                    <FormControlLabel
                      control={<Checkbox size="small" checked={isAbsent} onChange={() => toggleAbsent(studentId)} />}
                      label={<Typography variant="caption">Absent for this exam</Typography>}
                      sx={{ mb: 1 }}
                    />

                    {selectedExam.subjects.map((s) => {
                      const hasComponents = Array.isArray(s.components) && s.components.length > 0;
                      return (
                        <Box key={s.subjectName} sx={{ mb: 1.25 }}>
                          <Typography variant="caption" fontWeight={700} sx={{ display: "block", mb: 0.5 }}>
                            {s.subjectName} (max {s.maxMarks})
                          </Typography>
                          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            {hasComponents ? (
                              s.components.map((c) => (
                                <TextField
                                  key={c.name}
                                  size="small"
                                  type="number"
                                  label={`${c.name} (${c.maxMarks})`}
                                  InputLabelProps={{ shrink: true }}
                                  disabled={isAbsent}
                                  defaultValue={getExistingComponentValue(studentId, s.subject, c.name)}
                                  onChange={(e) => handleMarkChange(studentId, s.subject, c.name, e.target.value)}
                                  inputProps={{ min: 0, max: c.maxMarks }}
                                  sx={{ width: "calc(50% - 4px)" }}
                                />
                              ))
                            ) : (
                              <TextField
                                size="small"
                                type="number"
                                label={`Marks (${s.maxMarks})`}
                                InputLabelProps={{ shrink: true }}
                                disabled={isAbsent}
                                defaultValue={getExistingSimpleSubjectValue(studentId, s.subject)}
                                onChange={(e) => handleMarkChange(studentId, s.subject, "Marks", e.target.value)}
                                inputProps={{ min: 0, max: s.maxMarks }}
                                sx={{ width: "calc(50% - 4px)" }}
                              />
                            )}
                          </Stack>
                        </Box>
                      );
                    })}

                    <Stack direction="row" spacing={1}>
                      <Button
                        fullWidth
                        size="small"
                        variant={isSaved ? "outlined" : "contained"}
                        startIcon={isSaved ? <CheckCircle sx={{ fontSize: 16 }} /> : <Save sx={{ fontSize: 16 }} />}
                        onClick={() => handleSave(studentId)}
                        disabled={isRowSaving || savingAll}
                        sx={isSaved ? btnSaved : btnSave}
                      >
                        {isRowSaving ? "Saving..." : isSaved ? "Saved" : "Save"}
                      </Button>
                      <Tooltip title="Download report card">
                        <span>
                          <IconButton
                            size="small"
                            onClick={() => handleDownloadReportCard(stu)}
                            disabled={downloadingReportCardId === studentId}
                          >
                            <Description sx={{ fontSize: 18, color: COLORS.primary }} />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Paper>
      )}
    </PageContainer>
  );
}

function EmptyState({ title, subtitle }) {
  return (
    <Paper elevation={0} sx={{ ...cardSx, textAlign: "center", py: { xs: 4.5, sm: 6 }, px: 2 }}>
      <Avatar sx={{ mx: "auto", mb: 1.5, width: 48, height: 48, bgcolor: COLORS.surfaceTint, color: COLORS.primary }}>
        <Assessment fontSize="small" />
      </Avatar>
      <Typography fontWeight={700}>{title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>
    </Paper>
  );
}

function PageContainer({ children }) {
  return (
    <Box sx={{ minHeight: "100vh", backgroundColor: COLORS.bgPage, px: { xs: 1, sm: 2, md: 3 }, py: { xs: 1.5, md: 2.5 } }}>
      <Box sx={{ maxWidth: 1200, mx: "auto" }}>{children}</Box>
    </Box>
  );
}

const cardSx = { mb: 2.5, border: `1px solid ${COLORS.border}`, borderRadius: 2.5, overflow: "hidden", backgroundColor: "#fff" };
const headCellSx = { fontWeight: 800, fontSize: 12.5, color: COLORS.textDark, whiteSpace: "nowrap" };
const btnSave = { textTransform: "none", fontWeight: 700, background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.primaryDark})`, boxShadow: "none" };
const btnSaveAll = { textTransform: "none", fontWeight: 700, background: "linear-gradient(135deg, #16A34A, #15803D)", boxShadow: "none" };
const btnSaved = { textTransform: "none", fontWeight: 700, color: "#166534", borderColor: "#86EFAC" };