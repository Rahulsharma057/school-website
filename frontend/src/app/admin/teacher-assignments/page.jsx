"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  FormHelperText,
  IconButton,
  InputAdornment,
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
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  Add,
  AssignmentTurnedInOutlined,
  CheckCircleOutline,
  Close,
  DeleteOutline,
  EditOutlined,
  Search,
  SubjectOutlined,
  FilterAlt,
} from "@mui/icons-material";

import { useClasses } from "@/hooks/useClasses";
import { usePrograms } from "@/hooks/useProgram";
import { useSectionsByClass } from "@/hooks/useSections";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";

import {
  useAssignTeacher,
  useAllAssignments,
  useRemoveAssignment,
  useUpdateAssignment,
} from "@/hooks/useTeacherAssignments";

import { useAllTeachers } from "@/hooks/useTeacher";
import { useSubjects } from "@/hooks/useSubject";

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


// A shared, stable empty array — using a fresh `[]` as a destructuring
// default creates a NEW reference every render, which is dangerous
// anywhere that value then feeds a useEffect/useMemo dependency array
// (see admin/promotions/page.jsx's "Maximum update depth exceeded" fix).
// academicSessions below feeds exactly that kind of effect.
const EMPTY_ARRAY = [];

const PAGE_SIZE_OPTIONS = [25, 50, 100];

