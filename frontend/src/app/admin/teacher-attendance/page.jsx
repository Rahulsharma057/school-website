"use client";

import { useEffect, useMemo, useState, useCallback } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  CheckCircle,
  EventBusy,
  HourglassBottom,
  PersonOff,
  Refresh,
  Save,
  Search,
  RestartAlt,
  Close,
  Groups,
} from "@mui/icons-material";

import { useAllTeachers } from "@/hooks/useTeacher";
import {
  useMarkTeacherAttendance,
  useTeacherAttendanceForDate,
} from "@/hooks/useTeacherAttendance";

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


/* =========================================================
   CONSTANTS — single source of truth (no duplication)
========================================================= */

const STATUS_CONFIG = [
  {
    value: "PRESENT",
    label: "Present",
    color: THEME.success,
    bg: THEME.successSoft,
    border: THEME.successBorder,
    icon: CheckCircle,
  },
  {
    value: "ABSENT",
    label: "Absent",
    color: THEME.danger,
    bg: THEME.dangerSoft,
    border: THEME.dangerBorder,
    icon: PersonOff,
  },
  {
    value: "HALF_DAY",
    label: "Half Day",
    color: THEME.warning,
    bg: THEME.warningSoft,
    border: THEME.warningBorder,
    icon: HourglassBottom,
  },
  {
    value: "LEAVE",
    label: "Leave",
    color: THEME.primary,
    bg: THEME.primarySoft,
    border: THEME.primary,
    icon: EventBusy,
  },
];

const DEFAULT_STATUS = "PRESENT";

/* =========================================================
   HELPERS
========================================================= */

const getToday = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
};

const formatDate = (date) =>
  date
    ? new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

// `/teachers` returns TeacherProfile docs — t._id is the PROFILE id, but
// TeacherAttendance.teacher references User, so t.user._id must win.
const getTeacherId = (t) => t?.user?._id || t?._id || "";
const getTeacherName = (t) => t?.name || t?.user?.name || t?.fullName || "Unknown Teacher";
const getTeacherEmail = (t) => t?.email || t?.user?.email || "";

