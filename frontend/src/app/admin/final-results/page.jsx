"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Collapse,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Assessment,
  DoneAll,
  PublishedWithChanges,
  ExpandMore,
  FilterAlt,
  Refresh,
  School,
  CheckCircle,
  PendingActions,
  Percent,
} from "@mui/icons-material";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useSchoolExams } from "@/hooks/useExam";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import {
  useGenerateFinalResults,
  useClassFinalResults,
  usePublishFinalResults,
} from "@/hooks/useFinalResult";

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

const PAGE_SIZE_OPTIONS = [25, 50, 100];

/* =========================================================
   SMALL UI PIECES
========================================================= */

function Dot() {
  return (
    <Box
      sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted, flexShrink: 0 }}
    />
  );
}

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

/* =========================================================
   PAGE
========================================================= */

export default function FinalResultsPage() {
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [selectedExamIds, setSelectedExamIds] = useState([]);

  const [examsOpen, setExamsOpen] = useState(false);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const { data: classes = [], isLoading: classesLoading } = useClasses();

  // Academic year ab free-text nahi — jo academic session abhi school
  // mein ACTIVE chal raha hai, uska code hi default aur selectable value
  // hai (admin/exams page jaisa pattern), taaki typo/format mismatch se
  // final results exams se match karna na chuke.
  const { data: academicSessions = [] } = useAcademicSessions();

  const activeSession = academicSessions.find((s) => s.isActive);

  useEffect(() => {
    if (!academicYear && activeSession?.code) {
      setAcademicYear(activeSession.code);
    }
  }, [activeSession, academicYear]);

  // FIX: naya — Section filter. FinalResult generation/authorization
  // khud class-wide hi rehta hai (ADMIN/PRINCIPAL/SUPER_ADMIN policy
  // unchanged), ye sirf VIEW ko ek section tak narrow karta hai — jaise
  // admin/results page mein already hota hai.
  const selectedClassForSections = classes.find((c) => c._id === classId);
  const classHasSections = Boolean(selectedClassForSections?.hasSections);
  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? classId : undefined,
  );

  const selectedSection = sections.find((s) => s._id === sectionId);

  const { data: examsData, isLoading: examsLoading } = useSchoolExams(classId, {
    academicYear,
  });
  const exams = useMemo(() => examsData?.data || examsData?.exams || [], [examsData]);

  // Sirf wo exams jo result mein count hote hain
  const contributingExams = exams.filter((e) => e.resultContribution !== false);

  const { mutate: generateFinalResults, isPending: isGenerating } = useGenerateFinalResults();
  const { mutate: publishFinalResults, isPending: isPublishing } = usePublishFinalResults();

  const { data: finalResults = [], isLoading: finalResultsLoading } = useClassFinalResults({
    classId,
    academicYear,
    sectionId: sectionId || undefined,
  });

  const toggleExam = (examId) => {
    setSelectedExamIds((prev) =>
      prev.includes(examId) ? prev.filter((id) => id !== examId) : [...prev, examId],
    );
  };

  const totalWeightage = contributingExams
    .filter((e) => selectedExamIds.includes(e._id))
    .reduce((sum, e) => sum + Number(e.weightage || 0), 0);

  const handleGenerate = () => {
    if (!classId || !academicYear || !selectedExamIds.length) return;

    generateFinalResults({
      classId,
      academicYear,
      examIds: selectedExamIds,
    });
  };

  const handlePublish = () => {
    if (!classId || !academicYear) return;
    const confirmed = window.confirm(
      "Publish final results? Students will be able to see them.",
    );
    if (!confirmed) return;

    publishFinalResults({ classId, academicYear });
  };

  const handleResetFilters = () => {
    setClassId("");
    setSectionId("");
    setSelectedExamIds([]);
  };

  const publishedCount = finalResults.filter((r) => r.isPublished).length;
  const draftCount = Math.max(finalResults.length - publishedCount, 0);

  const hasResults = finalResults.length > 0;

  useEffect(() => {
    setPage(0);
  }, [classId, sectionId, academicYear, finalResults.length]);

  const pagedResults = useMemo(() => {
    const start = page * rowsPerPage;
    return finalResults.slice(start, start + rowsPerPage);
  }, [finalResults, page, rowsPerPage]);

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* =================================================
          SUMMARY — sabse upar
      ================================================= */}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
          },
          gap: 1,
          mb: 1.25,
        }}
      >
        <SummaryCard
          icon={<Assessment />}
          label="Results"
          value={classId ? finalResults.length : "--"}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<CheckCircle />}
          label="Published"
          value={classId ? publishedCount : "--"}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<PendingActions />}
          label="Draft"
          value={classId ? draftCount : "--"}
          color={THEME.warning}
          bg={THEME.warningSoft}
        />

        <SummaryCard
          icon={<Percent />}
          label="Weightage"
          value={selectedExamIds.length ? `${totalWeightage}%` : "--"}
          color={THEME.primary}
          bg={THEME.primarySoft}
        />
      </Box>

      {/* =================================================
          MAIN BOX
      ================================================= */}

      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* ROW 1 — actions */}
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
            onClick={() => setExamsOpen((prev) => !prev)}
            disabled={!classId}
            sx={{
              ...BTN_SX,
              minWidth: 176,
              color: examsOpen ? THEME.primary : THEME.muted,
              borderColor: examsOpen ? THEME.primary : THEME.divider,
              bgcolor: examsOpen ? THEME.primarySoft : "#fff",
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
            <FilterAlt sx={ICON_SX} />
            Exams ({selectedExamIds.length})
            <ExpandMore
              sx={{
                fontSize: "16px",
                ml: 0.25,
                transition: "transform .2s ease",
                transform: examsOpen ? "rotate(180deg)" : "none",
              }}
            />
          </Button>

          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={handlePublish}
            disabled={isPublishing || !hasResults}
            sx={{
              ...BTN_SX,
              minWidth: 128,
              color: THEME.success,
              borderColor: "#a9ddc9",
              bgcolor: THEME.successSoft,
              "&:hover": {
                borderColor: THEME.success,
                backgroundColor: "#d2eee4",
                color: THEME.success,
              },
              "&.Mui-disabled": {
                borderColor: THEME.divider,
                color: THEME.disabledBg,
                bgcolor: "#fff",
              },
            }}
          >
            {isPublishing ? (
              <CircularProgress size={14} sx={{ color: THEME.success, mr: 0.75 }} />
            ) : (
              <PublishedWithChanges sx={ICON_SX} />
            )}
            {isPublishing ? "Publishing..." : "Publish All"}
          </Button>

          <Button
            size="small"
            variant="contained"
            color="inherit"
            onClick={handleGenerate}
            disabled={isGenerating || !selectedExamIds.length}
            sx={{
              ...BTN_SX,
              minWidth: 150,
              background: `${THEME.primary} !important`,
              color: "#fff",
              "&:hover": { background: `${THEME.primary} !important` },
              "&.Mui-disabled": {
                background: `${THEME.disabledBg} !important`,
                color: THEME.disabledText,
              },
            }}
          >
            {isGenerating ? (
              <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
            ) : (
              <DoneAll sx={ICON_SX} />
            )}
            {isGenerating ? "Generating..." : "Generate Results"}
          </Button>
        </Stack>

        {/* ROW 2 — title + filters */}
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
              Final Results
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {classId
                  ? `Class ${selectedClassForSections?.className || ""}${
                      selectedSection ? ` / ${selectedSection.name}` : " / all sections"
                    }`
                  : "No class selected"}
              </Typography>

              {academicYear && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {academicYear}
                  </Typography>
                </>
              )}

              {hasResults && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {publishedCount}/{finalResults.length} published
                  </Typography>
                </>
              )}
            </Stack>
          </Box>

          {/* FILTERS */}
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
                setSelectedExamIds([]);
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

            {/* SECTION — view-only filter */}
            {classHasSections ? (
              <Select
                displayEmpty
                size="small"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                disabled={sectionsLoading}
                sx={{ ...selectSx, width: { xs: "100%", sm: 132 }, flexShrink: 0 }}
              >
                <MenuItem value="" sx={{ fontSize: "13px" }}>
                  All sections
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

            {/* ACADEMIC YEAR */}
            <Select
              displayEmpty
              size="small"
              value={academicYear}
              onChange={(e) => {
                setAcademicYear(e.target.value);
                setSelectedExamIds([]);
              }}
              sx={{ ...selectSx, width: { xs: "100%", sm: 170 }, flexShrink: 0 }}
            >
              {academicSessions.length === 0 && (
                <MenuItem value={academicYear} disabled sx={{ fontSize: "13px" }}>
                  No academic sessions found
                </MenuItem>
              )}

              {academicSessions.map((session) => (
                <MenuItem key={session._id} value={session.code} sx={{ fontSize: "13px" }}>
                  {session.displayName || session.code}
                  {session.isActive ? " (Active)" : ""}
                </MenuItem>
              ))}
            </Select>

            <Tooltip title="Reset filters">
              <span>
                <IconButton
                  onClick={handleResetFilters}
                  disabled={!classId && !sectionId}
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

        {/* CONTRIBUTING EXAMS — collapsible */}
        <Collapse in={examsOpen && Boolean(classId)} unmountOnExit>
          <Box
            sx={{
              borderBottom: "1px solid",
              borderColor: THEME.divider,
              bgcolor: THEME.zebra,
            }}
          >
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              sx={{ px: 1.75, py: 1 }}
            >
              <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
                Contributing exams
              </Typography>

              {selectedExamIds.length > 0 && (
                <Tag
                  label={`Total weightage: ${totalWeightage}%`}
                  bg={totalWeightage === 100 ? THEME.successSoft : THEME.warningSoft}
                  color={totalWeightage === 100 ? THEME.success : THEME.warning}
                />
              )}
            </Stack>

            {examsLoading ? (
              <Stack alignItems="center" sx={{ py: 3 }}>
                <CircularProgress size={22} sx={{ color: THEME.primary }} />
              </Stack>
            ) : contributingExams.length === 0 ? (
              <Typography
                sx={{ px: 1.75, pb: 1.75, fontSize: "11.5px", color: THEME.muted }}
              >
                No contributing exams found for this class / year.
              </Typography>
            ) : (
              <Box sx={{ px: 1.25, pb: 1.25 }}>
                {contributingExams.map((exam) => {
                  const checked = selectedExamIds.includes(exam._id);

                  return (
                    <Stack
                      key={exam._id}
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      onClick={() => toggleExam(exam._id)}
                      sx={{
                        px: 0.75,
                        py: 0.5,
                        borderRadius: "6px",
                        cursor: "pointer",
                        bgcolor: checked ? THEME.primarySoft : "transparent",
                        "&:hover": { bgcolor: THEME.primarySoft },
                      }}
                    >
                      <Checkbox
                        size="small"
                        checked={checked}
                        onChange={() => toggleExam(exam._id)}
                        onClick={(e) => e.stopPropagation()}
                        sx={{
                          p: 0.5,
                          color: THEME.muted,
                          "&.Mui-checked": { color: THEME.primary },
                          "& .MuiSvgIcon-root": { fontSize: 17 },
                        }}
                      />

                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          noWrap
                          sx={{ fontSize: "12.5px", fontWeight: 500, color: "#111" }}
                        >
                          {exam.examName}
                        </Typography>

                        <Typography sx={{ fontSize: "11px", color: THEME.muted }}>
                          {exam.examCategory} · weightage {exam.weightage}%
                        </Typography>
                      </Box>

                      {exam.isFinal && (
                        <Tag label="FINAL" bg={THEME.primarySoft} color={THEME.primary} />
                      )}

                      <Tag label={exam.status} bg="#f1f2f4" color="#4b5563" />
                    </Stack>
                  );
                })}
              </Box>
            )}
          </Box>
        </Collapse>

        {/* STATES */}

        {!classId && (
          <StatePanel
            icon={<School />}
            title="Select a class to get started"
            description="Choose a class and academic year, then pick the exams that contribute to the final result."
          />
        )}

        {classId && finalResultsLoading && (
          <Stack alignItems="center" sx={{ py: 6 }}>
            <CircularProgress size={26} sx={{ color: THEME.primary }} />
          </Stack>
        )}

        {classId && !finalResultsLoading && !hasResults && (
          <StatePanel
            icon={<Assessment />}
            title="No final results generated yet"
            description="Select the contributing exams above and click Generate Results."
          />
        )}

        {/* TABLE */}
        {classId && !finalResultsLoading && hasResults && (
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
              <Table size="small" sx={{ minWidth: 820 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...TH_SX, width: 60 }}>SR.</TableCell>
                    <TableCell sx={{ ...TH_SX, minWidth: 190 }}>STUDENT</TableCell>
                    <TableCell sx={{ ...TH_SX, width: 110 }}>SECTION</TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 110 }}>
                      TOTAL
                    </TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 100 }}>
                      PERCENTAGE
                    </TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 90 }}>
                      GRADE
                    </TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 100 }}>
                      STATUS
                    </TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 110 }}>
                      PUBLISHED
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {pagedResults.map((result, index) => {
                    const percentage = Number(result.percentage) || 0;
                    const status = String(result.status || "").toUpperCase();

                    return (
                      <TableRow
                        key={result._id}
                        sx={{
                          bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                          "&:hover": { bgcolor: THEME.primarySoft },
                          "&:last-child td": { borderBottom: 0 },
                        }}
                      >
                        <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                          {page * rowsPerPage + index + 1}
                        </TableCell>

                        <TableCell sx={TD_SX}>
                          <Typography
                            noWrap
                            sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}
                          >
                            {result.student?.name || "Unknown"}
                          </Typography>
                        </TableCell>

                        <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                          {result.studentProfile?.section?.name || "--"}
                        </TableCell>

                        <TableCell align="center" sx={{ ...TD_SX, fontWeight: 500 }}>
                          {result.totalObtained}/{result.totalMax}
                        </TableCell>

                        <TableCell align="center" sx={TD_SX}>
                          <Tag
                            label={`${result.percentage}%`}
                            bg={percentage >= 40 ? THEME.successSoft : THEME.dangerSoft}
                            color={percentage >= 40 ? THEME.success : THEME.danger}
                          />
                        </TableCell>

                        <TableCell align="center" sx={{ ...TD_SX, fontWeight: 500 }}>
                          {result.overallGrade || "--"}
                        </TableCell>

                        <TableCell align="center" sx={TD_SX}>
                          <Tag
                            label={status || "--"}
                            bg={status === "PASS" ? THEME.successSoft : THEME.dangerSoft}
                            color={status === "PASS" ? THEME.success : THEME.danger}
                          />
                        </TableCell>

                        <TableCell align="center" sx={TD_SX}>
                          {result.isPublished ? (
                            <Tag
                              icon={<CheckCircle />}
                              label="Published"
                              bg={THEME.successSoft}
                              color={THEME.success}
                            />
                          ) : (
                            <Tag label="Draft" bg="#f1f2f4" color="#4b5563" />
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={finalResults.length}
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
    </Box>
  );
}