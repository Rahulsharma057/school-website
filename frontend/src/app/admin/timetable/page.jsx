"use client";

import { useState } from "react";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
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
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  CalendarMonthOutlined,
  Delete,
  Warning,
  Add,
  Close,
  FilterAlt,
  School,
  ScheduleOutlined,
} from "@mui/icons-material";

import AdminGuard from "@/components/admin/AdminGuard";

import { useClasses } from "@/hooks/useClasses";
import { useAllTeachers } from "@/hooks/useTeacher";
import { usePeriodSlots } from "@/hooks/usePeriodSlot";
import { useSubjects } from "@/hooks/useSubject";

import {
  useClassTimetable,
  useCreateTimetableEntry,
  useDeleteTimetableEntry,
} from "@/hooks/useTimetable";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
  disabledBg: "#b0b3b8",
  disabledText: "#e0e0e0",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  muted: "#6b7280",

  success: "#1d9e75",
  successSoft: "#e1f5ee",
  successBorder: "#a9ddc9",
  warning: "#854f0b",
  warningSoft: "#faeeda",
  warningBorder: "#f0d9a8",
  danger: "#a32d2d",
  dangerSoft: "#fcebeb",
  dangerBorder: "#f0b9b9",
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
  px: 1.5,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  py: 0.85,
  px: 1.5,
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
    height: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
    "& input": { fontSize: "12.5px", padding: "6px 8px" },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: THEME.primary,
      borderWidth: "1px",
    },
  },
};

const FIELD_SX = {
  "& .MuiInputBase-input": { fontSize: "13.5px" },
  "& .MuiInputLabel-root": { fontSize: "13.5px" },
  "& .MuiFormHelperText-root": { fontSize: "11.5px", marginLeft: "2px" },
  "& label.Mui-focused": { color: THEME.primary },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
  },
};

const PRIMARY_BTN_SX = {
  ...BTN_SX,
  background: `${THEME.primary} !important`,
  color: "#fff",
  "&:hover": { background: `${THEME.primary} !important` },
  "&.Mui-disabled": {
    background: `${THEME.disabledBg} !important`,
    color: THEME.disabledText,
  },
};

const GHOST_BTN_SX = {
  ...BTN_SX,
  color: THEME.muted,
  borderColor: THEME.divider,
  bgcolor: "#fff",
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
};


const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT"];

const DAY_LABELS = {
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
  SAT: "Saturday",
};