const normalizeTeachers = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.teachers)) return res.teachers;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.teachers)) return res.data.teachers;
  if (Array.isArray(res?.results)) return res.results;
  return [];
};

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function TeacherAttendancePage() {
  const {
    data: teachersResponse,
    isLoading: teachersLoading,
    isFetching: teachersFetching,
    isError: teachersError,
    refetch: refetchTeachers,
  } = useAllTeachers();

  const { mutate: markAttendance, isPending } = useMarkTeacherAttendance();

  const teachers = useMemo(() => normalizeTeachers(teachersResponse), [teachersResponse]);

  const [date, setDate] = useState(getToday);
  const [statusMap, setStatusMap] = useState({});
  const [search, setSearch] = useState("");

  // Tells us: (a) is this date a holiday/weekly-off at all, and (b)
  // what each teacher's REAL saved status already is for this date —
  // previously the page had no idea and just reset every teacher to
  // PRESENT whenever the teacher list changed, so going back to a
  // past date silently hid any HALF_DAY/LEAVE/ABSENT that was actually
  // recorded (and risked overwriting it with PRESENT on save).
  const { data: dateData, isFetching: dateDataLoading } = useTeacherAttendanceForDate(date);
  const isDayDisabled = Boolean(dateData?.isHoliday || dateData?.isWeekend);

  useEffect(() => {
    if (!teachers.length) return setStatusMap({});

    const recordByTeacher = new Map(
      (dateData?.records || []).map((r) => [r.teacher, r.status]),
    );

    const map = {};
    teachers.forEach((t) => {
      const id = getTeacherId(t);
      if (id) map[id] = recordByTeacher.get(id) || DEFAULT_STATUS;
    });
    setStatusMap(map);
  }, [teachers, dateData]);

  const handleStatusChange = useCallback((teacherId, status) => {
    if (!status) return; // ignore deselect clicks on ToggleButtonGroup
    setStatusMap((prev) => ({ ...prev, [teacherId]: status }));
  }, []);

  const markAllPresent = useCallback(() => {
    const map = {};
    teachers.forEach((t) => {
      const id = getTeacherId(t);
      if (id) map[id] = DEFAULT_STATUS;
    });
    setStatusMap(map);
  }, [teachers]);

  const resetAttendance = useCallback(() => {
    markAllPresent();
    setSearch("");
  }, [markAllPresent]);

  const counts = useMemo(() => {
    const values = Object.values(statusMap);
    const base = { total: teachers.length };
    STATUS_CONFIG.forEach((s) => {
      base[s.value] = values.filter((v) => v === s.value).length;
    });
    return base;
  }, [teachers, statusMap]);

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) => {
      const name = getTeacherName(t).toLowerCase();
      const email = getTeacherEmail(t).toLowerCase();
      return name.includes(q) || email.includes(q);
    });
  }, [teachers, search]);

  const handleSubmit = useCallback(() => {
    if (!date || !teachers.length || isDayDisabled) return;

    const records = teachers
      .map((t) => {
        const id = getTeacherId(t);
        if (!id) return null;
        return { teacher: id, status: statusMap[id] || DEFAULT_STATUS };
      })
      .filter(Boolean);

    if (!records.length) return;
    markAttendance({ date, records });
  }, [date, teachers, statusMap, markAttendance, isDayDisabled]);

  /* ---- LOADING SKELETON ---- */

  if (teachersLoading) {
    return (
      <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
        <Paper elevation={0} sx={{ ...CARD_SX, p: 2 }}>
          <Stack spacing={1}>
            <Skeleton variant="rounded" height={32} />
            <Skeleton variant="rounded" height={32} />
            <Skeleton variant="rounded" height={240} />
          </Stack>
        </Paper>
      </Box>
    );
  }

  const holidayLabel = dateData?.isHoliday
    ? `is a holiday${dateData.holidayTitle ? ` (${dateData.holidayTitle})` : ""}`
    : "is a weekly off day";

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* SUMMARY */}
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
          icon={<Groups />}
          label="Teachers"
          value={counts.total}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<CheckCircle />}
          label="Present"
          value={counts.PRESENT}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<PersonOff />}
          label="Absent"
          value={counts.ABSENT}
          color={THEME.danger}
          bg={THEME.dangerSoft}
        />

        <SummaryCard
          icon={<EventBusy />}
          label="Leave / Half"
          value={counts.LEAVE + counts.HALF_DAY}
          color={THEME.warning}
          bg={THEME.warningSoft}
        />
      </Box>

      {/* MAIN BOX */}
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
            onClick={resetAttendance}
            sx={{ ...GHOST_BTN_SX, minWidth: 92 }}
          >
            <RestartAlt sx={ICON_SX} />
            Reset
          </Button>

          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={markAllPresent}
            disabled={isDayDisabled}
            sx={{
              ...BTN_SX,
              minWidth: 160,
              color: THEME.success,
              borderColor: THEME.successBorder,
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
            <CheckCircle sx={ICON_SX} />
            Mark All Present
          </Button>

          <Button
            size="small"
            variant="contained"
            color="inherit"
            onClick={handleSubmit}
            disabled={isPending || !teachers.length || isDayDisabled || dateDataLoading}
            sx={{ ...PRIMARY_BTN_SX, minWidth: 156 }}
          >
            {isPending ? (
              <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
            ) : (
              <Save sx={ICON_SX} />
            )}
            {isPending ? "Saving..." : "Save Attendance"}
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
              Teacher Attendance
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {formatDate(date)}
              </Typography>

              <Dot />

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {filteredTeachers.length} shown
              </Typography>

              {isDayDisabled && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.warning, fontWeight: 500 }}>
                    {dateData?.isHoliday ? "holiday" : "weekly off"}
                  </Typography>
                </>
              )}
            </Stack>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={0.75}
            sx={{ flexShrink: 0 }}
          >
            <TextField
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              sx={{ ...inputSx, width: { xs: "100%", sm: 220 }, flexShrink: 0 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start" sx={{ mr: 0.5 }}>
                    <Search sx={{ fontSize: "16px", color: THEME.muted }} />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearch("")} sx={{ p: 0.25 }}>
                      <Close sx={{ fontSize: "15px" }} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />

            <TextField
              size="small"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ ...inputSx, width: { xs: "100%", sm: 142 }, flexShrink: 0 }}
            />

            <Tooltip title="Refresh">
              <span>
                <IconButton
                  onClick={() => refetchTeachers()}
                  disabled={teachersFetching}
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
                  {teachersFetching ? (
                    <CircularProgress size={15} sx={{ color: THEME.primary }} />
                  ) : (
                    <Refresh sx={{ fontSize: "17px" }} />
                  )}
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Stack>

        {/* ALERTS */}

        {teachersError && (
          <Box sx={{ p: 2, borderBottom: "1px solid", borderColor: THEME.divider }}>
            <Alert
              severity="error"
              sx={{ borderRadius: "6px", fontSize: "12.5px" }}
              action={
                <Button color="inherit" size="small" onClick={() => refetchTeachers()}>
                  Retry
                </Button>
              }
            >
              Unable to load teachers. Please try again.
            </Alert>
          </Box>
        )}

        {isDayDisabled && (
          <Box
            sx={{
              px: 2,
              py: 1.25,
              borderBottom: "1px solid",
              borderColor: THEME.divider,
              bgcolor: THEME.warningSoft,
            }}
          >
            <Typography sx={{ fontSize: "12px", color: THEME.warning }}>
              {formatDate(date)} {holidayLabel} — attendance is not required and cannot be
              marked for this date.
            </Typography>
          </Box>
        )}

        {/* TABLE */}
        {!filteredTeachers.length ? (
          <StatePanel
            icon={<Groups />}
            title="No teachers found"
            description="Try changing your search."
          />
        ) : (
          <TableContainer
            sx={{
              width: "100%",
              overflowX: "auto",
              maxHeight: { xs: "calc(100vh - 320px)", md: "calc(100vh - 272px)" },
              minHeight: 260,
              "&::-webkit-scrollbar": { width: 6, height: 6 },
              "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
            }}
          >
            <Table stickyHeader size="small" sx={{ width: "100%", minWidth: 760 }}>
              <TableHead>
                <TableRow>
                  <TableCell align="center" sx={{ ...TH_SX, width: 56 }}>
                    S.NO.
                  </TableCell>
                  <TableCell sx={{ ...TH_SX, minWidth: 220 }}>TEACHER</TableCell>
                  <TableCell sx={{ ...TH_SX, width: 420 }}>ATTENDANCE STATUS</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredTeachers.map((teacher, index) => {
                  const teacherId = getTeacherId(teacher);
                  if (!teacherId) return null;

                  return (
                    <TableRow
                      key={teacherId}
                      sx={{
                        bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                        "&:hover": { bgcolor: THEME.primarySoft },
                        "&:last-child td": { borderBottom: 0 },
                      }}
                    >
                      <TableCell align="center" sx={{ ...TD_SX, color: THEME.muted }}>
                        {index + 1}
                      </TableCell>

                      <TableCell sx={TD_SX}>
                        <Stack direction="row" alignItems="center" spacing={1}>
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
                            {getTeacherName(teacher).charAt(0).toUpperCase()}
                          </Box>

                          <Box sx={{ minWidth: 0 }}>
                            <Typography
                              noWrap
                              sx={{
                                fontSize: "13px",
                                fontWeight: 500,
                                color: "#111",
                                lineHeight: 1.3,
                              }}
                            >
                              {getTeacherName(teacher)}
                            </Typography>

                            <Typography
                              noWrap
                              sx={{ fontSize: "11px", color: THEME.muted, lineHeight: 1.3 }}
                            >
                              {getTeacherEmail(teacher) || "--"}
                            </Typography>
                          </Box>
                        </Stack>
                      </TableCell>

                      <TableCell sx={TD_SX}>
                        <StatusToggle
                          value={statusMap[teacherId] || DEFAULT_STATUS}
                          disabled={isDayDisabled}
                          onChange={(status) => handleStatusChange(teacherId, status)}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* SAVE FOOTER */}
        {teachers.length > 0 && (
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            flexWrap="wrap"
            rowGap={0.75}
            sx={{
              px: 2,
              py: 1,
              borderTop: "1px solid",
              borderColor: THEME.divider,
              bgcolor: "#fcfcfd",
              position: "sticky",
              bottom: 0,
              zIndex: 5,
            }}
          >
            <Stack direction="row" spacing={0.5} alignItems="center" flexWrap="wrap" rowGap={0.5}>
              {STATUS_CONFIG.map((s) => (
                <Tag
                  key={s.value}
                  label={`${s.label} ${counts[s.value]}`}
                  bg={s.bg}
                  color={s.color}
                />
              ))}
            </Stack>

            <Button
              variant="contained"
              color="inherit"
              onClick={handleSubmit}
              disabled={isPending || !teachers.length || isDayDisabled || dateDataLoading}
              sx={{ ...PRIMARY_BTN_SX, minWidth: 156 }}
            >
              {isPending ? (
                <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
              ) : (
                <Save sx={ICON_SX} />
              )}
              {isPending ? "Saving..." : "Save Attendance"}
            </Button>
          </Stack>
        )}
      </Paper>
    </Box>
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


/* =========================================================
   STATUS TOGGLE
========================================================= */

function StatusToggle({ value, onChange, disabled }) {
  return (
    <ToggleButtonGroup
      value={value}
      exclusive
      size="small"
      disabled={disabled}
      onChange={(_, v) => onChange(v)}
      sx={{ flexWrap: "wrap", gap: 0.5 }}
    >
      {STATUS_CONFIG.map((s) => {
        const Icon = s.icon;
        const active = value === s.value;

        return (
          <ToggleButton
            key={s.value}
            value={s.value}
            sx={{
              px: 1,
              py: 0,
              height: 26,
              minWidth: 86,
              border: "1px solid !important",
              borderColor: `${active ? s.border : THEME.divider} !important`,
              borderRadius: "6px !important",
              textTransform: "none",
              fontWeight: active ? 600 : 500,
              fontSize: "11.5px",
              color: active ? s.color : THEME.muted,
              backgroundColor: active ? s.bg : "#fff",
              "&.Mui-selected": {
                backgroundColor: s.bg,
                color: s.color,
                "&:hover": { backgroundColor: s.bg },
              },
              "&:hover": { backgroundColor: s.bg, borderColor: `${s.border} !important` },
            }}
          >
            <Icon sx={{ fontSize: 14, mr: 0.5 }} />
            {s.label}
          </ToggleButton>
        );
      })}
    </ToggleButtonGroup>
  );
}