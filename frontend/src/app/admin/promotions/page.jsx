"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import { ArrowForward, CalendarMonth, ClassOutlined } from "@mui/icons-material";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import { useClassStudentsForPromotion, useBulkPromote } from "@/hooks/usePromotion";

const RESULT_OPTIONS = [
  { value: "PROMOTED", label: "Promoted" },
  { value: "CONDITIONAL_PROMOTION", label: "Conditional Promotion" },
  { value: "HOLD_BACK", label: "Hold Back / Detained (repeat)" },
  { value: "FAILED", label: "Failed (repeat)" },
  { value: "GRADUATED", label: "Graduated / Passed Out" },
  { value: "LEFT", label: "Left / Transferred" },
];

const CLASS_CHANGE_RESULTS = ["PROMOTED", "CONDITIONAL_PROMOTION"];

const getClassName = (classData) => classData?.className || "Unknown Class";

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "Untitled Session";

export default function PromotionsPage() {
  const { data: classes = [], isLoading: classesLoading } = useClasses();
  const { data: academicSessions = [], isLoading: sessionsLoading } = useAcademicSessions();

  /* =====================================================
     SOURCE (current) — session, class, section
  ===================================================== */

  const [fromSessionId, setFromSessionId] = useState("");
  const [fromClassId, setFromClassId] = useState("");
  const [fromSectionId, setFromSectionId] = useState("");

  const fromClass = useMemo(
    () => classes.find((c) => c._id === fromClassId) || null,
    [classes, fromClassId],
  );
  const fromClassHasSections = Boolean(fromClass?.hasSections);

  const { data: fromSections = [], isLoading: fromSectionsLoading } = useSectionsByClass(
    fromClassHasSections ? fromClassId : undefined,
  );

  useEffect(() => {
    setFromSectionId("");
  }, [fromClassId]);

  // Default to the currently-active session the first time sessions load.
  useEffect(() => {
    if (fromSessionId || !academicSessions.length) return;
    const active = academicSessions.find((s) => s.isActive);
    if (active) setFromSessionId(active._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [academicSessions]);

  const sourceReady =
    Boolean(fromSessionId && fromClassId) && (!fromClassHasSections || Boolean(fromSectionId));

  const {
    data: students = [],
    isLoading: studentsLoading,
    isFetching: studentsFetching,
  } = useClassStudentsForPromotion(fromClassId, {
    academicSessionId: fromSessionId,
    sectionId: fromClassHasSections ? fromSectionId : undefined,
  });

  /* =====================================================
     TARGET — session, class, section
  ===================================================== */

  const [toSessionId, setToSessionId] = useState("");
  const [toClassId, setToClassId] = useState("");
  const [toSectionId, setToSectionId] = useState("");

  const toClass = useMemo(() => classes.find((c) => c._id === toClassId) || null, [classes, toClassId]);
  const toClassHasSections = Boolean(toClass?.hasSections);

  const { data: toSections = [], isLoading: toSectionsLoading } = useSectionsByClass(
    toClassHasSections ? toClassId : undefined,
  );

  useEffect(() => {
    setToSectionId("");
  }, [toClassId]);

  /* =====================================================
     PER-STUDENT RESULT SELECTION — defaults everyone to
     PROMOTED once the list loads; admin can override per row.
  ===================================================== */

  const [selections, setSelections] = useState({});

  useEffect(() => {
    const next = {};
    for (const s of students) {
      next[s.enrollmentId] = selections[s.enrollmentId] || "PROMOTED";
    }
    setSelections(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students]);

  const handleResultChange = (enrollmentId, result) => {
    setSelections((prev) => ({ ...prev, [enrollmentId]: result }));
  };

  const needsTargetClass = useMemo(
    () => Object.values(selections).some((r) => CLASS_CHANGE_RESULTS.includes(r)),
    [selections],
  );

  const targetReady =
    !needsTargetClass ||
    (Boolean(toSessionId && toClassId) && (!toClassHasSections || Boolean(toSectionId)));

  const { mutate: bulkPromote, isPending } = useBulkPromote();

  /* =====================================================
     CONFIRMATION DIALOG
  ===================================================== */

  const [confirmOpen, setConfirmOpen] = useState(false);

  const summary = useMemo(() => {
    const counts = {};
    for (const result of Object.values(selections)) {
      counts[result] = (counts[result] || 0) + 1;
    }
    return counts;
  }, [selections]);

  const canSubmit =
    sourceReady &&
    Boolean(toSessionId) &&
    targetReady &&
    students.length > 0 &&
    Object.keys(selections).length === students.length;

  const handleConfirmSubmit = () => {
    const promotions = students.map((s) => ({
      enrollmentId: s.enrollmentId,
      result: selections[s.enrollmentId],
    }));

    bulkPromote(
      {
        fromAcademicSessionId: fromSessionId,
        fromClassId,
        fromSectionId: fromClassHasSections ? fromSectionId : undefined,
        toAcademicSessionId: toSessionId,
        toClassId: needsTargetClass ? toClassId : undefined,
        toSectionId: needsTargetClass && toClassHasSections ? toSectionId : undefined,
        promotions,
      },
      {
        onSuccess: () => {
          setConfirmOpen(false);
        },
      },
    );
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" mb={3}>
        Student Promotion
      </Typography>

      {!sessionsLoading && academicSessions.length === 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          No academic sessions exist yet — create one under Academic Sessions before promoting students.
        </Alert>
      )}

      {!classesLoading && classes.length === 0 && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          No classes exist yet — create classes before promoting students.
        </Alert>
      )}

      {/* =====================================================
          SOURCE
      ===================================================== */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="subtitle1" fontWeight={600} mb={2}>
          Current (From)
        </Typography>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <FormControl fullWidth size="small" sx={{ minWidth: 220 }}>
            <InputLabel>Academic Session</InputLabel>
            <Select
              value={fromSessionId}
              label="Academic Session"
              onChange={(e) => setFromSessionId(e.target.value)}
              startAdornment={<CalendarMonth sx={{ color: "#7c3aed", mr: 1, fontSize: 20 }} />}
            >
              <MenuItem value="">
                <em>Select Academic Session</em>
              </MenuItem>
              {academicSessions.map((session) => (
                <MenuItem key={session._id} value={session._id}>
                  {getSessionLabel(session)}
                  {session.isActive ? " (Active)" : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth size="small" sx={{ minWidth: 220 }}>
            <InputLabel>Class</InputLabel>
            <Select
              value={fromClassId}
              label="Class"
              onChange={(e) => setFromClassId(e.target.value)}
              startAdornment={<ClassOutlined sx={{ color: "#7c3aed", mr: 1, fontSize: 20 }} />}
            >
              <MenuItem value="">
                <em>Select Class</em>
              </MenuItem>
              {classes.map((c) => (
                <MenuItem key={c._id} value={c._id}>
                  {getClassName(c)}
                  {c.hasSections ? " (has sections)" : ""}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {fromClassHasSections && (
            <FormControl fullWidth size="small" sx={{ minWidth: 180 }} disabled={fromSectionsLoading}>
              <InputLabel>Section</InputLabel>
              <Select
                value={fromSectionId}
                label="Section"
                onChange={(e) => setFromSectionId(e.target.value)}
              >
                <MenuItem value="">
                  <em>{fromSectionsLoading ? "Loading sections..." : "Select Section"}</em>
                </MenuItem>
                {fromSections.map((section) => (
                  <MenuItem key={section._id} value={section._id}>
                    {section.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          )}
        </Stack>

        {fromClassId && !fromClassHasSections && (
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
            This class doesn't use sections — all students in the class will be listed.
          </Typography>
        )}
      </Paper>

      {/* =====================================================
          STUDENT LIST
      ===================================================== */}
      {!sourceReady && (
        <Alert severity="info" sx={{ mb: 3 }}>
          Select an academic session, class{fromClass?.hasSections ? " and section" : ""} to load students.
        </Alert>
      )}

      {sourceReady && (studentsLoading || studentsFetching) && (
        <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
          <CircularProgress sx={{ color: "#7c3aed" }} />
        </Box>
      )}

      {sourceReady && !studentsLoading && students.length === 0 && (
        <Alert severity="info" sx={{ mb: 3 }}>
          No active students are enrolled in this session/class/section.
        </Alert>
      )}

      {sourceReady && students.length > 0 && (
        <>
          <Paper sx={{ mb: 3 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Roll No</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Result</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {students.map((s) => (
                    <TableRow key={s.enrollmentId}>
                      <TableCell>{s.rollNumber}</TableCell>
                      <TableCell>{s.student?.name}</TableCell>
                      <TableCell>
                        <Select
                          size="small"
                          value={selections[s.enrollmentId] || "PROMOTED"}
                          onChange={(e) => handleResultChange(s.enrollmentId, e.target.value)}
                          sx={{ minWidth: 200 }}
                        >
                          {RESULT_OPTIONS.map((opt) => (
                            <MenuItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </MenuItem>
                          ))}
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* =====================================================
              TARGET — only required when at least one selected
              student is actually changing class (PROMOTED /
              CONDITIONAL_PROMOTION). Hold-back/failed students stay
              in their current class; graduated students need none.
          ===================================================== */}
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="subtitle1" fontWeight={600} mb={2}>
              Target (To)
            </Typography>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <FormControl fullWidth size="small" sx={{ minWidth: 220 }}>
                <InputLabel>Academic Session</InputLabel>
                <Select
                  value={toSessionId}
                  label="Academic Session"
                  onChange={(e) => setToSessionId(e.target.value)}
                  startAdornment={<CalendarMonth sx={{ color: "#7c3aed", mr: 1, fontSize: 20 }} />}
                >
                  <MenuItem value="">
                    <em>Select Academic Session</em>
                  </MenuItem>
                  {academicSessions
                    .filter((session) => session._id !== fromSessionId)
                    .map((session) => (
                      <MenuItem key={session._id} value={session._id}>
                        {getSessionLabel(session)}
                        {session.isActive ? " (Active)" : ""}
                      </MenuItem>
                    ))}
                </Select>
                <FormHelperText>Required for every promoted student, including hold-backs.</FormHelperText>
              </FormControl>

              {needsTargetClass && (
                <>
                  <FormControl fullWidth size="small" sx={{ minWidth: 220 }}>
                    <InputLabel>Class</InputLabel>
                    <Select
                      value={toClassId}
                      label="Class"
                      onChange={(e) => setToClassId(e.target.value)}
                      startAdornment={<ClassOutlined sx={{ color: "#7c3aed", mr: 1, fontSize: 20 }} />}
                    >
                      <MenuItem value="">
                        <em>Select Class</em>
                      </MenuItem>
                      {classes.map((c) => (
                        <MenuItem key={c._id} value={c._id}>
                          {getClassName(c)}
                          {c.hasSections ? " (has sections)" : ""}
                        </MenuItem>
                      ))}
                    </Select>
                    <FormHelperText>Required — one or more students are marked Promoted.</FormHelperText>
                  </FormControl>

                  {toClassHasSections && (
                    <FormControl fullWidth size="small" sx={{ minWidth: 180 }} disabled={toSectionsLoading}>
                      <InputLabel>Section</InputLabel>
                      <Select
                        value={toSectionId}
                        label="Section"
                        onChange={(e) => setToSectionId(e.target.value)}
                      >
                        <MenuItem value="">
                          <em>{toSectionsLoading ? "Loading sections..." : "Select Section"}</em>
                        </MenuItem>
                        {toSections.map((section) => (
                          <MenuItem key={section._id} value={section._id}>
                            {section.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}
                </>
              )}
            </Stack>

            {!needsTargetClass && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                No students are marked Promoted / Conditional Promotion, so no target class is needed —
                hold-back/failed students will repeat in their current class next session.
              </Typography>
            )}
          </Paper>

          <Button
            variant="contained"
            disabled={!canSubmit || isPending}
            onClick={() => setConfirmOpen(true)}
          >
            Review &amp; Submit Promotion
          </Button>
        </>
      )}

      {/* =====================================================
          CONFIRMATION DIALOG
      ===================================================== */}
      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Confirm Promotion</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {students.length} student(s) from {getClassName(fromClass)}
            {fromClassHasSections
              ? ` - ${fromSections.find((s) => s._id === fromSectionId)?.name || ""}`
              : ""}{" "}
            will be processed into {academicSessions.find((s) => s._id === toSessionId) ? getSessionLabel(
              academicSessions.find((s) => s._id === toSessionId),
            ) : "the target session"}:
          </DialogContentText>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
            {Object.entries(summary).map(([result, count]) => (
              <Chip key={result} label={`${RESULT_OPTIONS.find((r) => r.value === result)?.label}: ${count}`} />
            ))}
          </Stack>

          {needsTargetClass && (
            <DialogContentText sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              {getClassName(fromClass)} <ArrowForward fontSize="small" /> {getClassName(toClass)}
              {toClassHasSections
                ? ` - ${toSections.find((s) => s._id === toSectionId)?.name || ""}`
                : ""}
            </DialogContentText>
          )}

          <Divider sx={{ my: 2 }} />
          <DialogContentText color="text.secondary">
            This action creates new enrollment records and cannot be undone from this screen.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleConfirmSubmit} disabled={isPending}>
            {isPending ? "Processing..." : "Confirm Promotion"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