function TimetableContent() {
  const { data: classes = [] } = useClasses();
  const { data: teachers = [] } = useAllTeachers();
  const { data: periods = [] } = usePeriodSlots();
  const { data: subjects = [] } = useSubjects();

  const [classId, setClassId] = useState("");
  const { data: entries = [] } = useClassTimetable(classId);
  const { mutate: createEntry, isPending: creating } = useCreateTimetableEntry();
  const { mutate: deleteEntry } = useDeleteTimetableEntry();

  // dialog state
  const [cellDialog, setCellDialog] = useState(null); // { day, periodId }
  const [subject, setSubject] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [allowOverride, setAllowOverride] = useState(false);
  const [conflictInfo, setConflictInfo] = useState(null);

  const teachingPeriods = periods.filter((p) => !p.isBreak);

  const selectedClass = classes.find((c) => c._id === classId);

  const findEntry = (day, periodId) =>
    entries.find((e) => e.day === day && (e.period?._id || e.period) === periodId);

  const openCell = (day, periodId) => {
    setCellDialog({ day, periodId });
    setSubject("");
    setTeacherId("");
    setAllowOverride(false);
    setConflictInfo(null);
  };

  const handleSubmit = () => {
    if (!cellDialog || !subject || !teacherId) return;

    createEntry(
      {
        classId,
        day: cellDialog.day,
        periodId: cellDialog.periodId,
        subject,
        teacherId,
        allowOverride,
      },
      {
        onSuccess: () => {
          setCellDialog(null);
          setConflictInfo(null);
        },
        onError: (err) => {
          const res = err.response?.data;
          if (
            err.response?.status === 409 &&
            res?.data?.conflictType === "TEACHER_DOUBLE_BOOKED"
          ) {
            setConflictInfo(res.data.conflictWith);
          } else {
            // class-level conflict ya koi aur error
            setConflictInfo({ generic: res?.message || "Something went wrong" });
          }
        },
      },
    );
  };

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + class filter, ek line me */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
            >
              Class Timetable
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {classId
                  ? `Class ${selectedClass?.className || ""}`
                  : "Select a class to assign subjects and teachers"}
              </Typography>

              {classId && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {teachingPeriods.length} periods
                  </Typography>

                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {entries.length} assigned
                  </Typography>
                </>
              )}
            </Stack>
          </Box>

          <Stack direction="row" alignItems="center" spacing={0.75} sx={{ flexShrink: 0 }}>
            <FilterAlt
              sx={{ fontSize: "16px", color: THEME.muted, display: { xs: "none", sm: "block" } }}
            />

            <Select
              displayEmpty
              size="small"
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              renderValue={(v) =>
                v ? classes.find((c) => c._id === v)?.className : "Select class"
              }
              sx={{ ...selectSx, width: { xs: "100%", sm: 180 }, flexShrink: 0 }}
            >
              <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                Select class
              </MenuItem>

              {/* FIX: was `{c.className} - {c.section}` — Class has no
                  `section` field at all (sections are separate documents
                  referencing a class), so every row rendered with a dangling
                  " - " and nothing after it. */}
              {classes.map((c) => (
                <MenuItem key={c._id} value={c._id} sx={{ fontSize: "13px" }}>
                  {c.className}
                </MenuItem>
              ))}
            </Select>
          </Stack>
        </Stack>

        {/* STATES */}

        {!classId && (
          <StatePanel
            icon={<School />}
            title="Select a class"
            description="Choose a class above to view and edit its weekly timetable."
          />
        )}

        {classId && teachingPeriods.length === 0 && (
          <StatePanel
            icon={<ScheduleOutlined />}
            title="No period slots defined yet"
            description="Set up the school's periods first in Period Slots, then come back here."
          />
        )}

        {/* GRID */}
        {classId && teachingPeriods.length > 0 && (
          <TableContainer
            sx={{
              width: "100%",
              overflowX: "auto",
              "&::-webkit-scrollbar": { width: 6, height: 6 },
              "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
            }}
          >
            <Table size="small" sx={{ width: "100%", minWidth: 880 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ ...TH_SX, width: 110 }}>PERIOD</TableCell>

                  {DAYS.map((d) => (
                    <TableCell key={d} align="center" sx={{ ...TH_SX, minWidth: 128 }}>
                      {DAY_LABELS[d].toUpperCase()}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>

              <TableBody>
                {teachingPeriods.map((p, index) => (
                  <TableRow
                    key={p._id}
                    sx={{
                      bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                      "&:last-child td": { borderBottom: 0 },
                    }}
                  >
                    <TableCell sx={{ ...TD_SX, verticalAlign: "middle" }}>
                      <Typography sx={{ fontSize: "13px", fontWeight: 600, color: "#111" }}>
                        P{p.periodNumber}
                      </Typography>

                      <Typography
                        sx={{ fontSize: "11px", color: THEME.muted, whiteSpace: "nowrap" }}
                      >
                        {p.startTime}-{p.endTime}
                      </Typography>
                    </TableCell>

                    {DAYS.map((day) => {
                      const entry = findEntry(day, p._id);

                      return (
                        <TableCell
                          key={day}
                          align="center"
                          sx={{ ...TD_SX, px: 0.75, verticalAlign: "middle" }}
                        >
                          {entry ? (
                            <Box
                              sx={{
                                position: "relative",
                                px: 0.75,
                                py: 0.5,
                                borderRadius: "6px",
                                border: "1px solid",
                                borderColor: entry.hasConflict
                                  ? THEME.warningBorder
                                  : THEME.divider,
                                bgcolor: entry.hasConflict
                                  ? THEME.warningSoft
                                  : THEME.primarySoft,
                                textAlign: "left",
                              }}
                            >
                              <Stack
                                direction="row"
                                alignItems="flex-start"
                                justifyContent="space-between"
                                spacing={0.5}
                              >
                                <Box sx={{ minWidth: 0 }}>
                                  <Stack direction="row" alignItems="center" spacing={0.4}>
                                    {entry.hasConflict && (
                                      <Warning
                                        sx={{ fontSize: "12px", color: THEME.warning }}
                                      />
                                    )}

                                    <Typography
                                      noWrap
                                      sx={{
                                        fontSize: "12px",
                                        fontWeight: 600,
                                        color: entry.hasConflict
                                          ? THEME.warning
                                          : THEME.primary,
                                      }}
                                    >
                                      {entry.subject}
                                    </Typography>
                                  </Stack>

                                  <Typography
                                    noWrap
                                    sx={{ fontSize: "11px", color: THEME.muted }}
                                  >
                                    {entry.teacher?.name || "--"}
                                  </Typography>
                                </Box>

                                <Tooltip title="Remove">
                                  <IconButton
                                    size="small"
                                    onClick={() => deleteEntry(entry._id)}
                                    sx={{
                                      p: 0.25,
                                      color: THEME.muted,
                                      "&:hover": {
                                        color: "error.main",
                                        bgcolor: "rgba(230,62,57,0.08)",
                                      },
                                    }}
                                  >
                                    <Delete sx={{ fontSize: "14px" }} />
                                  </IconButton>
                                </Tooltip>
                              </Stack>
                            </Box>
                          ) : (
                            <Button
                              size="small"
                              onClick={() => openCell(day, p._id)}
                              sx={{
                                height: 28,
                                minWidth: 64,
                                px: 1,
                                fontSize: "11.5px",
                                fontWeight: 500,
                                textTransform: "none",
                                borderRadius: "6px",
                                color: THEME.muted,
                                border: "1px dashed",
                                borderColor: THEME.divider,
                                "&:hover": {
                                  color: THEME.primary,
                                  borderColor: THEME.primary,
                                  bgcolor: THEME.primarySoft,
                                },
                              }}
                            >
                              <Add sx={{ fontSize: "14px", mr: 0.25 }} />
                              Add
                            </Button>
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* ADD ENTRY DIALOG */}
      <Dialog
        open={!!cellDialog}
        onClose={() => setCellDialog(null)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                Add Period
              </Typography>

              <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                {cellDialog ? DAY_LABELS[cellDialog.day] : ""}
                {selectedClass?.className ? ` · Class ${selectedClass.className}` : ""}
              </Typography>
            </Box>

            <IconButton size="small" onClick={() => setCellDialog(null)} sx={{ mt: -0.5 }}>
              <Close sx={{ fontSize: "18px" }} />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          <Stack spacing={2}>
            <Box>
              <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                Subject
              </Typography>

              {/* FIX: was a free-text TextField — any typo ("Math" vs
                  "Maths") produced a different string on different
                  timetable entries with no way to notice. Now constrained
                  to the real Subject catalog, same source Exam/Result use. */}
              <Select
                fullWidth
                size="small"
                displayEmpty
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                sx={{
                  fontSize: "13.5px",
                  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
                  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: THEME.primary,
                  },
                }}
              >
                <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                  Select subject
                </MenuItem>

                {subjects.map((s) => (
                  <MenuItem key={s._id} value={s.name} sx={{ fontSize: "13px" }}>
                    {s.name}
                  </MenuItem>
                ))}
              </Select>
            </Box>

            <Box>
              <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                Teacher
              </Typography>

              <Select
                fullWidth
                size="small"
                displayEmpty
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                sx={{
                  fontSize: "13.5px",
                  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
                  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: THEME.primary,
                  },
                }}
              >
                <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                  Select teacher
                </MenuItem>

                {/* FIX: `t` is a TeacherProfile — Timetable.teacher refs
                    User, so the value must be `t.user._id`, and the display
                    name lives on `t.user.name`, not directly on `t`. */}
                {teachers.map((t) => (
                  <MenuItem
                    key={t.user?._id || t._id}
                    value={t.user?._id || ""}
                    disabled={!t.user?._id}
                    sx={{ fontSize: "13px" }}
                  >
                    {t.user?.name || "Unknown"}
                  </MenuItem>
                ))}
              </Select>
            </Box>

            {conflictInfo && (
              <Alert severity="warning" sx={{ borderRadius: "6px", fontSize: "12px" }}>
                {conflictInfo.generic ? (
                  conflictInfo.generic
                ) : (
                  <>
                    Teacher already assigned to <b>{conflictInfo.class}</b> (
                    {conflictInfo.subject}) at this time.
                    <FormControlLabel
                      sx={{ display: "block", mt: 0.5, ml: 0 }}
                      control={
                        <Checkbox
                          size="small"
                          checked={allowOverride}
                          onChange={(e) => setAllowOverride(e.target.checked)}
                          sx={{
                            p: 0.5,
                            color: THEME.warning,
                            "&.Mui-checked": { color: THEME.warning },
                          }}
                        />
                      }
                      label={
                        <Typography sx={{ fontSize: "11.5px" }}>
                          Allow anyway (double-book this teacher)
                        </Typography>
                      }
                    />
                  </>
                )}
              </Alert>
            )}
          </Stack>
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={() => setCellDialog(null)}
            disabled={creating}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleSubmit}
            disabled={creating || !subject || !teacherId}
            sx={{ ...PRIMARY_BTN_SX, minWidth: 110 }}
          >
            {creating ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default function TimetablePage() {
  return (
    <AdminGuard>
      <TimetableContent />
    </AdminGuard>
  );
}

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

function SummaryCard({ icon, label, value, color, bg, active, onClick }) {
  return (
    <Paper
      elevation={0}
      onClick={onClick}
      sx={{
        ...CARD_SX,
        px: 1.25,
        py: 1,
        ...(onClick && { cursor: "pointer" }),
        borderColor: active ? THEME.primary : THEME.divider,
        bgcolor: active ? THEME.primarySoft : "#fff",
        transition: "border-color .15s ease, background-color .15s ease",
        ...(onClick && { "&:hover": { borderColor: THEME.primary } }),
      }}
    >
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
              color: active ? THEME.primary : THEME.muted,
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

function StatePanel({ icon, title, description, action }) {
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

      {action}
    </Stack>
  );
}