export default function TeacherAssignmentsPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  /* ---- DATA ---- */

  const { data: teacherResponse = [], isLoading: teachersLoading } = useAllTeachers();
  const { data: classes = [], isLoading: classesLoading } = useClasses();
  const { data: programs = [], isLoading: programsLoading } = usePrograms();
  const { data: subjects = [] } = useSubjects();

  // NEW — academic sessions. Backend requires academicSessionId on
  // every assignment (school AND college), so this was a hard
  // dependency that was previously missing entirely from this page.
  const { data: academicSessions = EMPTY_ARRAY, isLoading: sessionsLoading } =
    useAcademicSessions();

  const {
    data: assignments = [],
    isLoading: assignmentsLoading,
    isFetching: assignmentsFetching,
  } = useAllAssignments();

  /* ---- MUTATIONS ---- */

  const { mutate: assignTeacher, isPending: isAssigning } = useAssignTeacher();
  const { mutate: updateAssignment, isPending: isUpdating } = useUpdateAssignment();
  const { mutate: removeAssignment, isPending: isRemoving } = useRemoveAssignment();

  /* ---- TEACHERS NORMALIZATION ---- */

  const teachers = useMemo(() => {
    if (Array.isArray(teacherResponse)) return teacherResponse;
    if (Array.isArray(teacherResponse?.data)) return teacherResponse.data;
    if (Array.isArray(teacherResponse?.teachers)) return teacherResponse.teachers;
    if (Array.isArray(teacherResponse?.users)) return teacherResponse.users;
    return [];
  }, [teacherResponse]);

  /* ---- FORM ----
     NEW fields: sectionId, academicSessionId — both required by
     the backend but previously absent from this form entirely. */

  const emptyForm = {
    teacherId: "",
    institutionType: "SCHOOL",
    classId: "",
    sectionId: "",
    academicSessionId: "",
    programId: "",
    semester: "",
    subject: "",
    isClassTeacher: false,
  };

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  /* ---- DIALOG ---- */

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState(null);

  /* ---- SEARCH / FILTER ---- */

  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  /* ---- SELECTED CLASS — drives whether the Section field shows ---- */

  const selectedClass = useMemo(
    () => classes.find((item) => item._id === form.classId) || null,
    [classes, form.classId],
  );

  const classHasSections = Boolean(selectedClass?.hasSections);

  // Only fetch sections for the class actually selected, and only
  // when that class uses sections at all — avoids a pointless request
  // for non-sectioned classes.
  const { data: classSections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? form.classId : undefined,
  );

  // Default the academic session to the currently-active one the
  // first time the dialog opens with nothing selected yet, so the
  // admin isn't forced to manually pick it every single time.
  useEffect(() => {
    if (!dialogOpen || form.academicSessionId || !academicSessions.length) return;

    const active = academicSessions.find((s) => s.isActive);
    if (active) {
      setForm((prev) => ({ ...prev, academicSessionId: active._id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialogOpen, academicSessions]);

  /* ---- HELPERS ---- */

  const getTeacherName = (teacher) =>
    teacher?.name || teacher?.user?.name || "Unknown Teacher";
  const getTeacherEmail = (teacher) => teacher?.email || teacher?.user?.email || "";
  const getTeacherId = (teacher) => teacher?.user?._id || teacher?._id || "";

  // FIX: `classData.section` never existed on the new Class model
  // (Class only has `className` + `hasSections` now — actual sections
  // live in the separate Section collection). This just shows the
  // class name; section (if any) is shown separately in the
  // assignment target label below.
  const getClassName = (classData) => {
    if (!classData) return "Unknown Class";
    return classData.className;
  };

  const getAssignmentTargetLabel = (assignment) => {
    if (assignment.class) {
      const className = getClassName(assignment.class);
      return assignment.section?.name ? `${className} - ${assignment.section.name}` : className;
    }
    if (assignment.program)
      return `${assignment.program.name} — Sem ${assignment.semester || "-"}`;
    return "Unknown";
  };

  const getSessionLabel = (session) =>
    session?.displayName || session?.code || session?.name || "Untitled Session";

  /* ---- OPEN CREATE / EDIT ---- */

  const handleOpenCreate = () => {
    setEditingAssignment(null);
    setForm(emptyForm);
    setErrors({});
    setDialogOpen(true);
  };

  const handleOpenEdit = (assignment) => {
    setEditingAssignment(assignment);

    const isCollege = Boolean(assignment.program);

    setForm({
      teacherId: assignment.teacher?._id || "",
      institutionType: isCollege ? "COLLEGE" : "SCHOOL",
      classId: assignment.class?._id || "",
      sectionId: assignment.section?._id || "",
      academicSessionId: assignment.academicSession?._id || "",
      programId: assignment.program?._id || "",
      semester: assignment.semester ?? "",
      subject: assignment.subject || "",
      isClassTeacher: Boolean(assignment.isClassTeacher),
    });

    setErrors({});
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    if (isAssigning || isUpdating) return;
    setDialogOpen(false);
    setEditingAssignment(null);
    setForm(emptyForm);
    setErrors({});
  };

  /* ---- CHANGE ---- */

  const handleChange = (field) => (event) => {
    const value = field === "isClassTeacher" ? event.target.checked : event.target.value;

    setForm((prev) => {
      const next = { ...prev, [field]: value };

      // institutionType switch hone par doosri type ke fields clear kar do
      if (field === "institutionType") {
        next.classId = "";
        next.sectionId = "";
        next.programId = "";
        next.semester = "";
        next.isClassTeacher = false;
      }

      // NEW — class switch hone par purani class ka section selection
      // stale ho jaata hai (belongs to a different class), clear it.
      if (field === "classId") {
        next.sectionId = "";
      }

      return next;
    });

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  /* ---- VALIDATION ---- */

  const validateForm = () => {
    const newErrors = {};

    if (!form.teacherId) newErrors.teacherId = "Please select a teacher";

    // NEW — academicSessionId required for both institution types,
    // matching the backend's mandatory check on both paths.
    if (!form.academicSessionId)
      newErrors.academicSessionId = "Please select an academic session";

    if (form.institutionType === "SCHOOL") {
      if (!form.classId) newErrors.classId = "Please select a class";

      // NEW — section required ONLY when the selected class actually
      // has sections enabled (mirrors backend's validateSchoolAssignment).
      if (form.classId && classHasSections && !form.sectionId) {
        newErrors.sectionId = "Please select a section";
      }

      if (!form.isClassTeacher && !form.subject.trim())
        newErrors.subject = "Subject is required";
    } else {
      if (!form.programId) newErrors.programId = "Please select a program";
      if (!form.semester) newErrors.semester = "Please select a semester";
      if (!form.subject.trim()) newErrors.subject = "Subject is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /* ---- SUBMIT ---- */

  const handleSubmit = () => {
    if (!validateForm()) return;

    const payload =
      form.institutionType === "SCHOOL"
        ? {
            teacherId: form.teacherId,
            classId: form.classId,
            // NEW — only include sectionId when the class actually
            // uses sections; sending one for a non-sectioned class
            // is explicitly rejected by the backend.
            ...(classHasSections ? { sectionId: form.sectionId } : {}),
            academicSessionId: form.academicSessionId,
            subject: form.subject.trim(),
            isClassTeacher: Boolean(form.isClassTeacher),
          }
        : {
            teacherId: form.teacherId,
            programId: form.programId,
            academicSessionId: form.academicSessionId,
            semester: Number(form.semester),
            subject: form.subject.trim(),
          };

    if (editingAssignment) {
      updateAssignment(
        { id: editingAssignment._id, data: payload },
        { onSuccess: () => handleCloseDialog() },
      );
      return;
    }

    assignTeacher(payload, { onSuccess: () => handleCloseDialog() });
  };

  /* ---- REMOVE ---- */

  const handleRemove = (id) => {
    if (!id || isRemoving) return;
    const confirmed = window.confirm(
      "Are you sure you want to remove this teacher assignment?",
    );
    if (!confirmed) return;
    removeAssignment(id);
  };

  /* ---- FILTERED ASSIGNMENTS ---- */

  const filteredAssignments = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return assignments.filter((assignment) => {
      const teacherName = assignment.teacher?.name?.toLowerCase() || "";
      const teacherEmail = assignment.teacher?.email?.toLowerCase() || "";
      const className = assignment.class?.className?.toLowerCase() || "";
      // FIX: was reading `assignment.class?.section` — sections live
      // on the assignment itself now (`assignment.section`), not
      // nested under class.
      const sectionName = assignment.section?.name?.toLowerCase() || "";
      const programName = assignment.program?.name?.toLowerCase() || "";
      const subject = assignment.subject?.toLowerCase() || "";

      const matchesSearch =
        !searchValue ||
        teacherName.includes(searchValue) ||
        teacherEmail.includes(searchValue) ||
        className.includes(searchValue) ||
        sectionName.includes(searchValue) ||
        programName.includes(searchValue) ||
        subject.includes(searchValue);

      const matchesClass = !classFilter || assignment.class?._id === classFilter;

      const matchesType =
        typeFilter === "ALL" ||
        (typeFilter === "CLASS_TEACHER" && assignment.isClassTeacher) ||
        (typeFilter === "SUBJECT_TEACHER" && !assignment.isClassTeacher);

      return matchesSearch && matchesClass && matchesType;
    });
  }, [assignments, search, classFilter, typeFilter]);

  /* ---- COUNTS + PAGINATION ---- */

  const classTeacherCount = assignments.filter((item) => item.isClassTeacher).length;
  const subjectTeacherCount = assignments.length - classTeacherCount;

  const pageLoading = teachersLoading || classesLoading || programsLoading || sessionsLoading;

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  useEffect(() => {
    setPage(0);
  }, [search, classFilter, typeFilter, assignments.length]);

  const pagedAssignments = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredAssignments.slice(start, start + rowsPerPage);
  }, [filteredAssignments, page, rowsPerPage]);

  const hasFilters = Boolean(search) || Boolean(classFilter) || typeFilter !== "ALL";

  /* ---- UI ---- */

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* SUMMARY */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))" },
          gap: 1,
          mb: 1.25,
        }}
      >
        <SummaryCard
          icon={<AssignmentTurnedInOutlined />}
          label="Assignments"
          value={assignments.length}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<CheckCircleOutline />}
          label="Class teachers"
          value={classTeacherCount}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<SubjectOutlined />}
          label="Subject teachers"
          value={subjectTeacherCount}
          color={THEME.primary}
          bg={THEME.primarySoft}
        />
      </Box>

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + filters + Assign button, sab ek line me */}
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", lg: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
            >
              Teacher Assignments
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {filteredAssignments.length} of {assignments.length} records
              </Typography>

              {hasFilters && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.primary, fontWeight: 500 }}>
                    filtered
                  </Typography>
                </>
              )}

              {assignmentsFetching && !assignmentsLoading && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    updating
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
            <FilterAlt
              sx={{ fontSize: "16px", color: THEME.muted, display: { xs: "none", sm: "block" } }}
            />

            <TextField
              size="small"
              placeholder="Search teacher, class or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ ...inputSx, width: { xs: "100%", sm: 240 }, flexShrink: 0 }}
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

            <Select
              displayEmpty
              size="small"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              renderValue={(v) =>
                v ? getClassName(classes.find((c) => c._id === v)) : "All classes"
              }
              sx={{ ...selectSx, width: { xs: "100%", sm: 142 }, flexShrink: 0 }}
            >
              <MenuItem value="" sx={{ fontSize: "13px" }}>
                All classes
              </MenuItem>

              {classes.map((item) => (
                <MenuItem key={item._id} value={item._id} sx={{ fontSize: "13px" }}>
                  {getClassName(item)}
                </MenuItem>
              ))}
            </Select>

            <Select
              size="small"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              sx={{ ...selectSx, width: { xs: "100%", sm: 160 }, flexShrink: 0 }}
            >
              <MenuItem value="ALL" sx={{ fontSize: "13px" }}>
                All types
              </MenuItem>
              <MenuItem value="CLASS_TEACHER" sx={{ fontSize: "13px" }}>
                Class teachers
              </MenuItem>
              <MenuItem value="SUBJECT_TEACHER" sx={{ fontSize: "13px" }}>
                Subject teachers
              </MenuItem>
            </Select>

            <Button
              size="small"
              variant="contained"
              color="inherit"
              onClick={handleOpenCreate}
              sx={{ ...PRIMARY_BTN_SX, minWidth: 148, flexShrink: 0 }}
            >
              <Add sx={ICON_SX} />
              Assign Teacher
            </Button>
          </Stack>
        </Stack>

        {/* STATES */}

        {assignmentsLoading && (
          <Stack alignItems="center" sx={{ py: 6 }}>
            <CircularProgress size={26} sx={{ color: THEME.primary }} />
          </Stack>
        )}

        {!assignmentsLoading && filteredAssignments.length === 0 && (
          <StatePanel
            icon={<AssignmentTurnedInOutlined />}
            title="No assignments found"
            description="Try changing your filters, or assign a new teacher."
            action={
              <Button
                size="small"
                variant="outlined"
                color="inherit"
                onClick={handleOpenCreate}
                sx={{ ...GHOST_BTN_SX, mt: 1, minWidth: 148 }}
              >
                <Add sx={ICON_SX} />
                Assign Teacher
              </Button>
            }
          />
        )}

        {/* TABLE */}
        {!assignmentsLoading && filteredAssignments.length > 0 && (
          <>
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
                    <TableCell sx={{ ...TH_SX, minWidth: 200 }}>TEACHER</TableCell>
                    <TableCell sx={{ ...TH_SX, minWidth: 150 }}>CLASS / PROGRAM</TableCell>
                    <TableCell sx={{ ...TH_SX, minWidth: 140 }}>SESSION</TableCell>
                    <TableCell sx={{ ...TH_SX, minWidth: 120 }}>SUBJECT</TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 140 }}>
                      TYPE
                    </TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 100 }}>
                      ACTION
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {pagedAssignments.map((assignment, index) => {
                    const teacherName = assignment.teacher?.name || "Unknown Teacher";
                    const teacherEmail = assignment.teacher?.email || "";

                    return (
                      <TableRow
                        key={assignment._id}
                        sx={{
                          bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                          "&:hover": { bgcolor: THEME.primarySoft },
                          "&:last-child td": { borderBottom: 0 },
                        }}
                      >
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
                              {teacherName.charAt(0).toUpperCase()}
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
                                {teacherName}
                              </Typography>

                              {teacherEmail && (
                                <Typography
                                  noWrap
                                  sx={{ fontSize: "11px", color: THEME.muted, lineHeight: 1.3 }}
                                >
                                  {teacherEmail}
                                </Typography>
                              )}
                            </Box>
                          </Stack>
                        </TableCell>

                        <TableCell sx={{ ...TD_SX, fontWeight: 500 }}>
                          {getAssignmentTargetLabel(assignment)}
                        </TableCell>

                        <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                          {getSessionLabel(assignment.academicSession)}
                        </TableCell>

                        <TableCell
                          sx={{
                            ...TD_SX,
                            color: assignment.subject ? "#111" : THEME.muted,
                          }}
                        >
                          {assignment.subject || "--"}
                        </TableCell>

                        <TableCell align="center" sx={TD_SX}>
                          <Tag
                            label={assignment.isClassTeacher ? "Class teacher" : "Subject"}
                            bg={assignment.isClassTeacher ? THEME.successSoft : "#f1f2f4"}
                            color={assignment.isClassTeacher ? THEME.success : "#4b5563"}
                          />
                        </TableCell>

                        <TableCell align="center" sx={TD_SX}>
                          <Stack direction="row" spacing={0.5} justifyContent="center">
                            <Tooltip title="Edit assignment">
                              <span>
                                <IconButton
                                  size="small"
                                  onClick={() => handleOpenEdit(assignment)}
                                  sx={{
                                    color: THEME.primary,
                                    "&:hover": { bgcolor: THEME.primarySoft },
                                  }}
                                >
                                  <EditOutlined sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>

                            <Tooltip title="Remove assignment">
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={isRemoving}
                                  onClick={() => handleRemove(assignment._id)}
                                  sx={{
                                    color: "error.main",
                                    "&:hover": { bgcolor: "rgba(230,62,57,0.08)" },
                                  }}
                                >
                                  <DeleteOutline sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={filteredAssignments.length}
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

      {/* ASSIGN / EDIT DIALOG */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        fullWidth
        maxWidth="sm"
        fullScreen={isMobile}
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                {editingAssignment ? "Edit Assignment" : "Assign Teacher"}
              </Typography>

              <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                {editingAssignment
                  ? "Update teacher assignment details"
                  : "Create a new teacher assignment"}
              </Typography>
            </Box>

            <IconButton
              size="small"
              onClick={handleCloseDialog}
              disabled={isAssigning || isUpdating}
              sx={{ mt: -0.5 }}
            >
              <Close sx={{ fontSize: "18px" }} />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          {pageLoading ? (
            <Stack alignItems="center" sx={{ py: 5 }}>
              <CircularProgress size={26} sx={{ color: THEME.primary }} />
            </Stack>
          ) : (
            <Stack spacing={2}>
              {/* TEACHER */}
              <FormControl fullWidth size="small" error={Boolean(errors.teacherId)}>
                <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                  Teacher
                </Typography>

                <Select
                  displayEmpty
                  value={form.teacherId}
                  onChange={handleChange("teacherId")}
                  MenuProps={{ PaperProps: { sx: { maxHeight: 320 } } }}
                  sx={{ fontSize: "13.5px" }}
                >
                  <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                    Select teacher
                  </MenuItem>

                  {teachers.map((teacher) => {
                    const teacherId = getTeacherId(teacher);
                    if (!teacherId) return null;
                    const name = getTeacherName(teacher);
                    const email = getTeacherEmail(teacher);

                    return (
                      <MenuItem key={teacherId} value={teacherId} sx={{ fontSize: "13px" }}>
                        {name}
                        {email ? ` · ${email}` : ""}
                      </MenuItem>
                    );
                  })}
                </Select>

                {errors.teacherId && (
                  <FormHelperText sx={{ fontSize: "11.5px", ml: 0 }}>
                    {errors.teacherId}
                  </FormHelperText>
                )}
              </FormControl>

              {/* NEW — ACADEMIC SESSION, required for both SCHOOL and
                  COLLEGE assignments by the backend. */}
              <FormControl fullWidth size="small" error={Boolean(errors.academicSessionId)}>
                <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                  Academic session
                </Typography>

                <Select
                  displayEmpty
                  value={form.academicSessionId}
                  onChange={handleChange("academicSessionId")}
                  sx={{ fontSize: "13.5px" }}
                >
                  <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                    Select academic session
                  </MenuItem>

                  {academicSessions.map((session) => (
                    <MenuItem key={session._id} value={session._id} sx={{ fontSize: "13px" }}>
                      {getSessionLabel(session)}
                      {session.isActive ? " (Active)" : ""}
                    </MenuItem>
                  ))}
                </Select>

                {errors.academicSessionId && (
                  <FormHelperText sx={{ fontSize: "11.5px", ml: 0 }}>
                    {errors.academicSessionId}
                  </FormHelperText>
                )}
              </FormControl>

              {/* INSTITUTION TYPE */}
              <FormControl fullWidth size="small">
                <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                  Institution type
                </Typography>

                <Select
                  value={form.institutionType}
                  onChange={handleChange("institutionType")}
                  sx={{ fontSize: "13.5px" }}
                >
                  <MenuItem value="SCHOOL" sx={{ fontSize: "13px" }}>
                    School
                  </MenuItem>
                  <MenuItem value="COLLEGE" sx={{ fontSize: "13px" }}>
                    College
                  </MenuItem>
                </Select>
              </FormControl>

              {/* SCHOOL: CLASS + SECTION */}
              {form.institutionType === "SCHOOL" && (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <FormControl fullWidth size="small" error={Boolean(errors.classId)}>
                    <Typography
                      sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}
                    >
                      Class
                    </Typography>

                    <Select
                      displayEmpty
                      value={form.classId}
                      onChange={handleChange("classId")}
                      sx={{ fontSize: "13.5px" }}
                    >
                      <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                        Select class
                      </MenuItem>

                      {classes.map((item) => (
                        <MenuItem key={item._id} value={item._id} sx={{ fontSize: "13px" }}>
                          {getClassName(item)}
                          {item.hasSections ? " (has sections)" : ""}
                        </MenuItem>
                      ))}
                    </Select>

                    {errors.classId && (
                      <FormHelperText sx={{ fontSize: "11.5px", ml: 0 }}>
                        {errors.classId}
                      </FormHelperText>
                    )}
                  </FormControl>

                  {/* NEW — SECTION, only shown/required when the
                      selected class actually has sections enabled. A
                      non-sectioned class simply skips this field —
                      matching the backend's rule exactly. */}
                  {form.classId && classHasSections && (
                    <FormControl fullWidth size="small" error={Boolean(errors.sectionId)}>
                      <Typography
                        sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}
                      >
                        Section
                      </Typography>

                      <Select
                        displayEmpty
                        value={form.sectionId}
                        onChange={handleChange("sectionId")}
                        disabled={sectionsLoading}
                        sx={{ fontSize: "13.5px" }}
                      >
                        <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                          {sectionsLoading ? "Loading sections..." : "Select section"}
                        </MenuItem>

                        {classSections.map((section) => (
                          <MenuItem
                            key={section._id}
                            value={section._id}
                            sx={{ fontSize: "13px" }}
                          >
                            {section.name}
                          </MenuItem>
                        ))}
                      </Select>

                      {errors.sectionId && (
                        <FormHelperText sx={{ fontSize: "11.5px", ml: 0 }}>
                          {errors.sectionId}
                        </FormHelperText>
                      )}
                    </FormControl>
                  )}
                </Stack>
              )}

              {form.institutionType === "SCHOOL" && form.classId && !classHasSections && (
                <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: -1 }}>
                  This class doesn&apos;t use sections — the assignment applies to the whole
                  class.
                </Typography>
              )}

              {/* COLLEGE: PROGRAM + SEMESTER */}
              {form.institutionType === "COLLEGE" && (
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <FormControl fullWidth size="small" error={Boolean(errors.programId)}>
                    <Typography
                      sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}
                    >
                      Program
                    </Typography>

                    <Select
                      displayEmpty
                      value={form.programId}
                      onChange={handleChange("programId")}
                      sx={{ fontSize: "13.5px" }}
                    >
                      <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                        Select program
                      </MenuItem>

                      {programs.map((program) => (
                        <MenuItem key={program._id} value={program._id} sx={{ fontSize: "13px" }}>
                          {program.name} {program.code ? `(${program.code})` : ""}
                        </MenuItem>
                      ))}
                    </Select>

                    {errors.programId && (
                      <FormHelperText sx={{ fontSize: "11.5px", ml: 0 }}>
                        {errors.programId}
                      </FormHelperText>
                    )}
                  </FormControl>

                  <FormControl fullWidth size="small" error={Boolean(errors.semester)}>
                    <Typography
                      sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}
                    >
                      Semester
                    </Typography>

                    <Select
                      displayEmpty
                      value={form.semester}
                      onChange={handleChange("semester")}
                      sx={{ fontSize: "13.5px" }}
                    >
                      <MenuItem value="" disabled sx={{ fontSize: "13px" }}>
                        Select semester
                      </MenuItem>

                      {Array.from(
                        {
                          length:
                            programs.find((p) => p._id === form.programId)?.totalSemesters || 8,
                        },
                        (_, i) => i + 1,
                      ).map((sem) => (
                        <MenuItem key={sem} value={sem} sx={{ fontSize: "13px" }}>
                          Semester {sem}
                        </MenuItem>
                      ))}
                    </Select>

                    {errors.semester && (
                      <FormHelperText sx={{ fontSize: "11.5px", ml: 0 }}>
                        {errors.semester}
                      </FormHelperText>
                    )}
                  </FormControl>
                </Stack>
              )}

              {/* SUBJECT */}
              {/* FIX: was a free-text TextField — an admin could type
                  "Math", "Maths", "MATHS" across different assignments
                  for the same real subject, which then couldn't be
                  matched/grouped against anything (Exam/Result both
                  reference the real Subject catalog by id). Constrained
                  to that same catalog now, same as Timetable's subject
                  field. */}
              <FormControl fullWidth size="small" error={Boolean(errors.subject)}>
                <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                  Subject
                </Typography>

                <Select
                  displayEmpty
                  value={form.subject}
                  onChange={handleChange("subject")}
                  sx={{ fontSize: "13.5px" }}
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

                <FormHelperText sx={{ fontSize: "11.5px", ml: 0 }}>
                  {errors.subject ||
                    (form.institutionType === "SCHOOL" && form.isClassTeacher
                      ? "Optional for class teacher"
                      : "Required")}
                </FormHelperText>
              </FormControl>

              {/* CLASS TEACHER — sirf SCHOOL ke liye */}
              {form.institutionType === "SCHOOL" && (
                <Box
                  sx={{
                    border: "1px solid",
                    borderColor: form.isClassTeacher ? THEME.primary : THEME.divider,
                    borderRadius: "6px",
                    px: 1.5,
                    py: 0.75,
                    bgcolor: form.isClassTeacher ? THEME.primarySoft : "#fff",
                  }}
                >
                  <FormControlLabel
                    sx={{ m: 0, alignItems: "flex-start" }}
                    control={
                      <Checkbox
                        size="small"
                        checked={form.isClassTeacher}
                        onChange={handleChange("isClassTeacher")}
                        sx={{
                          p: 0.5,
                          color: THEME.muted,
                          "&.Mui-checked": { color: THEME.primary },
                        }}
                      />
                    }
                    label={
                      <Box sx={{ pt: 0.3 }}>
                        <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
                          Make class teacher
                        </Typography>

                        <Typography sx={{ fontSize: "11px", color: THEME.muted }}>
                          {classHasSections
                            ? "This teacher will become the in-charge of this section."
                            : "This teacher will become the in-charge of this class."}
                        </Typography>
                      </Box>
                    }
                  />
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={handleCloseDialog}
            disabled={isAssigning || isUpdating}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleSubmit}
            disabled={isAssigning || isUpdating || pageLoading}
            sx={{ ...PRIMARY_BTN_SX, minWidth: 160 }}
          >
            {isAssigning || isUpdating ? (
              <CircularProgress size={14} color="inherit" sx={{ mr: 0.75 }} />
            ) : editingAssignment ? (
              <CheckCircleOutline sx={ICON_SX} />
            ) : (
              <AssignmentTurnedInOutlined sx={ICON_SX} />
            )}
            {isAssigning
              ? "Assigning..."
              : isUpdating
                ? "Updating..."
                : editingAssignment
                  ? "Update Assignment"
                  : "Assign Teacher"}
          </Button>
        </DialogActions>
      </Dialog>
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