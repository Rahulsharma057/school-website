"use client";

import { useEffect, useMemo, useState } from "react";

import StudentAttendanceDownload from "@/components/website/student/StudentAttendanceDownload";

import {
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Search,
  Download,
  Refresh,
  FilterAltOff,
  Close,
  Groups,
  CheckCircle,
  Cancel,
  EventBusy,
  School,
  FilterAlt,
} from "@mui/icons-material";

import * as XLSX from "xlsx";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useStudentsByClass } from "@/hooks/useStudent";

import {
  useClassAttendance,
  useMarkAttendance,
  useUpdateAttendance,
} from "@/hooks/useAttendance";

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
  py: 0.75,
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

/* =========================================================
   CONSTANTS
========================================================= */

const STATUS = {
  ALL: "ALL",
  PRESENT: "PRESENT",
  ABSENT: "ABSENT",
  LEAVE: "LEAVE",
};

/* =========================================================
   HELPERS
========================================================= */

const formatDate = (date) => {
  if (!date) return "";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusText = (status) => {
  switch (status) {
    case STATUS.PRESENT:
      return "Present";

    case STATUS.ABSENT:
      return "Absent";

    case STATUS.LEAVE:
      return "Leave";

    default:
      return "-";
  }
};

/* =========================================================
   MAIN
========================================================= */

export default function AttendancePage() {
  /* ---- STATE ---- */

  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");

  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  const [statusMap, setStatusMap] = useState({});

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState(STATUS.ALL);

  /* ---- CLASSES ---- */

  const { data: classes = [], isLoading: classesLoading } = useClasses();

  /* ---- SELECTED CLASS / SECTIONS ----
     FIX: this page never had a working Section control at all —
     item.section (read below in the old dropdown label and in the
     Excel export) doesn't exist on Class at all, so it always rendered
     as blank. useStudentsByClass(classId) with no section param also
     meant a sectioned class's roster pooled every section's students
     together instead of letting the admin scope to one. */

  const selectedClass = useMemo(
    () => classes.find((item) => item._id === classId),
    [classes, classId],
  );

  const classHasSections = Boolean(selectedClass?.hasSections);

  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? classId : undefined,
  );

  const selectedSection = useMemo(
    () => sections.find((s) => s._id === sectionId),
    [sections, sectionId],
  );

  useEffect(() => {
    setSectionId("");
  }, [classId]);

  const sectionReady = !classHasSections || Boolean(sectionId);

  /* ---- STUDENTS ---- */

  const {
    data: studentsData,
    isLoading: studentsLoading,
    isFetching: studentsFetching,
  } = useStudentsByClass(
    classId,
    { section: sectionId || undefined },
    { enabled: Boolean(classId) && sectionReady },
  );

  const classStudents = Array.isArray(studentsData?.students)
    ? studentsData.students
    : [];

  /* ---- EXISTING ATTENDANCE ---- */

  const {
    data: existing,
    isLoading: attendanceLoading,
    isFetching: attendanceFetching,
    refetch,
  } = useClassAttendance(classId, date, sectionId, Boolean(classId) && sectionReady);

  /* ---- MUTATIONS ---- */

  const { mutate: markAttendance, isPending: marking } = useMarkAttendance();
  const { mutate: updateAttendance, isPending: updating } = useUpdateAttendance();

  /* ---- INITIALIZE STATUS ---- */

  useEffect(() => {
    if (!classStudents.length) {
      setStatusMap({});
      return;
    }

    const map = {};

    classStudents.forEach((student) => {
      const studentId = student?.user?._id;

      if (studentId) {
        map[studentId] = STATUS.PRESENT;
      }
    });

    if (existing?.records?.length) {
      existing.records.forEach((record) => {
        const studentId = record?.student?._id || record?.student;

        if (studentId) {
          map[studentId] = record.status;
        }
      });
    }

    setStatusMap(map);
  }, [classStudents, existing]);

  /* ---- STATUS CHANGE ---- */

  const handleStatusChange = (studentId, status) => {
    setStatusMap((previous) => ({
      ...previous,
      [studentId]: status,
    }));
  };

  /* ---- COUNTS ---- */

  const counts = useMemo(() => {
    const values = Object.values(statusMap);

    return {
      total: classStudents.length,
      present: values.filter((status) => status === STATUS.PRESENT).length,
      absent: values.filter((status) => status === STATUS.ABSENT).length,
      leave: values.filter((status) => status === STATUS.LEAVE).length,
    };
  }, [statusMap, classStudents]);

  /* ---- FILTER ---- */

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return classStudents.filter((student) => {
      const studentId = student?.user?._id;

      const name = student?.user?.name || "";
      const email = student?.user?.email || "";
      const roll = String(student?.rollNumber || "");

      const currentStatus = statusMap[studentId] || STATUS.PRESENT;

      const searchMatched =
        !query ||
        name.toLowerCase().includes(query) ||
        email.toLowerCase().includes(query) ||
        roll.toLowerCase().includes(query);

      const statusMatched =
        statusFilter === STATUS.ALL || currentStatus === statusFilter;

      return searchMatched && statusMatched;
    });
  }, [classStudents, search, statusFilter, statusMap]);

  /* ---- RESET ---- */

  const clearFilters = () => {
    setSearch("");
    setStatusFilter(STATUS.ALL);
  };

  /* ---- SUBMIT ---- */

  const handleSubmit = () => {
    if (!classId || !classStudents.length || !sectionReady) {
      return;
    }

    const records = classStudents.map((student) => {
      const studentId = student?.user?._id;

      return {
        student: studentId,
        status: statusMap[studentId] || STATUS.PRESENT,
      };
    });

    const payload = {
      classId,
      section: sectionId || undefined,
      date,
      records,
    };

    if (existing) {
      updateAttendance(payload, {
        onSuccess: () => {
          refetch();
        },
      });
    } else {
      markAttendance(payload, {
        onSuccess: () => {
          refetch();
        },
      });
    }
  };

  /* ---- EXCEL ---- */

  const downloadClassExcel = () => {
    if (!classStudents.length) return;

    const rows = classStudents.map((student, index) => {
      const studentId = student?.user?._id;

      return {
        "S.No": index + 1,
        "Roll No": student?.rollNumber || "",
        "Student Name": student?.user?.name || "",
        Email: student?.user?.email || "",
        Class: selectedClass?.className || "",
        Section: selectedSection?.name || "",
        Date: formatDate(date),
        Status: getStatusText(statusMap[studentId] || STATUS.PRESENT),
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);

    worksheet["!cols"] = [
      { wch: 8 },
      { wch: 14 },
      { wch: 25 },
      { wch: 32 },
      { wch: 18 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Attendance");

    const className = selectedClass?.className || "Class";

    XLSX.writeFile(workbook, `Attendance_${className}_${date}.xlsx`);
  };

  const downloadFilteredExcel = () => {
    if (!filteredStudents.length) return;

    const rows = filteredStudents.map((student, index) => {
      const studentId = student?.user?._id;

      return {
        "S.No": index + 1,
        "Roll No": student?.rollNumber || "",
        "Student Name": student?.user?.name || "",
        Email: student?.user?.email || "",
        Class: selectedClass?.className || "",
        Section: selectedSection?.name || "",
        Date: formatDate(date),
        Status: getStatusText(statusMap[studentId] || STATUS.PRESENT),
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);

    worksheet["!cols"] = [
      { wch: 8 },
      { wch: 14 },
      { wch: 25 },
      { wch: 32 },
      { wch: 18 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(workbook, worksheet, "Filtered Attendance");

    XLSX.writeFile(workbook, `Filtered_Attendance_${date}.xlsx`);
  };

  /* ---- LOADING ---- */

  const pageLoading = studentsLoading || attendanceLoading;

  const hasFilters = Boolean(search) || statusFilter !== STATUS.ALL;

  /* ---- RENDER ---- */

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* =================================================
          SUMMARY — cards hi status filter ka kaam karte hain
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
        <StatCard
          icon={<Groups />}
          label="Total"
          value={classId ? counts.total : "--"}
          color={THEME.info}
          bg={THEME.infoSoft}
          active={statusFilter === STATUS.ALL}
          onClick={() => setStatusFilter(STATUS.ALL)}
        />

        <StatCard
          icon={<CheckCircle />}
          label="Present"
          value={classId ? counts.present : "--"}
          color={THEME.success}
          bg={THEME.successSoft}
          active={statusFilter === STATUS.PRESENT}
          onClick={() => setStatusFilter(STATUS.PRESENT)}
        />

        <StatCard
          icon={<Cancel />}
          label="Absent"
          value={classId ? counts.absent : "--"}
          color={THEME.danger}
          bg={THEME.dangerSoft}
          active={statusFilter === STATUS.ABSENT}
          onClick={() => setStatusFilter(STATUS.ABSENT)}
        />

        <StatCard
          icon={<EventBusy />}
          label="Leave"
          value={classId ? counts.leave : "--"}
          color={THEME.warning}
          bg={THEME.warningSoft}
          active={statusFilter === STATUS.LEAVE}
          onClick={() => setStatusFilter(STATUS.LEAVE)}
        />
      </Box>

      {/* =================================================
          MAIN BOX
      ================================================= */}

      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2, display: "flex", flexDirection: "column" }}>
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
            onClick={clearFilters}
            disabled={!hasFilters}
            sx={{
              ...BTN_SX,
              minWidth: 96,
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
            }}
          >
            <FilterAltOff sx={ICON_SX} />
            Clear
          </Button>

          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={downloadFilteredExcel}
            disabled={!filteredStudents.length}
            sx={{
              ...BTN_SX,
              minWidth: 128,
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
            }}
          >
            <Download sx={ICON_SX} />
            Filtered ({filteredStudents.length})
          </Button>

          <Button
            size="small"
            variant="outlined"
            color="inherit"
            onClick={downloadClassExcel}
            disabled={!classStudents.length}
            sx={{
              ...BTN_SX,
              minWidth: 128,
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
            <Download sx={ICON_SX} />
            Export Excel
          </Button>
        </Stack>

        {/* ROW 2 — title + filters */}
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", lg: "center" }}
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
              Attendance
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {classId
                  ? `${selectedClass?.className || "Class"}${
                      selectedSection?.name ? ` / ${selectedSection.name}` : ""
                    }`
                  : "No class selected"}
              </Typography>

              <Dot />

              <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {formatDate(date)}
              </Typography>

              {classId && sectionReady && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {filteredStudents.length} shown
                  </Typography>
                </>
              )}

              {existing && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.success, fontWeight: 500 }}>
                    already marked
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
              onChange={(e) => setClassId(e.target.value)}
              disabled={classesLoading}
              renderValue={(v) =>
                v ? classes.find((c) => c._id === v)?.className : "Select class"
              }
              sx={{ ...selectSx, width: { xs: "100%", sm: 136 }, flexShrink: 0 }}
            >
              <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                Select class
              </MenuItem>

              {classes.map((item) => (
                <MenuItem key={item._id} value={item._id} sx={{ fontSize: "13px" }}>
                  {item.className}
                </MenuItem>
              ))}
            </Select>

            {/* SECTION — only for a class that actually has sections */}
            {classHasSections && (
              <Select
                displayEmpty
                size="small"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                disabled={sectionsLoading}
                renderValue={(v) =>
                  v
                    ? sections.find((s) => s._id === v)?.name
                    : sectionsLoading
                      ? "Loading..."
                      : "Select section"
                }
                sx={{ ...selectSx, width: { xs: "100%", sm: 128 }, flexShrink: 0 }}
              >
                <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                  {sectionsLoading ? "Loading..." : "Select section"}
                </MenuItem>

                {sections.map((s) => (
                  <MenuItem key={s._id} value={s._id} sx={{ fontSize: "13px" }}>
                    {s.name}
                  </MenuItem>
                ))}
              </Select>
            )}

            {/* DATE */}
            <TextField
              size="small"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ ...inputSx, width: { xs: "100%", sm: 142 }, flexShrink: 0 }}
            />

            {/* SEARCH */}
            <TextField
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, roll or email..."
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

            <Tooltip title="Refresh">
              <span>
                <IconButton
                  onClick={() => refetch()}
                  disabled={!classId || attendanceFetching || studentsFetching}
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
                  {attendanceFetching || studentsFetching ? (
                    <CircularProgress size={15} sx={{ color: THEME.primary }} />
                  ) : (
                    <Refresh sx={{ fontSize: "17px" }} />
                  )}
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        </Stack>

        {/* STATES */}

        {!classId && (
          <StatePanel
            icon={<School />}
            title="Select a class to get started"
            description="Choose a class (and section, if it has any) to load the student roster."
          />
        )}

        {classId && pageLoading && (
          <Stack alignItems="center" sx={{ py: 6 }}>
            <CircularProgress size={26} sx={{ color: THEME.primary }} />
          </Stack>
        )}

        {classId && !pageLoading && !sectionReady && (
          <StatePanel
            icon={<FilterAlt />}
            title="Select a section"
            description="This class has sections — pick one above to load its students."
          />
        )}

        {classId && !pageLoading && sectionReady && !filteredStudents.length && (
          <StatePanel
            icon={<Groups />}
            title="No students found"
            description={
              hasFilters
                ? "Try changing the search or status filter."
                : "There are no students in this class or section."
            }
          />
        )}

        {/* TABLE */}
        {classId && !pageLoading && sectionReady && filteredStudents.length > 0 && (
          <TableContainer
            sx={{
              width: "100%",
              overflowX: "auto",
              maxHeight: {
                xs: "calc(100vh - 320px)",
                md: "calc(100vh - 272px)",
              },
              minHeight: 260,
              "&::-webkit-scrollbar": { width: 6, height: 6 },
              "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
            }}
          >
            <Table
              stickyHeader
              size="small"
              sx={{ width: "100%", minWidth: 860, tableLayout: "auto" }}
            >
              <TableHead>
                <TableRow>
                  <TableCell align="center" sx={{ ...TH_SX, width: 56 }}>
                    S.NO.
                  </TableCell>
                  <TableCell sx={{ ...TH_SX, width: 96 }}>ROLL NO</TableCell>
                  <TableCell sx={{ ...TH_SX, minWidth: 170 }}>STUDENT</TableCell>
                  <TableCell sx={{ ...TH_SX, minWidth: 190 }}>EMAIL</TableCell>
                  <TableCell sx={{ ...TH_SX, width: 258 }}>ATTENDANCE</TableCell>
                  <TableCell
                    align="center"
                    sx={{
                      ...TH_SX,
                      width: 84,
                      position: "sticky",
                      right: 0,
                      zIndex: 4,
                    }}
                  >
                    ACTION
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {filteredStudents.map((student, index) => {
                  const studentId = student?.user?._id;

                  const currentStatus = statusMap[studentId] || STATUS.PRESENT;

                  const rowBg = index % 2 === 1 ? THEME.zebra : "#fff";

                  return (
                    <TableRow
                      key={studentId}
                      sx={{
                        bgcolor: rowBg,
                        "&:hover": { bgcolor: THEME.primarySoft },
                        "&:hover .sticky-action": { bgcolor: THEME.primarySoftHover },
                        "&:last-child td": { borderBottom: 0 },
                      }}
                    >
                      <TableCell align="center" sx={{ ...TD_SX, color: THEME.muted }}>
                        {index + 1}
                      </TableCell>

                      <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                        {student?.rollNumber || "--"}
                      </TableCell>

                      <TableCell sx={TD_SX}>
                        <Typography
                          noWrap
                          sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}
                        >
                          {student?.user?.name || "--"}
                        </Typography>
                      </TableCell>

                      <TableCell sx={TD_SX}>
                        <Typography noWrap sx={{ fontSize: "12.5px", color: THEME.muted }}>
                          {student?.user?.email || "--"}
                        </Typography>
                      </TableCell>

                      <TableCell sx={TD_SX}>
                        <RadioGroup
                          row
                          value={currentStatus}
                          onChange={(e) => handleStatusChange(studentId, e.target.value)}
                          sx={{ flexWrap: "nowrap", gap: 0.5 }}
                        >
                          <AttendanceRadio
                            value={STATUS.PRESENT}
                            label="Present"
                            tone="success"
                            selected={currentStatus === STATUS.PRESENT}
                          />

                          <AttendanceRadio
                            value={STATUS.ABSENT}
                            label="Absent"
                            tone="danger"
                            selected={currentStatus === STATUS.ABSENT}
                          />

                          <AttendanceRadio
                            value={STATUS.LEAVE}
                            label="Leave"
                            tone="warning"
                            selected={currentStatus === STATUS.LEAVE}
                          />
                        </RadioGroup>
                      </TableCell>

                      <TableCell
                        align="center"
                        className="sticky-action"
                        sx={{
                          ...TD_SX,
                          position: "sticky",
                          right: 0,
                          backgroundColor: rowBg,
                          zIndex: 2,
                          borderLeft: "1px solid",
                          borderLeftColor: THEME.divider,
                        }}
                      >
                        <StudentAttendanceDownload student={student} classId={classId} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        {/* SAVE BAR */}
        {classId && !pageLoading && sectionReady && classStudents.length > 0 && (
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
            <Stack direction="row" spacing={0.5} alignItems="center">
              <Tag
                label={`Present ${counts.present}`}
                bg={THEME.successSoft}
                color={THEME.success}
              />
              <Tag
                label={`Absent ${counts.absent}`}
                bg={THEME.dangerSoft}
                color={THEME.danger}
              />
              <Tag
                label={`Leave ${counts.leave}`}
                bg={THEME.warningSoft}
                color={THEME.warning}
              />
            </Stack>

            <Button
              variant="contained"
              color="inherit"
              onClick={handleSubmit}
              disabled={marking || updating || !sectionReady}
              sx={{
                ...BTN_SX,
                minWidth: 168,
                background: `${THEME.primary} !important`,
                color: "#fff",
                "&:hover": { background: `${THEME.primary} !important` },
                "&.Mui-disabled": {
                  background: `${THEME.disabledBg} !important`,
                  color: THEME.disabledText,
                },
              }}
            >
              {marking || updating ? (
                <>
                  <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
                  Saving...
                </>
              ) : existing ? (
                "Update Attendance"
              ) : (
                "Mark Attendance"
              )}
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

function Tag({ label, bg, color }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        height: "21px",
        px: 1,
        borderRadius: "10px",
        bgcolor: bg,
        color,
        fontSize: "11px",
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </Box>
  );
}

/* Stat card = status filter bhi. Active card purple border pe aa jata hai. */

function StatCard({ icon, label, value, color, bg, active, onClick }) {
  return (
    <Paper
      elevation={0}
      onClick={onClick}
      sx={{
        ...CARD_SX,
        px: 1.25,
        py: 1,
        cursor: "pointer",
        borderColor: active ? THEME.primary : THEME.divider,
        bgcolor: active ? THEME.primarySoft : "#fff",
        transition: "border-color .15s ease, background-color .15s ease",
        "&:hover": { borderColor: THEME.primary },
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
   ATTENDANCE RADIO
========================================================= */

function AttendanceRadio({ value, label, tone, selected }) {
  const styles = {
    success: { bg: THEME.successSoft, border: THEME.successBorder, text: THEME.success },
    danger: { bg: THEME.dangerSoft, border: THEME.dangerBorder, text: THEME.danger },
    warning: { bg: THEME.warningSoft, border: THEME.warningBorder, text: THEME.warning },
  };

  const style = styles[tone];

  return (
    <FormControlLabel
      value={value}
      control={<Radio size="small" sx={{ p: 0.35, display: "none" }} />}
      label={
        <Box
          sx={{
            height: 26,
            minWidth: 70,
            px: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "6px",
            border: "1px solid",
            borderColor: selected ? style.border : THEME.divider,
            bgcolor: selected ? style.bg : "#fff",
            color: selected ? style.text : THEME.muted,
            fontSize: "11.5px",
            fontWeight: selected ? 600 : 500,
            cursor: "pointer",
            transition: "all .15s ease",
            whiteSpace: "nowrap",
            "&:hover": { bgcolor: style.bg, borderColor: style.border },
          }}
        >
          {label}
        </Box>
      }
      sx={{ m: 0, "& .MuiFormControlLabel-label": { lineHeight: 1 } }}
    />
  );
}