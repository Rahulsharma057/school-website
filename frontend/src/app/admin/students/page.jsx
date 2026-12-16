"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  Box,
  Button,
  Typography,
  TextField,
  MenuItem,
  Paper,
  Grid,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  InputAdornment,
  Avatar,
  Divider,
  Stack,
  FormControl,
  InputLabel,
  Select,
  CircularProgress,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Tooltip,
  Tabs,
  Tab,
  useMediaQuery,
  useTheme,
  Card,
  CardContent,
  CardActions,
  Collapse,
  Badge,
  Pagination,
  Menu,
  ToggleButtonGroup,
  ToggleButton,
  LinearProgress,
} from "@mui/material";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import EmailIcon from "@mui/icons-material/Email";
import LockIcon from "@mui/icons-material/Lock";
import LocationCityIcon from "@mui/icons-material/LocationCity";
import CakeIcon from "@mui/icons-material/Cake";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ClassIcon from "@mui/icons-material/Class";
import GroupsIcon from "@mui/icons-material/Groups";
import SchoolIcon from "@mui/icons-material/School";
import PhoneIcon from "@mui/icons-material/Phone";
import FamilyRestroomIcon from "@mui/icons-material/FamilyRestroom";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import GppMaybeOutlinedIcon from "@mui/icons-material/GppMaybeOutlined";
import PersonRemoveOutlinedIcon from "@mui/icons-material/PersonRemoveOutlined";
import PersonAddAlt1OutlinedIcon from "@mui/icons-material/PersonAddAlt1Outlined";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import AssignmentLateOutlinedIcon from "@mui/icons-material/AssignmentLateOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import DropletIcon from "@mui/icons-material/Bloodtype";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import api from "@/services/api";
import {
  useCreateStudent,
  useStudents,
  useStudentsByProgram,
  useUpdateStudentByAdmin,
  useDeleteStudent,
  useUploadStudentAadhar,
  useUploadStudentDocument,
  useDeleteStudentDocument,
  useDownloadStudentProfile,
  useImportStudents,
  useExportStudents,
  useStudentStatistics,
  useStudentsMissingDocument,
  useStudentsMissingAadhar,
  useLeftStudents,
  useMarkStudentLeft,
  useReactivateStudent,
  useVerifyStudent,
  useUnverifyStudent,
  useStudentById,
} from "@/hooks/useStudent";
import { downloadFile, isImageUrl } from "@/utils/downloadFile";
import ProfileViewDialog from "@/components/admin/profile/ProfileViewDialog";

// ============================================================
// DESIGN TOKENS
// ------------------------------------------------------------
// Enterprise dashboard direction: neutral structure (white
// surfaces, hairline borders, muted slate text) carries the
// layout, and color is reserved for signals only — status
// chips, the active tab indicator, primary actions. A single
// purple identity now runs through avatars, tab indicators and
// primary buttons across the whole institution; School and
// College are told apart by a lighter/deeper shade of the same
// hue rather than two different brand colors, so the product
// reads as one unified platform instead of two skins glued
// together.
// ============================================================

const BRAND = {
  school: {
    main: "#6d28d9",
    soft: "#f5f3ff",
    gradient: "linear-gradient(135deg,#6d28d9,#8b5cf6)",
  },
  college: {
    main: "#5b21b6",
    soft: "#f3ecfe",
    gradient: "linear-gradient(135deg,#5b21b6,#7c3aed)",
  },
};

const INK = {
  900: "#0f172a",
  700: "#334155",
  500: "#64748b",
  400: "#94a3b8",
  border: "#e6e9f0",
  surface: "#ffffff",
  canvas: "#f6f7fb",
  subtle: "#fafbfc",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const AADHAR_REGEX = /^\d{12}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const DOCUMENT_TYPES = [
  { value: "BIRTH_CERTIFICATE", label: "Birth Certificate" },
  { value: "TRANSFER_CERTIFICATE", label: "Transfer Certificate" },
  { value: "MARKSHEET", label: "Marksheet" },
  { value: "CASTE_CERTIFICATE", label: "Caste Certificate" },
  { value: "MEDICAL_CERTIFICATE", label: "Medical Certificate" },
  { value: "OTHER", label: "Other" },
];

const REQUIRED_DOCUMENT_TYPES = DOCUMENT_TYPES.filter(
  (d) => d.value !== "OTHER",
);

const DOCUMENT_TYPE_LABELS = DOCUMENT_TYPES.reduce((acc, item) => {
  acc[item.value] = item.label;
  return acc;
}, {});

const AVATAR_COLORS = [
  "#6d28d9",
  "#7c3aed",
  "#8b5cf6",
  "#5b21b6",
  "#a855f7",
  "#4c1d95",
];

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("") || "?";

const avatarColor = (name = "") => {
  const code = name?.trim()?.charCodeAt(0);
  const index = Number.isFinite(code) ? code % AVATAR_COLORS.length : 0;
  return AVATAR_COLORS[index];
};

function safeFileName(name, suffix) {
  return `${(name || "student").replace(/[^a-z0-9]/gi, "_")}_${suffix}`;
}

function toDateInput(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

const inputSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 2,
    backgroundColor: "#fff",
    fontSize: 13,
  },
  "& .MuiInputLabel-root": {
    fontSize: 13,
  },
};

const primaryButtonSx = {
  borderRadius: 2,
  textTransform: "none",
  fontWeight: 700,
  letterSpacing: ".01em",
  boxShadow: "none",
  transition: "box-shadow .15s ease, transform .15s ease",
  "&:hover": {
    boxShadow: "0 6px 16px rgba(15,23,42,.14)",
    transform: "translateY(-1px)",
  },
};

function PROFILE_STATUS_META(status) {
  switch (status) {
    case "VERIFIED":
      return { label: "Verified", color: "success", icon: VerifiedOutlinedIcon };
    case "REJECTED":
      return { label: "Rejected", color: "error", icon: GppMaybeOutlinedIcon };
    case "SUBMITTED":
      return { label: "Submitted", color: "info", icon: FactCheckOutlinedIcon };
    default:
      return { label: "Pending", color: "warning", icon: GppMaybeOutlinedIcon };
  }
}

// ============================================================
// PROGRAMS — fetches /programs directly the same way
// studentService talks to the API. Update PROGRAMS_ENDPOINT if
// your Program routes live elsewhere.
// ============================================================

const PROGRAMS_ENDPOINT = "/programs";

function usePrograms() {
  return useQuery({
    queryKey: ["programs", "list"],
    queryFn: async () => {
      const res = await api.get(PROGRAMS_ENDPOINT, {
        params: { status: "ACTIVE", limit: 100 },
      });
      const payload = res?.data?.data ?? res?.data ?? [];
      return Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.programs)
          ? payload.programs
          : [];
    },
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    retry: 1,
  });
}

// ============================================================
// PREVIEW ITEM
// ============================================================

function PreviewItem({ url, title, downloadName }) {
  const [downloading, setDownloading] = useState(false);
  const isImage = isImageUrl(url);

  const handleDownload = async () => {
    try {
      setDownloading(true);
      await downloadFile(url, downloadName);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Box
      sx={{
        borderRadius: 2.5,
        border: `1px solid ${INK.border}`,
        overflow: "hidden",
        bgcolor: "#fff",
        transition: "all .2s ease",
        "&:hover": {
          borderColor: "#c7d2fe",
          boxShadow: "0 10px 24px rgba(15,23,42,.08)",
          transform: "translateY(-2px)",
        },
      }}
    >
      <Box
        onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
        sx={{
          height: { xs: 105, sm: 125 },
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          bgcolor: "#f4f5fb",
          backgroundImage: isImage ? `url(${url})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {!isImage && (
          <Box
            sx={{
              width: 55,
              height: 55,
              borderRadius: 2,
              bgcolor: "#eef2ff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PictureAsPdfOutlinedIcon sx={{ fontSize: 32, color: "#6d28d9" }} />
          </Box>
        )}
      </Box>

      <Box sx={{ p: 1.25 }}>
        <Typography
          sx={{ fontSize: 12, fontWeight: 700, color: INK[900], mb: 1 }}
          noWrap
        >
          {title}
        </Typography>

        <Stack direction="row" spacing={0.75}>
          <Button
            size="small"
            fullWidth
            variant="outlined"
            onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
            sx={{ textTransform: "none", fontSize: 11.5, borderRadius: 1.5 }}
          >
            View
          </Button>

          <Button
            size="small"
            fullWidth
            variant="contained"
            onClick={handleDownload}
            disabled={downloading}
            startIcon={
              downloading ? (
                <CircularProgress size={12} color="inherit" />
              ) : (
                <DownloadOutlinedIcon sx={{ fontSize: 14 }} />
              )
            }
            sx={{ textTransform: "none", fontSize: 11.5, borderRadius: 1.5, boxShadow: "none" }}
          >
            {downloading ? "..." : "Save"}
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}

// ============================================================
// SECTION SHELL — shared white card used inside dialogs so
// every form section reads consistently.
// ============================================================

function SectionShell({ title, subtitle, children }) {
  return (
    <Box
      sx={{
        p: { xs: 1.5, sm: 2 },
        bgcolor: "#fff",
        borderRadius: 2.5,
        border: `1px solid ${INK.border}`,
      }}
    >
      <Box sx={{ mb: 1.25 }}>
        <Typography sx={{ fontSize: 12.5, fontWeight: 800, color: INK[900], letterSpacing: ".01em" }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography sx={{ fontSize: 11, color: INK[400], mt: 0.25 }}>{subtitle}</Typography>
        )}
      </Box>
      {children}
    </Box>
  );
}

// ============================================================
// CREATE STUDENT DIALOG
// ============================================================

const EMPTY_CREATE_FORM = {
  institutionType: "SCHOOL",
  name: "",
  email: "",
  phone: "",
  password: "",
  classId: "",
  sectionId: "",
  programId: "",
  currentSemester: "",
  rollNumber: "",
  academicSessionId: "",
  city: "",
  dateOfBirth: "",
  parentName: "",
  parentEmail: "",
  parentPhone: "",
  parentPassword: "",
};

function validateCreateForm(form, { classHasSections } = {}) {
  const errors = {};

  if (!form.name.trim()) errors.name = "Name is required";

  if (!form.academicSessionId) {
    errors.academicSessionId = "Select an academic session";
  }

  if (!form.email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(form.email.trim())) {
    errors.email = "Enter a valid email";
  }

  if (form.phone && !PHONE_REGEX.test(form.phone.trim())) {
    errors.phone = "Enter a valid 10-digit mobile number";
  }

  if (!form.password) {
    errors.password = "Password is required";
  } else if (form.password.length < 6) {
    errors.password = "Minimum 6 characters";
  }

  if (form.institutionType === "SCHOOL") {
    if (!form.classId) {
      errors.classId = "Select a class";
    } else if (classHasSections && !form.sectionId) {
      errors.sectionId = "Select a section";
    }
  }

  if (form.institutionType === "COLLEGE") {
    if (!form.programId) errors.programId = "Select a program";

    if (!form.currentSemester || Number(form.currentSemester) < 1) {
      errors.currentSemester = "Enter a valid semester";
    }

    if (!form.rollNumber.trim()) {
      errors.rollNumber = "Roll number is required for college students";
    }
  }

  if (form.dateOfBirth) {
    const dob = new Date(form.dateOfBirth);
    if (dob > new Date()) {
      errors.dateOfBirth = "Date of birth cannot be in the future";
    }
  }

  const parentTouched =
    form.parentName || form.parentEmail || form.parentPhone || form.parentPassword;

  if (parentTouched) {
    if (!form.parentName.trim()) {
      errors.parentName = "Required to create a parent login";
    }

    if (!form.parentEmail.trim()) {
      errors.parentEmail = "Required to create a parent login";
    } else if (!EMAIL_REGEX.test(form.parentEmail.trim())) {
      errors.parentEmail = "Enter a valid email";
    }
  }

  if (form.parentPhone && !PHONE_REGEX.test(form.parentPhone.trim())) {
    errors.parentPhone = "Enter a valid 10-digit mobile number";
  }

  return errors;
}

function CreateStudentDialog({ open, onClose, classes, programs }) {
  const { mutate: createStudent, isPending } = useCreateStudent();
  const [form, setForm] = useState(EMPTY_CREATE_FORM);
  const [errors, setErrors] = useState({});

  const { data: academicSessions = [], isLoading: sessionsLoading } = useAcademicSessions();

  const selectedClass = classes.find((c) => c._id === form.classId) || null;
  const classHasSections = Boolean(selectedClass?.hasSections);

  const { data: classSections = [], isLoading: sectionsLoading } = useSectionsByClass(
    form.institutionType === "SCHOOL" && classHasSections ? form.classId : undefined,
  );

  useEffect(() => {
    if (open) {
      setForm(EMPTY_CREATE_FORM);
      setErrors({});
    }
  }, [open]);

  // Default to the currently-active session once sessions load, the
  // same pattern Teacher Assignment/Promotions already use — only
  // fills it in if nothing's selected yet, so it never overwrites a
  // choice the admin already made.
  useEffect(() => {
    if (!open || form.academicSessionId || !academicSessions.length) return;

    const active = academicSessions.find((s) => s.isActive);

    if (active) {
      setForm((prev) => ({ ...prev, academicSessionId: active._id }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, academicSessions]);

  // Changing Class must reset ONLY the section — never the rest of the
  // form (name/email/phone/DOB/parent details etc. all stay put).
  useEffect(() => {
    setForm((prev) => (prev.sectionId ? { ...prev, sectionId: "" } : prev));
  }, [form.classId]);

  const handleClose = () => {
    setForm(EMPTY_CREATE_FORM);
    setErrors({});
    onClose();
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleTypeChange = (_, value) => {
    if (!value) return;
    setForm((prev) => ({
      ...prev,
      institutionType: value,
      classId: "",
      sectionId: "",
      programId: "",
      currentSemester: "",
      rollNumber: "",
    }));
    setErrors({});
  };

  const selectedProgram = programs.find((p) => p._id === form.programId);

  const handleSubmit = () => {
    const validationErrors = validateCreateForm(form, { classHasSections });

    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    createStudent(
      {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        password: form.password,

        institutionType: form.institutionType,

        classId: form.institutionType === "SCHOOL" ? form.classId : undefined,

        section:
          form.institutionType === "SCHOOL" && classHasSections
            ? form.sectionId
            : undefined,

        programId:
          form.institutionType === "COLLEGE" ? form.programId : undefined,

        currentSemester:
          form.institutionType === "COLLEGE"
            ? Number(form.currentSemester)
            : undefined,

        rollNumber:
          form.institutionType === "COLLEGE"
            ? form.rollNumber.trim()
            : undefined,

        academicSession: form.academicSessionId,

        address: { city: form.city.trim() },
        dateOfBirth: form.dateOfBirth || undefined,

        parentName: form.parentName.trim() || undefined,
        parentEmail: form.parentEmail.trim() || undefined,
        parentPhone: form.parentPhone.trim() || undefined,
        parentPassword: form.parentPassword || undefined,
      },
      {
        onSuccess: (response) => {
          const enrollment = response?.data?.data?.enrollment;

          if (enrollment) {
            toast.info(
              `Admission No. ${enrollment.admissionNumber} · Roll No. ${enrollment.rollNumber} · Enrollment No. ${enrollment.enrollmentNumber}`,
              { autoClose: 8000 },
            );
          }

          handleClose();
        },
      },
    );
  };

  const accent = BRAND[form.institutionType === "COLLEGE" ? "college" : "school"];

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      fullWidth
      maxWidth="sm"
      fullScreen={typeof window !== "undefined" && window.innerWidth < 600}
      PaperProps={{ sx: { borderRadius: { xs: 0, sm: 3 }, overflow: "hidden" } }}
    >
      <DialogTitle
        sx={{
          px: { xs: 2, sm: 3 },
          py: 1.25,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: `1px solid ${INK.border}`,
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              bgcolor: accent.soft,
              color: accent.main,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PersonAddIcon />
          </Box>
          <Box>
            <Typography sx={{ fontSize: 17, fontWeight: 800 }}>
              Create Student
            </Typography>
            <Typography sx={{ fontSize: 11.5, color: INK[400] }}>
              Add student and optional guardian account
            </Typography>
          </Box>
        </Stack>

        <IconButton onClick={handleClose}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
        <ToggleButtonGroup
          exclusive
          fullWidth
          value={form.institutionType}
          onChange={handleTypeChange}
          sx={{ mb: 1.5 }}
        >
          <ToggleButton
            value="SCHOOL"
            sx={{
              textTransform: "none",
              fontWeight: 700,
              fontSize: 12.5,
              "&.Mui-selected": {
                bgcolor: BRAND.school.soft,
                color: BRAND.school.main,
              },
            }}
          >
            <SchoolIcon sx={{ fontSize: 17, mr: 0.75 }} /> School
          </ToggleButton>
          <ToggleButton
            value="COLLEGE"
            sx={{
              textTransform: "none",
              fontWeight: 700,
              fontSize: 12.5,
              "&.Mui-selected": {
                bgcolor: BRAND.college.soft,
                color: BRAND.college.main,
              },
            }}
          >
            <AutoStoriesOutlinedIcon sx={{ fontSize: 17, mr: 0.75 }} /> College
          </ToggleButton>
        </ToggleButtonGroup>

        <Box
          sx={{
            p: 1.5,
            mb: 1.25,
            borderRadius: 2,
            bgcolor: INK.subtle,
            border: `1px solid ${INK.border}`,
          }}
        >
          <Typography sx={{ fontSize: 12, fontWeight: 800, color: INK[700], mb: 0.5 }}>
            Student Information
          </Typography>
          <Typography sx={{ fontSize: 11.5, color: INK[400] }}>
            Basic login and admission details.
          </Typography>
        </Box>

        <Grid container spacing={1}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              label="Full Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              error={!!errors.name}
              helperText={errors.name}
              sx={inputSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PersonAddIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              error={!!errors.email}
              helperText={errors.email}
              sx={inputSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Mobile Number"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="9876543210"
              error={!!errors.phone}
              helperText={errors.phone || "Optional"}
              sx={inputSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              type="password"
              label="Password"
              name="password"
              value={form.password}
              onChange={handleChange}
              error={!!errors.password}
              helperText={errors.password || "Minimum 6 characters"}
              sx={inputSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LockIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          {form.institutionType === "SCHOOL" ? (
            <>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Class"
                  name="classId"
                  value={form.classId}
                  onChange={handleChange}
                  error={!!errors.classId}
                  helperText={errors.classId}
                  sx={inputSx}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <ClassIcon fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                  }}
                >
                  <MenuItem value="" disabled>
                    Select Class
                  </MenuItem>
                  {classes.map((c) => (
                    <MenuItem key={c._id} value={c._id}>
                      {c.className}
                      {c.hasSections ? " (has sections)" : ""}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Section"
                  name="sectionId"
                  value={form.sectionId}
                  onChange={handleChange}
                  disabled={!form.classId || !classHasSections || sectionsLoading}
                  error={!!errors.sectionId}
                  helperText={
                    errors.sectionId ||
                    (!form.classId
                      ? "Select a class first"
                      : !classHasSections
                        ? "This class doesn't use sections"
                        : sectionsLoading
                          ? "Loading sections..."
                          : "")
                  }
                  sx={inputSx}
                >
                  <MenuItem value="" disabled>
                    {sectionsLoading ? "Loading sections..." : "Select Section"}
                  </MenuItem>
                  {classSections.map((section) => (
                    <MenuItem key={section._id} value={section._id}>
                      {section.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </>
          ) : (
            <>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  select
                  label="Program"
                  name="programId"
                  value={form.programId}
                  onChange={handleChange}
                  error={!!errors.programId}
                  helperText={errors.programId}
                  sx={inputSx}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <AutoStoriesOutlinedIcon fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                  }}
                >
                  <MenuItem value="" disabled>
                    Select Program
                  </MenuItem>
                  {programs.map((p) => (
                    <MenuItem key={p._id} value={p._id}>
                      {p.name} ({p.code})
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={6} sm={3}>
                <TextField
                  fullWidth
                  type="number"
                  label="Semester"
                  name="currentSemester"
                  value={form.currentSemester}
                  onChange={handleChange}
                  error={!!errors.currentSemester}
                  helperText={
                    errors.currentSemester ||
                    (selectedProgram
                      ? `Max ${selectedProgram.totalSemesters}`
                      : "")
                  }
                  inputProps={{ min: 1, max: selectedProgram?.totalSemesters || 12 }}
                  sx={inputSx}
                />
              </Grid>

              <Grid item xs={6} sm={3}>
                <TextField
                  fullWidth
                  label="Roll No."
                  name="rollNumber"
                  value={form.rollNumber}
                  onChange={handleChange}
                  error={!!errors.rollNumber}
                  helperText={errors.rollNumber}
                  sx={inputSx}
                />
              </Grid>
            </>
          )}

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              select
              label="Academic Session"
              name="academicSessionId"
              value={form.academicSessionId}
              onChange={handleChange}
              disabled={sessionsLoading}
              error={!!errors.academicSessionId}
              helperText={
                errors.academicSessionId ||
                (sessionsLoading
                  ? "Loading sessions..."
                  : !academicSessions.length
                    ? "No academic sessions exist yet — create one first"
                    : "")
              }
              sx={inputSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <CalendarMonthOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            >
              <MenuItem value="" disabled>
                Select Academic Session
              </MenuItem>
              {academicSessions.map((session) => (
                <MenuItem key={session._id} value={session._id}>
                  {session.displayName || session.code || session.name}
                  {session.isActive ? " (Active)" : ""}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              type="date"
              label="Date of Birth"
              name="dateOfBirth"
              InputLabelProps={{ shrink: true }}
              value={form.dateOfBirth}
              onChange={handleChange}
              error={!!errors.dateOfBirth}
              helperText={errors.dateOfBirth}
              sx={inputSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <CakeIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={12}>
            <TextField
              fullWidth
              label="City"
              name="city"
              value={form.city}
              onChange={handleChange}
              sx={inputSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <LocationCityIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={12}>
            <Divider sx={{ my: 0.5 }} />
          </Grid>

          <Grid item xs={12}>
            <Stack direction="row" spacing={1} alignItems="center">
              <FamilyRestroomIcon fontSize="small" color="action" />
              <Box>
                <Typography sx={{ fontSize: 13, fontWeight: 800, color: INK[700] }}>
                  Parent / Guardian
                </Typography>
                <Typography sx={{ fontSize: 11, color: INK[400] }}>
                  Optional parent login
                </Typography>
              </Box>
            </Stack>
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Parent Name"
              name="parentName"
              value={form.parentName}
              onChange={handleChange}
              error={!!errors.parentName}
              helperText={errors.parentName}
              sx={inputSx}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Parent Email"
              name="parentEmail"
              type="email"
              value={form.parentEmail}
              onChange={handleChange}
              error={!!errors.parentEmail}
              helperText={errors.parentEmail}
              sx={inputSx}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Parent Phone"
              name="parentPhone"
              value={form.parentPhone}
              onChange={handleChange}
              placeholder="9876543210"
              error={!!errors.parentPhone}
              helperText={errors.parentPhone || "Used for SMS reminders"}
              sx={inputSx}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <PhoneIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              type="password"
              label="Parent Password"
              name="parentPassword"
              value={form.parentPassword}
              onChange={handleChange}
              helperText="Leave blank to auto-generate"
              sx={inputSx}
            />
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: 1.25,
          borderTop: `1px solid ${INK.border}`,
          gap: 1,
        }}
      >
        <Button onClick={handleClose} sx={{ textTransform: "none", borderRadius: 2 }}>
          Cancel
        </Button>

        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={isPending}
          startIcon={
            isPending ? <CircularProgress size={16} color="inherit" /> : <PersonAddIcon />
          }
          sx={{ ...primaryButtonSx, bgcolor: accent.main, "&:hover": { ...primaryButtonSx["&:hover"], bgcolor: accent.main } }}
        >
          {isPending ? "Creating..." : "Create Student"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ============================================================
// DELETE STUDENT DIALOG
// ============================================================

function DeleteStudentDialog({ student, open, onClose }) {
  const { mutate: deleteStudent, isPending } = useDeleteStudent();

  const handleConfirm = () => {
    if (!student) return;
    deleteStudent(student._id, { onSuccess: onClose });
  };

  if (!student) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 800 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            bgcolor: "#fef2f2",
            color: "#dc2626",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <WarningAmberOutlinedIcon />
        </Box>
        Delete Student
      </DialogTitle>

      <DialogContent>
        <Typography sx={{ fontSize: 13, color: INK[500], lineHeight: 1.7 }}>
          Are you sure you want to permanently delete{" "}
          <strong>{student.user?.name}</strong>
          {student.rollNumber ? ` (Roll No. ${student.rollNumber})` : ""}?
        </Typography>

        <Box
          sx={{
            mt: 1.25,
            p: 1.5,
            borderRadius: 2,
            bgcolor: "#fff7ed",
            border: "1px solid #fed7aa",
          }}
        >
          <Typography sx={{ fontSize: 11.5, color: "#c2410c", fontWeight: 600 }}>
            This will remove the student's login, profile and uploaded documents. This
            action cannot be undone.
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} sx={{ textTransform: "none", borderRadius: 2 }}>
          Cancel
        </Button>

        <Button
          variant="contained"
          color="error"
          onClick={handleConfirm}
          disabled={isPending}
          startIcon={
            isPending ? <CircularProgress size={16} color="inherit" /> : <DeleteOutlineIcon />
          }
          sx={{ textTransform: "none", fontWeight: 700, borderRadius: 2, boxShadow: "none" }}
        >
          {isPending ? "Deleting..." : "Delete Permanently"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ============================================================
// MARK LEFT DIALOG
// ============================================================

function MarkLeftDialog({ student, open, onClose }) {
  const { mutate: markLeft, isPending } = useMarkStudentLeft();
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (open) setReason("");
  }, [open, student?._id]);

  if (!student) return null;

  const handleConfirm = () => {
    markLeft({ studentId: student._id, reason }, { onSuccess: onClose });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1, fontWeight: 800 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: 2,
            bgcolor: "#fff7ed",
            color: "#c2410c",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <LogoutOutlinedIcon />
        </Box>
        Mark as Left
      </DialogTitle>

      <DialogContent>
        <Typography sx={{ fontSize: 13, color: INK[500], mb: 1.5 }}>
          Mark <strong>{student.user?.name}</strong> as left. Their login will be
          deactivated and they'll move to the Left Students list.
        </Typography>

        <TextField
          fullWidth
          multiline
          minRows={2}
          label="Reason (optional)"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          sx={inputSx}
        />
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} sx={{ textTransform: "none", borderRadius: 2 }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          onClick={handleConfirm}
          disabled={isPending}
          sx={{ textTransform: "none", fontWeight: 700, borderRadius: 2, boxShadow: "none", bgcolor: "#c2410c", "&:hover": { bgcolor: "#9a3412" } }}
        >
          {isPending ? "Saving..." : "Mark as Left"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ============================================================
// STUDENT EDIT DIALOG — Details / Academic / Documents / Preview
//
// Sync fix: while this dialog is open, `useStudentById` keeps
// pulling the live profile in the background, and every
// *display* value below reads from `activeStudent` (live data,
// falling back to the prop snapshot) instead of the prop
// `student` directly. That's what makes a freshly uploaded
// document, a verify/unverify toggle, or a new Aadhar image
// show up immediately without closing and reopening the dialog.
// Mutation calls still key off `student._id`, which never
// changes for the lifetime of the dialog.
// ============================================================

const EMPTY_EDIT_FORM = {
  phone: "",
  dateOfBirth: "",
  bloodGroup: "",
  bio: "",
  status: "ACTIVE",
  rollNumber: "",
  academicYear: "",
  admissionNumber: "",
  admissionDate: "",
  previousSchool: "",
  house: "",
  aadharNumber: "",
  panNumber: "",
  udiseCode: "",
  fatherName: "",
  motherName: "",
  guardianOccupation: "",
  category: "",
  religion: "",
  nationality: "Indian",
  transportMode: "",
  busRoute: "",
  medicalConditions: "",
  currentSemester: "",
  address: { street: "", city: "", state: "", pincode: "" },
  emergencyContact: { name: "", phone: "", relation: "" },
};

function validateEditForm(form) {
  const errors = {};

  if (form.phone && !PHONE_REGEX.test(form.phone.trim())) {
    errors.phone = "Enter a valid 10-digit mobile number";
  }

  if (form.aadharNumber && !AADHAR_REGEX.test(form.aadharNumber.trim())) {
    errors.aadharNumber = "Aadhar must be exactly 12 digits";
  }

  if (form.panNumber && !PAN_REGEX.test(form.panNumber.trim().toUpperCase())) {
    errors.panNumber = "Enter a valid PAN number (e.g. ABCDE1234F)";
  }

  if (form.address?.pincode && !PINCODE_REGEX.test(form.address.pincode.trim())) {
    errors.pincode = "Enter a valid 6-digit pincode";
  }

  if (
    form.emergencyContact?.phone &&
    !PHONE_REGEX.test(form.emergencyContact.phone.trim())
  ) {
    errors.emergencyPhone = "Enter a valid 10-digit mobile number";
  }

  if (form.dateOfBirth) {
    const dob = new Date(form.dateOfBirth);
    if (dob > new Date()) errors.dateOfBirth = "Date of birth cannot be in the future";
  }

  return errors;
}

function StudentEditDialog({ student, open, onClose }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  // Live profile — refetched/updated by React Query in the background
  // whenever a mutation below invalidates the student's query key, so
  // the dialog reflects uploads/verification changes without a
  // close-reopen cycle. Falls back to the prop until the first fetch
  // resolves.
  const { data: liveStudent } = useStudentById(student?._id, {
    enabled: Boolean(student?._id) && open,
  });
  const activeStudent = liveStudent || student;

  const { mutate: updateStudent, isPending: updating } = useUpdateStudentByAdmin();
  const { mutate: uploadAadhar, isPending: uploadingAadhar } = useUploadStudentAadhar();
  const { mutate: uploadDocument, isPending: uploadingDocument } = useUploadStudentDocument();
  const { mutate: deleteDocument, isPending: deletingDocument } = useDeleteStudentDocument();
  const { mutate: downloadProfile, isPending: downloadingProfile } = useDownloadStudentProfile();
  const { mutate: verifyStudent, isPending: verifying } = useVerifyStudent();
  const { mutate: unverifyStudent, isPending: unverifying } = useUnverifyStudent();

  const [tab, setTab] = useState(0);
  const [form, setForm] = useState(EMPTY_EDIT_FORM);
  const [errors, setErrors] = useState({});
  const [aadharFront, setAadharFront] = useState(null);
  const [aadharBack, setAadharBack] = useState(null);
  const [docType, setDocType] = useState("OTHER");
  const [docLabel, setDocLabel] = useState("");
  const [docFiles, setDocFiles] = useState([]);

  const isCollege = activeStudent?.institutionType === "COLLEGE";
  const accent = BRAND[isCollege ? "college" : "school"];

  // Form is seeded once per student (by id), from whatever data is
  // available at that moment — it should NOT keep resetting every time
  // liveStudent refetches in the background, or in-progress edits would
  // be wiped out mid-typing.
  //
  // FIX: the list row this dialog is opened with is deliberately
  // trimmed (STUDENT_LIST_SELECT, backend) — it never carries
  // aadharNumber/panNumber/udiseCode/fatherName/motherName/
  // guardianOccupation/category/religion/medicalConditions/
  // emergencyContact/address/bio/previousSchool/transportMode/busRoute.
  // Seeding only from that row (as this used to do) meant those fields
  // showed empty forever, even once the full record loaded via
  // useStudentById, because this effect's dependency was only
  // [student?._id] — it never re-ran when liveStudent arrived. A
  // second effect below re-seeds ONCE, the first time the full record
  // becomes available for the student currently open, without
  // re-seeding on every later background refetch (which would wipe an
  // admin's in-progress edit).
  const liveSeededForRef = useRef(null);

  const buildFormFromStudent = (s) => ({
    phone: s.phone || "",
    dateOfBirth: toDateInput(s.dateOfBirth),
    bloodGroup: s.bloodGroup || "",
    bio: s.bio || "",
    status: s.status || "ACTIVE",
    rollNumber: s.rollNumber || "",
    academicYear: s.academicYear || "",
    admissionNumber: s.admissionNumber || "",
    admissionDate: toDateInput(s.admissionDate),
    previousSchool: s.previousSchool || "",
    house: s.house || "",
    aadharNumber: s.aadharNumber || "",
    panNumber: s.panNumber || "",
    udiseCode: s.udiseCode || "",
    fatherName: s.fatherName || "",
    motherName: s.motherName || "",
    guardianOccupation: s.guardianOccupation || "",
    category: s.category || "",
    religion: s.religion || "",
    nationality: s.nationality || "Indian",
    transportMode: s.transportMode || "",
    busRoute: s.busRoute || "",
    medicalConditions: s.medicalConditions || "",
    currentSemester: s.currentSemester || "",
    address: {
      street: s.address?.street || "",
      city: s.address?.city || "",
      state: s.address?.state || "",
      pincode: s.address?.pincode || "",
    },
    emergencyContact: {
      name: s.emergencyContact?.name || "",
      phone: s.emergencyContact?.phone || "",
      relation: s.emergencyContact?.relation || "",
    },
  });

  useEffect(() => {
    if (!student) return;

    setForm(buildFormFromStudent(student));

    setErrors({});
    setTab(0);
    setAadharFront(null);
    setAadharBack(null);
    setDocFiles([]);
    setDocLabel("");
    setDocType("OTHER");
    liveSeededForRef.current = null; // haven't merged the full record for this student yet
  }, [student?._id]);

  // Re-seed once the FULL record arrives, so trimmed-list fields that
  // were blank on open (Aadhar/PAN/UDISE/parent names/address/etc.)
  // actually show up once useStudentById resolves.
  useEffect(() => {
    if (!liveStudent || liveStudent._id !== student?._id) return;
    if (liveSeededForRef.current === liveStudent._id) return;
    liveSeededForRef.current = liveStudent._id;
    setForm(buildFormFromStudent(liveStudent));
  }, [liveStudent, student?._id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleAddressChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, address: { ...prev.address, [name]: value } }));
    if (name === "pincode" && errors.pincode) {
      setErrors((prev) => ({ ...prev, pincode: undefined }));
    }
  };

  const handleEmergencyChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      emergencyContact: { ...prev.emergencyContact, [name]: value },
    }));
    if (name === "phone" && errors.emergencyPhone) {
      setErrors((prev) => ({ ...prev, emergencyPhone: undefined }));
    }
  };

  const handleSave = () => {
    if (!student) return;

    const validationErrors = validateEditForm(form);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      setTab(0);
      return;
    }

    const payload = { ...form };
    if (isCollege) {
      payload.currentSemester = form.currentSemester ? Number(form.currentSemester) : undefined;
    } else {
      delete payload.currentSemester;
    }

    updateStudent({ studentId: student._id, data: payload }, { onSuccess: onClose });
  };

  const handleAadharUpload = () => {
    if ((!aadharFront && !aadharBack) || !student) return;

    const formData = new FormData();
    if (aadharFront) formData.append("aadharFront", aadharFront);
    if (aadharBack) formData.append("aadharBack", aadharBack);

    uploadAadhar(
      { studentId: student._id, formData },
      { onSuccess: () => { setAadharFront(null); setAadharBack(null); } },
    );
  };

  const handleDocumentUpload = () => {
    if (!docFiles.length || !student) return;

    const formData = new FormData();
    docFiles.forEach((file) => formData.append("files", file));
    formData.append("type", docType);
    if (docLabel) formData.append("label", docLabel);

    uploadDocument(
      { studentId: student._id, formData },
      { onSuccess: () => { setDocFiles([]); setDocLabel(""); } },
    );
  };

  const handleDownloadProfile = () => {
    if (!student) return;
    downloadProfile({ studentId: student._id, studentName: activeStudent?.user?.name });
  };

  const handleToggleVerify = () => {
    if (!student) return;
    if (activeStudent?.profileStatus === "VERIFIED") {
      unverifyStudent(student._id);
    } else {
      verifyStudent(student._id);
    }
  };

  if (!student) return null;

  const statusMeta = PROFILE_STATUS_META(activeStudent?.profileStatus);
  const StatusIcon = statusMeta.icon;

  const hasAnyPreview =
    activeStudent?.profilePhoto ||
    activeStudent?.aadharFrontUrl ||
    activeStudent?.aadharBackUrl ||
    activeStudent?.documents?.length > 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : 3,
          overflow: "hidden",
          height: isMobile ? "100%" : "auto",
          maxHeight: isMobile ? "100%" : "92vh",
        },
      }}
    >
      <DialogTitle
        sx={{
          px: { xs: 1.5, sm: 2.5 },
          py: 1.5,
          borderBottom: `1px solid ${INK.border}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
          <Badge
            overlap="circular"
            variant="dot"
            color={activeStudent?.status === "ACTIVE" ? "success" : "default"}
          >
            <Avatar
              src={activeStudent?.profilePhoto || undefined}
              sx={{
                width: 42,
                height: 42,
                fontSize: 14,
                fontWeight: 800,
                bgcolor: avatarColor(activeStudent?.user?.name),
              }}
            >
              {getInitials(activeStudent?.user?.name)}
            </Avatar>
          </Badge>

          <Box minWidth={0}>
            <Stack direction="row" spacing={0.75} alignItems="center">
              <Typography noWrap sx={{ fontSize: 15, fontWeight: 800, color: INK[900] }}>
                {activeStudent?.user?.name || "Student"}
              </Typography>
              <Chip
                size="small"
                label={statusMeta.label}
                color={statusMeta.color}
                icon={<StatusIcon sx={{ fontSize: "14px !important" }} />}
                sx={{ height: 20, fontSize: 10, fontWeight: 800 }}
              />
            </Stack>

            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.25 }}>
              <Typography noWrap sx={{ fontSize: 11, color: INK[400] }}>
                {activeStudent?.rollNumber ? `Roll ${activeStudent.rollNumber}` : "Student"}
              </Typography>
              {activeStudent?.admissionNumber && (
                <>
                  <Typography sx={{ color: "#cbd5e1" }}>•</Typography>
                  <Typography noWrap sx={{ fontSize: 11, color: INK[400] }}>
                    Adm. {activeStudent.admissionNumber}
                  </Typography>
                </>
              )}
            </Stack>
          </Box>
        </Stack>

        <Stack direction="row" spacing={0.25}>
          <Tooltip title={activeStudent?.profileStatus === "VERIFIED" ? "Unverify profile" : "Verify profile"}>
            <span>
              <IconButton
                size="small"
                onClick={handleToggleVerify}
                disabled={verifying || unverifying}
                sx={{ bgcolor: INK.subtle }}
              >
                {verifying || unverifying ? (
                  <CircularProgress size={18} />
                ) : activeStudent?.profileStatus === "VERIFIED" ? (
                  <VerifiedOutlinedIcon fontSize="small" sx={{ color: "#059669" }} />
                ) : (
                  <GppMaybeOutlinedIcon fontSize="small" sx={{ color: "#d97706" }} />
                )}
              </IconButton>
            </span>
          </Tooltip>

          <Tooltip title="Download profile">
            <span>
              <IconButton
                size="small"
                onClick={handleDownloadProfile}
                disabled={downloadingProfile}
                sx={{ bgcolor: INK.subtle }}
              >
                {downloadingProfile ? (
                  <CircularProgress size={18} />
                ) : (
                  <DownloadOutlinedIcon fontSize="small" />
                )}
              </IconButton>
            </span>
          </Tooltip>

          <IconButton size="small" onClick={onClose}>
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Tabs
        value={tab}
        onChange={(_, value) => setTab(value)}
        variant="fullWidth"
        TabIndicatorProps={{ sx: { bgcolor: accent.main, height: 2.5 } }}
        sx={{
          minHeight: 48,
          borderBottom: `1px solid ${INK.border}`,
          "& .MuiTab-root": { minHeight: 48, textTransform: "none", fontSize: 12.5, fontWeight: 700, color: INK[500] },
          "& .Mui-selected": { color: `${accent.main} !important` },
        }}
      >
        <Tab label="Details" />
        <Tab label={isCollege ? "Academic" : "Admission"} />
        <Tab
          label={
            <Stack direction="row" spacing={0.75} alignItems="center">
              <span>Documents</span>
              {activeStudent?.documents?.length > 0 && (
                <Chip label={activeStudent.documents.length} size="small" sx={{ height: 20, fontSize: 10, fontWeight: 800 }} />
              )}
            </Stack>
          }
        />
        <Tab label="Preview" />
      </Tabs>

      <DialogContent sx={{ p: { xs: 1.5, sm: 2.5 }, bgcolor: INK.canvas }}>
        {tab === 0 && (
          <Stack spacing={1.5}>
            <SectionShell title="Personal">
              <Grid container spacing={1.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Phone"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    error={!!errors.phone}
                    helperText={errors.phone}
                    sx={inputSx}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Date of Birth"
                    name="dateOfBirth"
                    InputLabelProps={{ shrink: true }}
                    value={form.dateOfBirth}
                    onChange={handleChange}
                    error={!!errors.dateOfBirth}
                    helperText={errors.dateOfBirth}
                    sx={inputSx}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    select
                    label="Status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    sx={inputSx}
                  >
                    {["ACTIVE", "LEFT", "GRADUATED"].map((status) => (
                      <MenuItem key={status} value={status}>
                        {status}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Aadhar Number"
                    name="aadharNumber"
                    value={form.aadharNumber}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, "").slice(0, 12);
                      setForm((prev) => ({ ...prev, aadharNumber: value }));
                    }}
                    inputProps={{ inputMode: "numeric", maxLength: 12 }}
                    error={!!errors.aadharNumber}
                    helperText={errors.aadharNumber || `${form.aadharNumber.length}/12 digits`}
                    sx={inputSx}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="PAN Number"
                    name="panNumber"
                    value={form.panNumber}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase().slice(0, 10);
                      setForm((prev) => ({ ...prev, panNumber: value }));
                    }}
                    inputProps={{ maxLength: 10 }}
                    error={!!errors.panNumber}
                    helperText={errors.panNumber || "Optional"}
                    sx={inputSx}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="UDISE Code"
                    name="udiseCode"
                    value={form.udiseCode}
                    onChange={handleChange}
                    helperText="Optional"
                    sx={inputSx}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    select
                    label="Blood Group"
                    name="bloodGroup"
                    value={form.bloodGroup}
                    onChange={handleChange}
                    sx={inputSx}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <DropletIcon fontSize="small" sx={{ color: "#be123c" }} />
                        </InputAdornment>
                      ),
                    }}
                  >
                    <MenuItem value="">—</MenuItem>
                    {BLOOD_GROUPS.map((g) => (
                      <MenuItem key={g} value={g}>{g}</MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Bio"
                    name="bio"
                    value={form.bio}
                    onChange={handleChange}
                    multiline
                    minRows={2}
                    inputProps={{ maxLength: 300 }}
                    helperText={`${form.bio.length}/300`}
                    sx={inputSx}
                  />
                </Grid>
              </Grid>
            </SectionShell>

            <SectionShell title="Family & Identity">
              <Grid container spacing={1.5}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Father's Name" name="fatherName" value={form.fatherName} onChange={handleChange} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Mother's Name" name="motherName" value={form.motherName} onChange={handleChange} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Guardian Occupation" name="guardianOccupation" value={form.guardianOccupation} onChange={handleChange} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth size="small" select label="Category" name="category" value={form.category} onChange={handleChange} sx={inputSx}>
                    <MenuItem value="">—</MenuItem>
                    {["GENERAL", "OBC", "SC", "ST", "EWS"].map((c) => (
                      <MenuItem key={c} value={c}>{c}</MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth size="small" label="Religion" name="religion" value={form.religion} onChange={handleChange} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth size="small" label="Nationality" name="nationality" value={form.nationality} onChange={handleChange} sx={inputSx} />
                </Grid>
              </Grid>
            </SectionShell>

            <SectionShell title="Address">
              <Grid container spacing={1.5}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Street" name="street" value={form.address.street} onChange={handleAddressChange} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="City" name="city" value={form.address.city} onChange={handleAddressChange} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="State" name="state" value={form.address.state} onChange={handleAddressChange} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Pincode" name="pincode" value={form.address.pincode} onChange={handleAddressChange} error={!!errors.pincode} helperText={errors.pincode} sx={inputSx} />
                </Grid>
              </Grid>
            </SectionShell>

            <SectionShell title="Emergency & Transport">
              <Grid container spacing={1.5}>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth size="small" label="Emergency Contact" name="name" value={form.emergencyContact.name} onChange={handleEmergencyChange} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth size="small" label="Emergency Phone" name="phone" value={form.emergencyContact.phone} onChange={handleEmergencyChange} error={!!errors.emergencyPhone} helperText={errors.emergencyPhone} sx={inputSx} />
                </Grid>
                <Grid item xs={12} sm={4}>
                  <TextField fullWidth size="small" label="Relation" name="relation" value={form.emergencyContact.relation} onChange={handleEmergencyChange} sx={inputSx} />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" select label="Transport Mode" name="transportMode" value={form.transportMode} onChange={handleChange} sx={inputSx}>
                    <MenuItem value="">—</MenuItem>
                    <MenuItem value="SCHOOL_BUS">School Bus</MenuItem>
                    <MenuItem value="SELF">Self</MenuItem>
                    <MenuItem value="WALKING">Walking</MenuItem>
                  </TextField>
                </Grid>

                {form.transportMode === "SCHOOL_BUS" && (
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth size="small" label="Bus Route" name="busRoute" value={form.busRoute} onChange={handleChange} sx={inputSx} />
                  </Grid>
                )}

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Medical Conditions / Notes"
                    name="medicalConditions"
                    value={form.medicalConditions}
                    onChange={handleChange}
                    multiline
                    minRows={3}
                    inputProps={{ maxLength: 500 }}
                    helperText={`${form.medicalConditions.length}/500`}
                    sx={inputSx}
                  />
                </Grid>
              </Grid>
            </SectionShell>
          </Stack>
        )}

        {tab === 1 && (
          <Stack spacing={1.5}>
            <SectionShell title={isCollege ? "Program & Enrollment" : "Admission"}>
              <Grid container spacing={1.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Roll Number"
                    name="rollNumber"
                    value={form.rollNumber}
                    onChange={handleChange}
                    sx={inputSx}
                  />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Academic Year"
                    name="academicYear"
                    placeholder="2026-27"
                    value={form.academicYear}
                    onChange={handleChange}
                    sx={inputSx}
                  />
                </Grid>

                {isCollege && (
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Current Semester"
                      name="currentSemester"
                      value={form.currentSemester}
                      onChange={handleChange}
                      inputProps={{ min: 1 }}
                      sx={inputSx}
                    />
                  </Grid>
                )}

                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" label="Admission Number" name="admissionNumber" value={form.admissionNumber} onChange={handleChange} sx={inputSx} />
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    size="small"
                    type="date"
                    label="Admission Date"
                    name="admissionDate"
                    InputLabelProps={{ shrink: true }}
                    value={form.admissionDate}
                    onChange={handleChange}
                    sx={inputSx}
                  />
                </Grid>

                {!isCollege && (
                  <>
                    <Grid item xs={12} sm={6}>
                      <TextField fullWidth size="small" label="House" name="house" value={form.house} onChange={handleChange} sx={inputSx} />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField fullWidth size="small" label="Previous School" name="previousSchool" value={form.previousSchool} onChange={handleChange} sx={inputSx} />
                    </Grid>
                  </>
                )}
              </Grid>

              <Box
                sx={{
                  mt: 1.5,
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor: INK.subtle,
                  border: `1px dashed ${INK.border}`,
                }}
              >
                <Typography sx={{ fontSize: 11, color: INK[400] }}>
                  Changing class, program or semester requires reassignment tools not yet
                  wired into this dialog — that will need a dedicated picker later.
                </Typography>
              </Box>
            </SectionShell>
          </Stack>
        )}

        {tab === 2 && (
          <Stack spacing={1.5}>
            <SectionShell title="Aadhar Card" subtitle="Upload front and back">
              <Grid container spacing={1}>
                <Grid item xs={12} sm={6}>
                  <Button component="label" fullWidth variant="outlined" startIcon={<UploadFileOutlinedIcon />} sx={{ minHeight: 46, borderRadius: 2, textTransform: "none", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                    {aadharFront ? aadharFront.name : "Choose Front"}
                    <input type="file" hidden accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setAadharFront(e.target.files?.[0] || null)} />
                  </Button>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Button component="label" fullWidth variant="outlined" startIcon={<UploadFileOutlinedIcon />} sx={{ minHeight: 46, borderRadius: 2, textTransform: "none", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                    {aadharBack ? aadharBack.name : "Choose Back"}
                    <input type="file" hidden accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setAadharBack(e.target.files?.[0] || null)} />
                  </Button>
                </Grid>

                {(aadharFront || aadharBack) && (
                  <Grid item xs={12}>
                    <Button fullWidth variant="contained" onClick={handleAadharUpload} disabled={uploadingAadhar} sx={{ ...primaryButtonSx, minHeight: 44, bgcolor: accent.main, "&:hover": { ...primaryButtonSx["&:hover"], bgcolor: accent.main } }}>
                      {uploadingAadhar ? "Uploading..." : "Upload Aadhar"}
                    </Button>
                  </Grid>
                )}
              </Grid>
            </SectionShell>

            <SectionShell title="Other Documents" subtitle="Certificates and marksheets">
              {activeStudent?.documents?.length > 0 && (
                <Stack spacing={1} sx={{ mb: 2 }}>
                  {activeStudent.documents.map((doc) => (
                    <Stack key={doc._id} direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ p: 1.25, borderRadius: 2, bgcolor: INK.subtle, border: `1px solid ${INK.border}` }}>
                      <Stack direction="row" spacing={1} alignItems="center" minWidth={0}>
                        <Box sx={{ width: 34, height: 34, flexShrink: 0, borderRadius: 1.5, bgcolor: "#eef2ff", color: "#6d28d9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <PictureAsPdfOutlinedIcon sx={{ fontSize: 18 }} />
                        </Box>
                        <Box minWidth={0}>
                          <Typography noWrap sx={{ fontSize: 12, fontWeight: 700 }}>
                            {doc.type === "OTHER" ? doc.label || "Other" : DOCUMENT_TYPE_LABELS[doc.type] || doc.type}
                          </Typography>
                          <Typography sx={{ fontSize: 10.5, color: INK[400] }}>Uploaded document</Typography>
                        </Box>
                      </Stack>

                      <IconButton
                        size="small"
                        onClick={() => deleteDocument({ studentId: student._id, documentId: doc._id })}
                        disabled={deletingDocument}
                        sx={{ color: "#dc2626", bgcolor: "#fef2f2" }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>
              )}

              <Grid container spacing={1}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth size="small" select label="Document Type" value={docType} onChange={(e) => setDocType(e.target.value)} sx={inputSx}>
                    {DOCUMENT_TYPES.map((type) => (
                      <MenuItem key={type.value} value={type.value}>{type.label}</MenuItem>
                    ))}
                  </TextField>
                </Grid>

                {docType === "OTHER" && (
                  <Grid item xs={12} sm={6}>
                    <TextField fullWidth size="small" label="Document Label" value={docLabel} onChange={(e) => setDocLabel(e.target.value)} sx={inputSx} />
                  </Grid>
                )}

                <Grid item xs={12}>
                  <Button component="label" fullWidth variant="outlined" startIcon={<UploadFileOutlinedIcon />} sx={{ minHeight: 46, borderRadius: 2, textTransform: "none" }}>
                    {docFiles.length ? `${docFiles.length} file(s) selected` : "Choose Documents"}
                    <input type="file" hidden multiple accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => setDocFiles(Array.from(e.target.files || []))} />
                  </Button>
                </Grid>

                {docFiles.length > 0 && (
                  <Grid item xs={12}>
                    <Button fullWidth variant="contained" onClick={handleDocumentUpload} disabled={uploadingDocument} sx={{ ...primaryButtonSx, minHeight: 44, bgcolor: accent.main, "&:hover": { ...primaryButtonSx["&:hover"], bgcolor: accent.main } }}>
                      {uploadingDocument ? "Uploading..." : "Upload Documents"}
                    </Button>
                  </Grid>
                )}
              </Grid>
            </SectionShell>
          </Stack>
        )}

        {tab === 3 && (
          <Box>
            {!hasAnyPreview ? (
              <Box sx={{ textAlign: "center", py: { xs: 7, sm: 9 }, px: 2 }}>
                <Box sx={{ width: 70, height: 70, mx: "auto", mb: 1.25, borderRadius: 3, bgcolor: "#eef2ff", color: "#6d28d9", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <UploadFileOutlinedIcon sx={{ fontSize: 32 }} />
                </Box>
                <Typography sx={{ fontSize: 14, fontWeight: 800, color: INK[700], mb: 0.5 }}>
                  No documents yet
                </Typography>
                <Typography sx={{ fontSize: 12, color: INK[400], maxWidth: 360, mx: "auto" }}>
                  Upload Aadhar or other documents from the Documents tab.
                </Typography>
              </Box>
            ) : (
              <Grid container spacing={1.5}>
                {activeStudent?.profilePhoto && (
                  <Grid item xs={6} sm={4}>
                    <PreviewItem url={activeStudent.profilePhoto} title="Profile Photo" downloadName={safeFileName(activeStudent.user?.name, "profile_photo.jpg")} />
                  </Grid>
                )}
                {activeStudent?.aadharFrontUrl && (
                  <Grid item xs={6} sm={4}>
                    <PreviewItem url={activeStudent.aadharFrontUrl} title="Aadhar — Front" downloadName={safeFileName(activeStudent.user?.name, "aadhar_front")} />
                  </Grid>
                )}
                {activeStudent?.aadharBackUrl && (
                  <Grid item xs={6} sm={4}>
                    <PreviewItem url={activeStudent.aadharBackUrl} title="Aadhar — Back" downloadName={safeFileName(activeStudent.user?.name, "aadhar_back")} />
                  </Grid>
                )}
                {activeStudent?.documents?.map((doc) => (
                  <Grid item xs={6} sm={4} key={doc._id}>
                    <PreviewItem
                      url={doc.url}
                      title={doc.type === "OTHER" ? doc.label || "Other" : DOCUMENT_TYPE_LABELS[doc.type] || doc.type}
                      downloadName={safeFileName(activeStudent.user?.name, doc.type === "OTHER" ? doc.label || "document" : doc.type.toLowerCase())}
                    />
                  </Grid>
                ))}
              </Grid>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: { xs: 1.5, sm: 2.5 }, py: 1.5, borderTop: `1px solid ${INK.border}`, bgcolor: "#fff" }}>
        <Button onClick={onClose} sx={{ textTransform: "none", borderRadius: 2 }}>
          Close
        </Button>

        {tab === 0 || tab === 1 ? (
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={updating}
            sx={{ ...primaryButtonSx, bgcolor: accent.main, "&:hover": { ...primaryButtonSx["&:hover"], bgcolor: accent.main } }}
          >
            {updating ? "Saving..." : "Save Changes"}
          </Button>
        ) : null}
      </DialogActions>
    </Dialog>
  );
}

// ============================================================
// ROW ACTIONS MENU
// ============================================================

function RowActionsMenu({ student, onView, onEdit, onDelete, onMarkLeft, onReactivate }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const { mutate: verifyStudent } = useVerifyStudent();
  const { mutate: unverifyStudent } = useUnverifyStudent();

  const open = Boolean(anchorEl);
  const close = () => setAnchorEl(null);

  const isVerified = student.profileStatus === "VERIFIED";
  const isLeft = student.status === "LEFT";

  return (
    <>
      <IconButton size="small" onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ color: INK[500] }}>
        <MoreVertIcon fontSize="small" />
      </IconButton>

      <Menu anchorEl={anchorEl} open={open} onClose={close} PaperProps={{ sx: { borderRadius: 2, minWidth: 190 } }}>
        <MenuItem onClick={() => { close(); onView(student); }}>
          <VisibilityOutlinedIcon fontSize="small" sx={{ mr: 1.25, color: INK[500] }} /> View profile
        </MenuItem>
        <MenuItem onClick={() => { close(); onEdit(student); }}>
          <EditOutlinedIcon fontSize="small" sx={{ mr: 1.25, color: INK[500] }} /> Edit student
        </MenuItem>
        <MenuItem
          onClick={() => {
            close();
            isVerified ? unverifyStudent(student._id) : verifyStudent(student._id);
          }}
        >
          {isVerified ? (
            <>
              <GppMaybeOutlinedIcon fontSize="small" sx={{ mr: 1.25, color: "#d97706" }} /> Unverify profile
            </>
          ) : (
            <>
              <VerifiedOutlinedIcon fontSize="small" sx={{ mr: 1.25, color: "#059669" }} /> Verify profile
            </>
          )}
        </MenuItem>
        {isLeft ? (
          <MenuItem onClick={() => { close(); onReactivate(student); }}>
            <PersonAddAlt1OutlinedIcon fontSize="small" sx={{ mr: 1.25, color: "#059669" }} /> Reactivate
          </MenuItem>
        ) : (
          <MenuItem onClick={() => { close(); onMarkLeft(student); }}>
            <PersonRemoveOutlinedIcon fontSize="small" sx={{ mr: 1.25, color: "#c2410c" }} /> Mark as left
          </MenuItem>
        )}
        <Divider />
        <MenuItem onClick={() => { close(); onDelete(student); }} sx={{ color: "#dc2626" }}>
          <DeleteOutlineIcon fontSize="small" sx={{ mr: 1.25 }} /> Delete student
        </MenuItem>
      </Menu>
    </>
  );
}

// ============================================================
// MOBILE CARD
// ============================================================

function StudentMobileCard({ student, onView, onEdit, onDelete, onMarkLeft, onReactivate }) {
  const [expanded, setExpanded] = useState(false);
  const aadharComplete = !!student.aadharFrontUrl && !!student.aadharBackUrl;
  const aadharPartial = (!!student.aadharFrontUrl || !!student.aadharBackUrl) && !aadharComplete;
  const statusMeta = PROFILE_STATUS_META(student.profileStatus);

  return (
    <Card elevation={0} sx={{ borderRadius: 2.5, border: `1px solid ${INK.border}`, overflow: "hidden", bgcolor: "#fff" }}>
      <CardContent sx={{ p: 1.75 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <Avatar
            src={student.profilePhoto || undefined}
            sx={{ width: 44, height: 44, fontSize: 13, fontWeight: 800, bgcolor: avatarColor(student.user?.name) }}
          >
            {getInitials(student.user?.name)}
          </Avatar>

          <Box minWidth={0} flex={1}>
            <Typography noWrap sx={{ fontSize: 14, fontWeight: 800, color: INK[900] }}>
              {student.user?.name || "—"}
            </Typography>
            <Typography noWrap sx={{ fontSize: 11, color: INK[400], mt: 0.25 }}>
              {student.user?.email || "No email"}
            </Typography>
          </Box>

          <RowActionsMenu
            student={student}
            onView={onView}
            onEdit={onEdit}
            onDelete={onDelete}
            onMarkLeft={onMarkLeft}
            onReactivate={onReactivate}
          />

          <IconButton size="small" onClick={() => setExpanded((v) => !v)} sx={{ bgcolor: INK.subtle }}>
            {expanded ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
          </IconButton>
        </Stack>

        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mt: 1.5 }}>
          <Chip size="small" label={`Roll ${student.rollNumber ?? "—"}`} sx={{ height: 25, fontSize: 10.5, fontWeight: 700, bgcolor: "#f1f5f9" }} />
          <Chip size="small" label={student.status || "ACTIVE"} color={student.status === "ACTIVE" ? "success" : "default"} sx={{ height: 25, fontSize: 10.5, fontWeight: 700 }} />
          <Chip size="small" label={statusMeta.label} color={statusMeta.color} sx={{ height: 25, fontSize: 10.5, fontWeight: 700 }} />
          <Chip
            size="small"
            label={aadharComplete ? "Aadhar Complete" : aadharPartial ? "Aadhar Partial" : "Aadhar Missing"}
            color={aadharComplete ? "success" : "warning"}
            variant={aadharComplete || aadharPartial ? "filled" : "outlined"}
            sx={{ height: 25, fontSize: 10.5, fontWeight: 700 }}
          />
        </Stack>

        <Collapse in={expanded}>
          <Divider sx={{ my: 1.5 }} />
          <Grid container spacing={1}>
            <Grid item xs={6}>
              <Typography sx={{ fontSize: 10.5, color: INK[400] }}>Admission No.</Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: INK[700], mt: 0.25 }}>
                {student.admissionNumber || "—"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography sx={{ fontSize: 10.5, color: INK[400] }}>Phone</Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: INK[700], mt: 0.25 }}>
                {student.phone || "—"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography sx={{ fontSize: 10.5, color: INK[400] }}>Blood Group</Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: INK[700], mt: 0.25 }}>
                {student.bloodGroup || "—"}
              </Typography>
            </Grid>
            <Grid item xs={6}>
              <Typography sx={{ fontSize: 10.5, color: INK[400] }}>Documents</Typography>
              <Typography sx={{ fontSize: 12, fontWeight: 700, color: INK[700], mt: 0.25 }}>
                {student.documents?.length || 0}
              </Typography>
            </Grid>
          </Grid>
        </Collapse>
      </CardContent>

      <CardActions sx={{ px: 1.5, py: 1, bgcolor: INK.subtle, borderTop: `1px solid ${INK.border}`, gap: 0.75 }}>
        <Button fullWidth size="small" variant="outlined" startIcon={<VisibilityOutlinedIcon />} onClick={onView} sx={{ textTransform: "none", borderRadius: 1.75, fontSize: 11.5 }}>
          View
        </Button>
        <Button fullWidth size="small" variant="outlined" startIcon={<EditOutlinedIcon />} onClick={onEdit} sx={{ textTransform: "none", borderRadius: 1.75, fontSize: 11.5 }}>
          Edit
        </Button>
      </CardActions>
    </Card>
  );
}

// ============================================================
// DESKTOP TABLE
// ------------------------------------------------------------
// Header is neutral (no solid brand block) so color stays a
// signal on the chips inside each row rather than a decoration
// on the frame — the accent bar under the section title is
// enough to place this table in "School" or "College" territory.
// ============================================================

function StudentDesktopTable({ students, loading, onView, onEdit, onDelete, onMarkLeft, onReactivate }) {
  return (
    <Table sx={{ minWidth: 850 }}>
      <TableHead>
        <TableRow
          sx={{
            backgroundColor: INK.subtle,
            "& th": { py: 1.35, borderBottom: `1px solid ${INK.border}`, whiteSpace: "nowrap" },
          }}
        >
          {["Roll No", "Student", "Contact",/*  "Blood Group", */ "Aadhar", "Verification", "Status", "Action"].map((heading, index) => (
            <TableCell
              key={heading}
              align={index === 7 ? "right" : "left"}
              sx={{
                fontSize: 10.5,
                fontWeight: 800,
                color: INK[500],
                textTransform: "uppercase",
                letterSpacing: ".06em",
                borderBottom: `1px solid ${INK.border}`,
              }}
            >
              {heading}
            </TableCell>
          ))}
        </TableRow>
      </TableHead>

      <TableBody>
        {loading &&
          Array.from({ length: 5 }).map((_, index) => (
            <TableRow key={index}>
              <TableCell colSpan={8}>
                <Box
                  sx={{
                    height: 48,
                    bgcolor: INK.subtle,
                    borderRadius: 1.5,
                    animation: "pulse 1.5s infinite",
                    "@keyframes pulse": { "0%": { opacity: 0.5 }, "50%": { opacity: 1 }, "100%": { opacity: 0.5 } },
                  }}
                />
              </TableCell>
            </TableRow>
          ))}

        {!loading &&
          students.map((student) => {
            const aadharComplete = !!student.aadharFrontUrl && !!student.aadharBackUrl;
            const aadharPartial = (!!student.aadharFrontUrl || !!student.aadharBackUrl) && !aadharComplete;
            const statusMeta = PROFILE_STATUS_META(student.profileStatus);

            return (
              <TableRow key={student._id} hover sx={{ "& td": { borderBottom: "1px solid #f1f3f7", py: 1.4 }, transition: "background .15s" }}>
                <TableCell>
                  <Chip label={student.rollNumber ?? "—"} size="small" sx={{ bgcolor: "#f1f5f9", color: INK[700], fontWeight: 800, fontSize: 11, borderRadius: 1.5 }} />
                </TableCell>

                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Avatar src={student.profilePhoto || undefined} sx={{ width: 38, height: 38, fontSize: 12, fontWeight: 800, bgcolor: avatarColor(student.user?.name) }}>
                      {getInitials(student.user?.name)}
                    </Avatar>
                    <Box minWidth={0}>
                      <Typography noWrap sx={{ fontSize: 13, fontWeight: 800, color: INK[900] }}>
                        {student.user?.name || "—"}
                      </Typography>
                      <Typography noWrap sx={{ fontSize: 10.5, color: INK[400] }}>
                        {student.admissionNumber ? `Adm. ${student.admissionNumber}` : "Student"}
                      </Typography>
                    </Box>
                  </Stack>
                </TableCell>

                <TableCell>
                  <Typography noWrap sx={{ maxWidth: 220, fontSize: 12, color: INK[700] }}>
                    {student.user?.email || "—"}
                  </Typography>
                  {student.phone && (
                    <Typography sx={{ fontSize: 10.5, color: INK[400], mt: 0.25 }}>{student.phone}</Typography>
                  )}
                </TableCell>
{/* 
                <TableCell>
                  {student.bloodGroup ? (
                    <Chip
                      icon={<DropletIcon sx={{ fontSize: "13px !important" }} />}
                      label={student.bloodGroup}
                      size="small"
                      variant="outlined"
                      sx={{ fontWeight: 700, fontSize: 10.5, borderRadius: 1.5, color: "#be123c", borderColor: "#fecdd3", "& .MuiChip-icon": { color: "#be123c" } }}
                    />
                  ) : (
                    <Typography color="text.disabled">—</Typography>
                  )}
                </TableCell> */}

                <TableCell>
                  {aadharComplete ? (
                    <Chip icon={<CheckCircleOutlinedIcon />} label="Complete" size="small" color="success" sx={{ fontWeight: 700, fontSize: 10.5 }} />
                  ) : aadharPartial ? (
                    <Chip label="Partial" size="small" color="warning" sx={{ fontWeight: 700, fontSize: 10.5 }} />
                  ) : (
                    <Chip label="Missing" size="small" color="warning" variant="outlined" sx={{ fontWeight: 700, fontSize: 10.5 }} />
                  )}
                </TableCell>

                <TableCell>
                  <Chip label={statusMeta.label} size="small" color={statusMeta.color} sx={{ fontWeight: 700, fontSize: 10.5 }} />
                </TableCell>

                <TableCell>
                  <Chip label={student.status || "ACTIVE"} size="small" color={student.status === "ACTIVE" ? "success" : "default"} sx={{ fontWeight: 700, fontSize: 10.5 }} />
                </TableCell>

                <TableCell align="right">
                  <RowActionsMenu
                    student={student}
                    onView={onView}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onMarkLeft={onMarkLeft}
                    onReactivate={onReactivate}
                  />
                </TableCell>
              </TableRow>
            );
          })}
      </TableBody>
    </Table>
  );
}

// ============================================================
// EMPTY STATE
// ============================================================

function EmptyState({ type = "class", search, onClear, onAdd }) {
  const noClass = type === "class";

  return (
    <Box sx={{ py: { xs: 6, sm: 8 }, px: 2, textAlign: "center" }}>
      <Box
        sx={{
          width: 68,
          height: 68,
          mx: "auto",
          mb: 1.25,
          borderRadius: 3,
          bgcolor: noClass ? "#eef2ff" : INK.subtle,
          color: noClass ? "#6d28d9" : INK[400],
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {noClass ? <ClassIcon sx={{ fontSize: 30 }} /> : <SearchIcon sx={{ fontSize: 30 }} />}
      </Box>

      <Typography sx={{ fontSize: 14, fontWeight: 800, color: INK[700], mb: 0.5 }}>
        {noClass ? "Select a class" : search ? "No students found" : "No students in this class"}
      </Typography>

      <Typography sx={{ color: INK[400], fontSize: 12, maxWidth: 380, mx: "auto" }}>
        {noClass
          ? "Choose a class above to view its students."
          : search
            ? "Try a different name, email, admission or roll number."
            : "Add a student to get started."}
      </Typography>

      {!noClass && search && (
        <Button size="small" onClick={onClear} sx={{ mt: 1.5, textTransform: "none", borderRadius: 2 }}>
          Clear Search
        </Button>
      )}

      {!noClass && !search && (
        <Button size="small" variant="contained" startIcon={<PersonAddIcon />} onClick={onAdd} sx={{ mt: 1.5, ...primaryButtonSx }}>
          Add Student
        </Button>
      )}
    </Box>
  );
}

// ============================================================
// STATS OVERVIEW
// ------------------------------------------------------------
// Pulled from the real /students/statistics endpoint (whole
// institution, not the current page). Each card carries a thin
// top accent bar in its signal color instead of a colored icon
// tile alone — a small, consistent enterprise-dashboard tell
// (Stripe/Linear-style) that reads at a glance without shouting.
// ============================================================

function StatCard({ title, value, icon, color, loading }) {
  return (
    <Paper
      elevation={0}
      sx={{
        position: "relative",
        overflow: "hidden",
        p: { xs: 1.5, sm: 1.85 },
        borderRadius: 2.5,
        border: `1px solid ${INK.border}`,
        height: "100%",
        bgcolor: "#fff",
        transition: "box-shadow .2s ease, transform .2s ease",
        "&:hover": {
          boxShadow: "0 10px 24px rgba(15,23,42,.06)",
          transform: "translateY(-1px)",
        },
      }}
    >
      <Box sx={{ position: "absolute", top: 0, left: 0, width: "100%", height: 3, bgcolor: color }} />

      <Stack direction="row" alignItems="flex-start" justifyContent="space-between">
        <Box minWidth={0}>
          <Typography noWrap sx={{ fontSize: 10.5, color: INK[400], fontWeight: 700, textTransform: "uppercase", letterSpacing: ".05em" }}>
            {title}
          </Typography>
          <Typography sx={{ fontSize: { xs: 20, sm: 24 }, fontWeight: 800, color: INK[900], lineHeight: 1.25, mt: 0.5 }}>
            {loading ? "—" : value}
          </Typography>
        </Box>

        <Box
          sx={{
            width: 34,
            height: 34,
            borderRadius: 1.75,
            bgcolor: `${color}14`,
            color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            "& svg": { fontSize: 18 },
          }}
        >
          {icon}
        </Box>
      </Stack>
    </Paper>
  );
}

function StatsOverview() {
  const { data, isLoading } = useStudentStatistics();

  const overview = data?.overview || {};
  const aadhar = data?.aadhar || {};

  const cards = [
    { title: "Total Students", value: overview.totalStudents ?? 0, icon: <GroupsIcon />, color: "#6d28d9" },
    { title: "Active Students", value: overview.activeStudents ?? 0, icon: <PersonOutlineOutlinedIcon />, color: "#059669" },
    { title: "Verified Profiles", value: overview.verifiedProfiles ?? 0, icon: <VerifiedOutlinedIcon />, color: "#5b21b6" },
    { title: "Aadhar Complete", value: aadhar.complete ?? 0, icon: <BadgeOutlinedIcon />, color: "#7c3aed" },
    { title: "Aadhar Missing", value: aadhar.missing ?? 0, icon: <WarningAmberOutlinedIcon />, color: "#d97706" },
  ];

  return (
    <Grid container spacing={{ xs: 1, sm: 1.5 }} sx={{ mb: 1.5 }}>
      {cards.map((item) => (
        <Grid item xs={6} sm={4} md={2.4} key={item.title}>
          <StatCard {...item} loading={isLoading} />
        </Grid>
      ))}
    </Grid>
  );
}

// ============================================================
// SCHOOL DIRECTORY (class-based, server paginated)
// ============================================================

function SchoolDirectory({ classes, onView, onEdit, onDelete, onMarkLeft, onReactivate, onAdd }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [viewClassId, setViewClassId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  const { data, isLoading: studentsLoading, isFetching: studentsFetching } = useStudents(
    { page, limit: rowsPerPage, search, classId: viewClassId, institutionType: "SCHOOL" },
    { enabled: Boolean(viewClassId) },
  );

  const students = data?.students ?? [];
  const pagination = data?.pagination ?? { page: 1, limit: rowsPerPage, total: 0, totalPages: 0 };
  const totalStudents = Number(pagination.total) || 0;
  const totalPages = Number(pagination.totalPages) || 0;
  const selectedClass = classes.find((c) => c._id === viewClassId);

  const clearFilters = () => {
    setSearch("");
    setViewClassId("");
    setPage(1);
  };

  return (
    <Paper elevation={0} sx={{ borderRadius: { xs: 2.5, md: 3 }, border: `1px solid ${INK.border}`, overflow: "hidden", boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}>
      <Box sx={{ p: { xs: 1.5, sm: 2, md: 2.25 }, borderBottom: `1px solid ${INK.border}`, bgcolor: "#fff" }}>
        <Stack direction={{ xs: "column", lg: "row" }} justifyContent="space-between" spacing={1.5}>
          <Box>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: BRAND.school.soft, color: BRAND.school.main, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <GroupsIcon fontSize="small" />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 850, fontSize: 15, color: INK[900] }}>Student Directory</Typography>
                {selectedClass && (
                  <Typography sx={{ fontSize: 10.5, color: INK[400], mt: 0.1 }}>
                    {selectedClass.className}
                  </Typography>
                )}
              </Box>
            </Stack>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ width: { xs: "100%", lg: "auto" } }}>
            <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 220 }, ...inputSx }}>
              <InputLabel>Select Class</InputLabel>
              <Select
                value={viewClassId}
                label="Select Class"
                onChange={(e) => { setViewClassId(e.target.value); setSearch(""); setPage(1); }}
                startAdornment={
                  <InputAdornment position="start">
                    <ClassIcon fontSize="small" color="action" />
                  </InputAdornment>
                }
              >
                <MenuItem value="">All Classes</MenuItem>
                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id}>{c.className}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              size="small"
              value={search}
              disabled={!viewClassId}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder={isMobile ? "Search..." : "Search name, email or roll..."}
              sx={{ width: { xs: "100%", sm: 260 }, ...inputSx }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => { setSearch(""); setPage(1); }}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />

            {(search || viewClassId) && (
              <Button variant="outlined" onClick={clearFilters} startIcon={<FilterAltOutlinedIcon />} sx={{ textTransform: "none", borderRadius: 2, minWidth: { xs: "100%", sm: "auto" } }}>
                Clear
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      {viewClassId && search && (
        <Box sx={{ px: { xs: 1.5, sm: 2.25 }, py: 1, bgcolor: INK.subtle, borderBottom: `1px solid ${INK.border}` }}>
          <Chip size="small" label={`Search: "${search}"`} onDelete={() => { setSearch(""); setPage(1); }} sx={{ fontSize: 10.5 }} />
        </Box>
      )}

      {isMobile ? (
        <Box sx={{ p: { xs: 1, sm: 1.5 }, bgcolor: INK.canvas }}>
          {!viewClassId ? (
            <Paper elevation={0} sx={{ borderRadius: 2, bgcolor: "#fff", border: `1px solid ${INK.border}` }}>
              <EmptyState />
            </Paper>
          ) : studentsLoading ? (
            <Stack spacing={1}>
              {Array.from({ length: 5 }).map((_, index) => (
                <Box key={index} sx={{ height: 125, borderRadius: 2, bgcolor: "#eef0f4", animation: "studentPulse 1.5s ease-in-out infinite", "@keyframes studentPulse": { "0%": { opacity: 0.55 }, "50%": { opacity: 1 }, "100%": { opacity: 0.55 } } }} />
              ))}
            </Stack>
          ) : students.length === 0 ? (
            <Paper elevation={0} sx={{ borderRadius: 2, bgcolor: "#fff", border: `1px solid ${INK.border}` }}>
              <EmptyState type="search" search={search} onClear={() => { setSearch(""); setPage(1); }} onAdd={onAdd} />
            </Paper>
          ) : (
            <Stack spacing={1}>
              {students.map((student) => (
                <StudentMobileCard
                  key={student._id}
                  student={student}
                  onView={() => onView(student)}
                  onEdit={() => onEdit(student)}
                  onDelete={() => onDelete(student)}
                  onMarkLeft={() => onMarkLeft(student)}
                  onReactivate={() => onReactivate(student)}
                />
              ))}
            </Stack>
          )}
        </Box>
      ) : (
        <Box sx={{ width: "100%", overflowX: "auto", bgcolor: "#fff" }}>
          {!viewClassId ? (
            <EmptyState />
          ) : studentsLoading ? (
            <StudentDesktopTable students={[]} loading onView={() => {}} onEdit={() => {}} onDelete={() => {}} onMarkLeft={() => {}} onReactivate={() => {}} />
          ) : students.length === 0 ? (
            <EmptyState type="search" search={search} onClear={() => { setSearch(""); setPage(1); }} onAdd={onAdd} />
          ) : (
            <StudentDesktopTable
              students={students}
              loading={studentsLoading}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              onMarkLeft={onMarkLeft}
              onReactivate={onReactivate}
            />
          )}
        </Box>
      )}

      {viewClassId && totalStudents > 0 && (
        <PaginationBar
          page={page}
          setPage={setPage}
          rowsPerPage={rowsPerPage}
          setRowsPerPage={setRowsPerPage}
          totalPages={totalPages}
          totalStudents={totalStudents}
          fetching={studentsFetching}
          label={selectedClass ? selectedClass.className : "Student Directory"}
        />
      )}
    </Paper>
  );
}

// ============================================================
// COLLEGE DIRECTORY (program-based; client-side search over
// the fetched program roster, since that endpoint has no
// server pagination/search)
// ============================================================

function CollegeDirectory({ programs, onView, onEdit, onDelete, onMarkLeft, onReactivate, onAdd }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [programId, setProgramId] = useState("");
  const [semester, setSemester] = useState("");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useStudentsByProgram(
    programId,
    { currentSemester: semester, status: "ACTIVE" },
    { enabled: Boolean(programId) },
  );

  const allStudents = Array.isArray(data) ? data : [];

  const students = useMemo(() => {
    if (!search.trim()) return allStudents;
    const term = search.trim().toLowerCase();
    return allStudents.filter((s) => {
      return (
        s.user?.name?.toLowerCase().includes(term) ||
        s.user?.email?.toLowerCase().includes(term) ||
        s.rollNumber?.toLowerCase().includes(term)
      );
    });
  }, [allStudents, search]);

  const selectedProgram = programs.find((p) => p._id === programId);

  const clearFilters = () => {
    setProgramId("");
    setSemester("");
    setSearch("");
  };

  return (
    <Paper elevation={0} sx={{ borderRadius: { xs: 2.5, md: 3 }, border: `1px solid ${INK.border}`, overflow: "hidden", boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}>
      <Box sx={{ p: { xs: 1.5, sm: 2, md: 2.25 }, borderBottom: `1px solid ${INK.border}`, bgcolor: "#fff" }}>
        <Stack direction={{ xs: "column", lg: "row" }} justifyContent="space-between" spacing={1.5}>
          <Box>
            <Stack direction="row" alignItems="center" spacing={1}>
              <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: BRAND.college.soft, color: BRAND.college.main, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <AutoStoriesOutlinedIcon fontSize="small" />
              </Box>
              <Box>
                <Typography sx={{ fontWeight: 850, fontSize: 15, color: INK[900] }}>Student Directory</Typography>
                {selectedProgram && (
                  <Typography sx={{ fontSize: 10.5, color: INK[400], mt: 0.1 }}>
                    {selectedProgram.name} ({selectedProgram.code})
                  </Typography>
                )}
              </Box>
            </Stack>
          </Box>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ width: { xs: "100%", lg: "auto" } }}>
            <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 220 }, ...inputSx }}>
              <InputLabel>Select Program</InputLabel>
              <Select
                value={programId}
                label="Select Program"
                onChange={(e) => { setProgramId(e.target.value); setSemester(""); setSearch(""); }}
                startAdornment={
                  <InputAdornment position="start">
                    <AutoStoriesOutlinedIcon fontSize="small" color="action" />
                  </InputAdornment>
                }
              >
                <MenuItem value="">Select a program</MenuItem>
                {programs.map((p) => (
                  <MenuItem key={p._id} value={p._id}>{p.name} ({p.code})</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: { xs: "100%", sm: 140 }, ...inputSx }} disabled={!programId}>
              <InputLabel>Semester</InputLabel>
              <Select value={semester} label="Semester" onChange={(e) => setSemester(e.target.value)}>
                <MenuItem value="">All</MenuItem>
                {Array.from({ length: selectedProgram?.totalSemesters || 8 }, (_, i) => i + 1).map((s) => (
                  <MenuItem key={s} value={s}>Semester {s}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              size="small"
              value={search}
              disabled={!programId}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isMobile ? "Search..." : "Search name, email or roll..."}
              sx={{ width: { xs: "100%", sm: 240 }, ...inputSx }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              }}
            />

            {(search || programId || semester) && (
              <Button variant="outlined" onClick={clearFilters} startIcon={<FilterAltOutlinedIcon />} sx={{ textTransform: "none", borderRadius: 2, minWidth: { xs: "100%", sm: "auto" } }}>
                Clear
              </Button>
            )}
          </Stack>
        </Stack>
      </Box>

      {isMobile ? (
        <Box sx={{ p: { xs: 1, sm: 1.5 }, bgcolor: INK.canvas }}>
          {!programId ? (
            <Paper elevation={0} sx={{ borderRadius: 2, bgcolor: "#fff", border: `1px solid ${INK.border}` }}>
              <EmptyState type="class" />
            </Paper>
          ) : isLoading ? (
            <Stack spacing={1}>
              {Array.from({ length: 4 }).map((_, index) => (
                <Box key={index} sx={{ height: 125, borderRadius: 2, bgcolor: "#eef0f4" }} />
              ))}
            </Stack>
          ) : students.length === 0 ? (
            <Paper elevation={0} sx={{ borderRadius: 2, bgcolor: "#fff", border: `1px solid ${INK.border}` }}>
              <EmptyState type="search" search={search} onClear={() => setSearch("")} onAdd={onAdd} />
            </Paper>
          ) : (
            <Stack spacing={1}>
              {students.map((student) => (
                <StudentMobileCard
                  key={student._id}
                  student={student}
                  onView={() => onView(student)}
                  onEdit={() => onEdit(student)}
                  onDelete={() => onDelete(student)}
                  onMarkLeft={() => onMarkLeft(student)}
                  onReactivate={() => onReactivate(student)}
                />
              ))}
            </Stack>
          )}
        </Box>
      ) : (
        <Box sx={{ width: "100%", overflowX: "auto", bgcolor: "#fff" }}>
          {!programId ? (
            <EmptyState type="class" />
          ) : isLoading ? (
            <StudentDesktopTable students={[]} loading onView={() => {}} onEdit={() => {}} onDelete={() => {}} onMarkLeft={() => {}} onReactivate={() => {}} />
          ) : students.length === 0 ? (
            <EmptyState type="search" search={search} onClear={() => setSearch("")} onAdd={onAdd} />
          ) : (
            <StudentDesktopTable
              students={students}
              loading={isLoading}
              onView={onView}
              onEdit={onEdit}
              onDelete={onDelete}
              onMarkLeft={onMarkLeft}
              onReactivate={onReactivate}
            />
          )}
        </Box>
      )}

      {programId && students.length > 0 && (
        <Box sx={{ px: { xs: 1.5, sm: 2 }, py: 1, borderTop: `1px solid ${INK.border}`, bgcolor: INK.subtle }}>
          <Typography sx={{ fontSize: 11, color: INK[500] }}>
            Showing {students.length} student{students.length === 1 ? "" : "s"}
            {semester ? ` in Semester ${semester}` : ""}
          </Typography>
        </Box>
      )}
    </Paper>
  );
}

// ============================================================
// SHARED PAGINATION BAR
// ============================================================

function PaginationBar({ page, setPage, rowsPerPage, setRowsPerPage, totalPages, totalStudents, fetching, label }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  return (
    <Box sx={{ px: { xs: 1, sm: 1.5, md: 2 }, py: { xs: 1, sm: 1.15 }, borderTop: `1px solid ${INK.border}`, bgcolor: INK.subtle }}>
      <Stack direction={{ xs: "column", md: "row" }} alignItems={{ xs: "stretch", md: "center" }} justifyContent="space-between" spacing={{ xs: 1, md: 1.5 }}>
        <Box sx={{ minWidth: 0, display: "flex", alignItems: "center", justifyContent: { xs: "center", md: "flex-start" } }}>
          <Typography sx={{ fontSize: { xs: 10.5, sm: 11.5 }, color: INK[500], lineHeight: 1.3, whiteSpace: { xs: "normal", md: "nowrap" }, textAlign: { xs: "center", md: "left" } }}>
            <Box component="span" sx={{ fontWeight: 700, color: "#5B21B6" }}>{label}</Box>
            {" • "}
            Showing <Box component="strong" sx={{ color: INK[900] }}>{(page - 1) * rowsPerPage + 1}</Box>
            {" – "}
            <Box component="strong" sx={{ color: INK[900] }}>{Math.min(page * rowsPerPage, totalStudents)}</Box>
            {" of "}
            <Box component="strong" sx={{ color: INK[900] }}>{totalStudents}</Box>
          </Typography>
        </Box>

        <Stack direction="row" alignItems="center" justifyContent={{ xs: "center", md: "flex-end" }} spacing={{ xs: 0.75, sm: 1 }} sx={{ flexWrap: "wrap", rowGap: 0.75 }}>
          <FormControl size="small" sx={{ minWidth: 78 }}>
            <InputLabel>Rows</InputLabel>
            <Select value={rowsPerPage} label="Rows" onChange={(e) => { setRowsPerPage(Number(e.target.value)); setPage(1); }} sx={{ bgcolor: "#fff", borderRadius: 1.5 }}>
              <MenuItem value={10}>10</MenuItem>
              <MenuItem value={20}>20</MenuItem>
              <MenuItem value={50}>50</MenuItem>
              <MenuItem value={100}>100</MenuItem>
            </Select>
          </FormControl>

          <Pagination
            count={totalPages}
            page={Math.min(page, Math.max(totalPages, 1))}
            onChange={(_, value) => setPage(value)}
            disabled={fetching}
            shape="rounded"
            size="small"
            siblingCount={isMobile ? 0 : 1}
            boundaryCount={1}
            sx={{
              "& .MuiPaginationItem-root": { minWidth: 30, height: 30, fontSize: 11.5, borderRadius: 1.5, fontWeight: 600 },
              "& .Mui-selected": { bgcolor: "#6D28D9 !important", color: "#fff", "&:hover": { bgcolor: "#5B21B6 !important" } },
            }}
          />
        </Stack>
      </Stack>
    </Box>
  );
}

// ============================================================
// REPORTS PANEL — Missing Documents + Missing Aadhar
// ============================================================

function MissingDocumentsReport({ classes }) {
  const [type, setType] = useState("BIRTH_CERTIFICATE");
  const [classId, setClassId] = useState("");
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading, isFetching } = useStudentsMissingDocument({ type, classId, page, limit });
  const students = data?.students ?? [];
  const pagination = data?.pagination ?? { total: 0, totalPages: 0 };

  return (
    <Paper elevation={0} sx={{ borderRadius: { xs: 2.5, md: 3 }, border: `1px solid ${INK.border}`, overflow: "hidden", boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}>
      <Box sx={{ p: { xs: 1.5, sm: 2 }, borderBottom: `1px solid ${INK.border}`, bgcolor: "#fff" }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between">
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: "#fff7ed", color: "#c2410c", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <AssignmentLateOutlinedIcon fontSize="small" />
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: 14, color: INK[900] }}>Students Missing a Document</Typography>
          </Stack>

          <Stack direction="row" spacing={1}>
            <FormControl size="small" sx={{ minWidth: 190, ...inputSx }}>
              <InputLabel>Document Type</InputLabel>
              <Select value={type} label="Document Type" onChange={(e) => { setType(e.target.value); setPage(1); }}>
                {REQUIRED_DOCUMENT_TYPES.map((d) => (
                  <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 160, ...inputSx }}>
              <InputLabel>Class</InputLabel>
              <Select value={classId} label="Class" onChange={(e) => { setClassId(e.target.value); setPage(1); }}>
                <MenuItem value="">All Classes</MenuItem>
                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id}>{c.className}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </Stack>
      </Box>

      {isFetching && <LinearProgress sx={{ height: 2 }} />}

      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
        {isLoading ? (
          <Stack spacing={1}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Box key={i} sx={{ height: 48, borderRadius: 1.5, bgcolor: INK.subtle }} />
            ))}
          </Stack>
        ) : students.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 5 }}>
            <CheckCircleOutlinedIcon sx={{ fontSize: 34, color: "#059669", mb: 1 }} />
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: INK[700] }}>
              Everyone has this document uploaded
            </Typography>
          </Box>
        ) : (
          <Stack spacing={0.75}>
            {students.map((s) => (
              <Stack key={s._id} direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ p: 1.25, borderRadius: 2, bgcolor: "#fff", border: `1px solid ${INK.border}` }}>
                <Stack direction="row" spacing={1.25} alignItems="center" minWidth={0}>
                  <Avatar src={s.profilePhoto || undefined} sx={{ width: 34, height: 34, fontSize: 11, fontWeight: 800, bgcolor: avatarColor(s.user?.name) }}>
                    {getInitials(s.user?.name)}
                  </Avatar>
                  <Box minWidth={0}>
                    <Typography noWrap sx={{ fontSize: 12.5, fontWeight: 700 }}>{s.user?.name || "—"}</Typography>
                    <Typography noWrap sx={{ fontSize: 10.5, color: INK[400] }}>
                      {s.class?.className ? `${s.class.className}${s.section?.name ? ` - ${s.section.name}` : ""} • ` : ""}Roll {s.rollNumber ?? "—"}
                    </Typography>
                  </Box>
                </Stack>
                <Chip size="small" label={REQUIRED_DOCUMENT_TYPES.find((d) => d.value === type)?.label} color="warning" variant="outlined" sx={{ fontSize: 10, fontWeight: 700 }} />
              </Stack>
            ))}
          </Stack>
        )}
      </Box>

      {pagination.totalPages > 1 && (
        <Box sx={{ px: 2, py: 1.5, borderTop: `1px solid ${INK.border}`, display: "flex", justifyContent: "center" }}>
          <Pagination count={pagination.totalPages} page={page} onChange={(_, v) => setPage(v)} size="small" shape="rounded" />
        </Box>
      )}
    </Paper>
  );
}

function MissingAadharReport({ classes }) {
  const [type, setType] = useState("ANY");
  const [classId, setClassId] = useState("");
  const [page, setPage] = useState(1);
  const limit = 20;

  const { data, isLoading, isFetching } = useStudentsMissingAadhar({ type, classId, page, limit });
  const students = data?.students ?? [];
  const pagination = data?.pagination ?? { total: 0, totalPages: 0 };

  return (
    <Paper elevation={0} sx={{ borderRadius: { xs: 2.5, md: 3 }, border: `1px solid ${INK.border}`, overflow: "hidden", boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}>
      <Box sx={{ p: { xs: 1.5, sm: 2 }, borderBottom: `1px solid ${INK.border}`, bgcolor: "#fff" }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between">
          <Stack direction="row" spacing={1} alignItems="center">
            <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: "#fef2f2", color: "#dc2626", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <BadgeOutlinedIcon fontSize="small" />
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: 14, color: INK[900] }}>Students Missing Aadhar</Typography>
          </Stack>

          <Stack direction="row" spacing={1}>
            <FormControl size="small" sx={{ minWidth: 150, ...inputSx }}>
              <InputLabel>Missing</InputLabel>
              <Select value={type} label="Missing" onChange={(e) => { setType(e.target.value); setPage(1); }}>
                <MenuItem value="ANY">Any part</MenuItem>
                <MenuItem value="NUMBER">Number only</MenuItem>
                <MenuItem value="FRONT">Front image</MenuItem>
                <MenuItem value="BACK">Back image</MenuItem>
              </Select>
            </FormControl>

            <FormControl size="small" sx={{ minWidth: 160, ...inputSx }}>
              <InputLabel>Class</InputLabel>
              <Select value={classId} label="Class" onChange={(e) => { setClassId(e.target.value); setPage(1); }}>
                <MenuItem value="">All Classes</MenuItem>
                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id}>{c.className}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>
        </Stack>
      </Box>

      {isFetching && <LinearProgress sx={{ height: 2 }} />}

      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
        {isLoading ? (
          <Stack spacing={1}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Box key={i} sx={{ height: 48, borderRadius: 1.5, bgcolor: INK.subtle }} />
            ))}
          </Stack>
        ) : students.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 5 }}>
            <CheckCircleOutlinedIcon sx={{ fontSize: 34, color: "#059669", mb: 1 }} />
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: INK[700] }}>
              Everyone has this covered
            </Typography>
          </Box>
        ) : (
          <Stack spacing={0.75}>
            {students.map((s) => (
              <Stack key={s._id} direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ p: 1.25, borderRadius: 2, bgcolor: "#fff", border: `1px solid ${INK.border}` }}>
                <Stack direction="row" spacing={1.25} alignItems="center" minWidth={0}>
                  <Avatar src={s.profilePhoto || undefined} sx={{ width: 34, height: 34, fontSize: 11, fontWeight: 800, bgcolor: avatarColor(s.user?.name) }}>
                    {getInitials(s.user?.name)}
                  </Avatar>
                  <Box minWidth={0}>
                    <Typography noWrap sx={{ fontSize: 12.5, fontWeight: 700 }}>{s.user?.name || "—"}</Typography>
                    <Typography noWrap sx={{ fontSize: 10.5, color: INK[400] }}>
                      {s.class?.className ? `${s.class.className}${s.section?.name ? ` - ${s.section.name}` : ""} • ` : ""}Roll {s.rollNumber ?? "—"}
                    </Typography>
                  </Box>
                </Stack>
                <Stack direction="row" spacing={0.5}>
                  {!s.aadharNumber && <Chip size="small" label="No number" color="error" variant="outlined" sx={{ fontSize: 9.5 }} />}
                  {!s.aadharFrontUrl && <Chip size="small" label="No front" color="warning" variant="outlined" sx={{ fontSize: 9.5 }} />}
                  {!s.aadharBackUrl && <Chip size="small" label="No back" color="warning" variant="outlined" sx={{ fontSize: 9.5 }} />}
                </Stack>
              </Stack>
            ))}
          </Stack>
        )}
      </Box>

      {pagination.totalPages > 1 && (
        <Box sx={{ px: 2, py: 1.5, borderTop: `1px solid ${INK.border}`, display: "flex", justifyContent: "center" }}>
          <Pagination count={pagination.totalPages} page={page} onChange={(_, v) => setPage(v)} size="small" shape="rounded" />
        </Box>
      )}
    </Paper>
  );
}

function ReportsPanel({ classes }) {
  const [reportTab, setReportTab] = useState(0);

  return (
    <Box>
      <Tabs
        value={reportTab}
        onChange={(_, v) => setReportTab(v)}
        sx={{
          mb: 1.5,
          minHeight: 40,
          "& .MuiTab-root": { minHeight: 40, textTransform: "none", fontSize: 12.5, fontWeight: 700 },
        }}
      >
        <Tab label="Missing Documents" />
        <Tab label="Missing Aadhar" />
      </Tabs>

      {reportTab === 0 ? <MissingDocumentsReport classes={classes} /> : <MissingAadharReport classes={classes} />}
    </Box>
  );
}

// ============================================================
// LEFT STUDENTS PANEL
// ============================================================

function LeftStudentsPanel({ onView }) {
  const { data, isLoading } = useLeftStudents();
  const { mutate: reactivate, isPending: reactivating } = useReactivateStudent();
  const students = Array.isArray(data) ? data : [];

  return (
    <Paper elevation={0} sx={{ borderRadius: { xs: 2.5, md: 3 }, border: `1px solid ${INK.border}`, overflow: "hidden", boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}>
      <Box sx={{ p: { xs: 1.5, sm: 2 }, borderBottom: `1px solid ${INK.border}`, bgcolor: "#fff" }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: "#fff7ed", color: "#c2410c", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LogoutOutlinedIcon fontSize="small" />
          </Box>
          <Typography sx={{ fontWeight: 800, fontSize: 14, color: INK[900] }}>Left Students</Typography>
        </Stack>
      </Box>

      <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
        {isLoading ? (
          <Stack spacing={1}>
            {Array.from({ length: 4 }).map((_, i) => (
              <Box key={i} sx={{ height: 56, borderRadius: 1.5, bgcolor: INK.subtle }} />
            ))}
          </Stack>
        ) : students.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 5 }}>
            <PersonOutlineOutlinedIcon sx={{ fontSize: 34, color: INK[400], mb: 1 }} />
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: INK[700] }}>
              No students have left
            </Typography>
          </Box>
        ) : (
          <Stack spacing={0.75}>
            {students.map((s) => (
              <Stack key={s._id} direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ p: 1.25, borderRadius: 2, bgcolor: "#fff", border: `1px solid ${INK.border}` }}>
                <Stack direction="row" spacing={1.25} alignItems="center" minWidth={0} onClick={() => onView(s)} sx={{ cursor: "pointer" }}>
                  <Avatar src={s.profilePhoto || undefined} sx={{ width: 36, height: 36, fontSize: 12, fontWeight: 800, bgcolor: avatarColor(s.user?.name) }}>
                    {getInitials(s.user?.name)}
                  </Avatar>
                  <Box minWidth={0}>
                    <Typography noWrap sx={{ fontSize: 12.5, fontWeight: 700 }}>{s.user?.name || "—"}</Typography>
                    <Typography noWrap sx={{ fontSize: 10.5, color: INK[400] }}>
                      {s.leftReason ? s.leftReason : "No reason given"}
                      {s.leftDate ? ` • ${new Date(s.leftDate).toLocaleDateString()}` : ""}
                    </Typography>
                  </Box>
                </Stack>

                <Button
                  size="small"
                  variant="outlined"
                  color="success"
                  disabled={reactivating}
                  onClick={() => reactivate(s._id)}
                  startIcon={<PersonAddAlt1OutlinedIcon />}
                  sx={{ textTransform: "none", fontSize: 11, borderRadius: 1.5, flexShrink: 0 }}
                >
                  Reactivate
                </Button>
              </Stack>
            ))}
          </Stack>
        )}
      </Box>
    </Paper>
  );
}

// ============================================================
// MAIN PAGE
// ============================================================

export default function StudentsPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const { data: classes = [] } = useClasses();
  const { data: programs = [] } = usePrograms();

  const [mainTab, setMainTab] = useState(0); // 0 School, 1 College, 2 Reports, 3 Left Students

  const [createOpen, setCreateOpen] = useState(false);
  const [editStudent, setEditStudent] = useState(null);
  const [viewStudent, setViewStudent] = useState(null);
  const [deleteCandidate, setDeleteCandidate] = useState(null);
  const [markLeftCandidate, setMarkLeftCandidate] = useState(null);

  const { mutate: reactivate } = useReactivateStudent();

  const importStudentsMutation = useImportStudents();
  const exportStudentsMutation = useExportStudents();
  const excelInputRef = useRef(null);

  // FIX: naya — Import/Export dono ab ek class (aur, class mein
  // sections hon to, section) choose karne de sakte hain. Export mein
  // ye sirf us class/section tak result filter kar deta hai. Import
  // mein ye sirf fallback hai — Excel ki apni "Class Name"/"Section"
  // column ab bhi row-level override kar sakti hai (multi-class sheet
  // ke liye), lekin agar ek class choose kar li gayi hai to Excel mein
  // wo columns bharne ki zaroorat nahi padti.
  const [excelClassId, setExcelClassId] = useState("");
  const [excelSectionId, setExcelSectionId] = useState("");

  // FIX: naya — import ke baad sirf ek generic toast dikhta tha, kiska
  // naam successfully add hua aur kiska kyun fail hua wo kahin nahi
  // dikhta tha. Ab poora row-by-row breakdown (names included) is
  // dialog mein saaf dikhta hai.
  const [importResult, setImportResult] = useState(null);

  const excelSelectedClass = classes.find((c) => c._id === excelClassId) || null;
  const excelClassHasSections = Boolean(excelSelectedClass?.hasSections);

  const { data: excelSections = [], isLoading: excelSectionsLoading } = useSectionsByClass(
    excelClassHasSections ? excelClassId : undefined,
  );

  const handleExcelImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith(".xlsx") && !fileName.endsWith(".xls")) {
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    if (excelClassId) formData.append("classId", excelClassId);
    if (excelClassHasSections && excelSectionId) {
      formData.append("sectionId", excelSectionId);
    }
    importStudentsMutation.mutate(formData, {
      onSuccess: (res) => setImportResult(res?.data?.data || null),
    });
    event.target.value = "";
  };

  const handleExcelExport = () => {
    exportStudentsMutation.mutate({
      classId: excelClassId || undefined,
      sectionId: excelClassHasSections ? excelSectionId || undefined : undefined,
    });
  };

  const handleReactivate = (student) => reactivate(student._id);

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: INK.canvas, px: { xs: 0.75, sm: 1, md: 1.5, lg: 2 }, py: { xs: 0.75, sm: 1, md: 1.5 } }}>
      <Box sx={{ width: "100%", maxWidth: 1800, mx: "auto" }}>
        {/* HERO / HEADER */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: { xs: 2.5, md: 3.5 },
            p: { xs: 1.25, sm: 1.5, md: 1.75 },
            mb: 1,
            border: `1px solid ${INK.border}`,
            background: "linear-gradient(135deg,#ffffff 0%,#faf7ff 100%)",
            boxShadow: "0 1px 2px rgba(15,23,42,.04), 0 12px 32px rgba(109,40,217,.06)",
          }}
        >
          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }} justifyContent="space-between" spacing={1}>
            <Stack direction="row" alignItems="center" spacing={1} minWidth={0}>
              <Box
                sx={{
                  width: { xs: 44, sm: 50 },
                  height: { xs: 44, sm: 50 },
                  flexShrink: 0,
                  borderRadius: 2.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: BRAND.school.gradient,
                  boxShadow: "0 8px 20px rgba(109,40,217,.20)",
                }}
              >
                <SchoolIcon sx={{ color: "#fff", fontSize: { xs: 23, sm: 27 } }} />
              </Box>

              <Box minWidth={0}>
                <Typography sx={{ fontSize: { xs: 20, sm: 24, md: 28 }, fontWeight: 850, color: INK[900], lineHeight: 1.1 }}>
                  Students
                </Typography>
                <Typography sx={{ mt: 0.4, color: INK[500], fontSize: { xs: 11.5, sm: 13 } }}>
                  Manage profiles, verification, documents and records — school and college.
                </Typography>
              </Box>
            </Stack>

            <input ref={excelInputRef} type="file" accept=".xlsx,.xls" hidden onChange={handleExcelImport} />

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
              <TextField
                select
                size="small"
                label="Class (for Import/Export)"
                value={excelClassId}
                onChange={(e) => { setExcelClassId(e.target.value); setExcelSectionId(""); }}
                sx={{ minWidth: 180 }}
              >
                <MenuItem value="">All classes</MenuItem>
                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id}>{c.className}</MenuItem>
                ))}
              </TextField>

              {excelClassHasSections && (
                <TextField
                  select
                  size="small"
                  label="Section"
                  value={excelSectionId}
                  onChange={(e) => setExcelSectionId(e.target.value)}
                  disabled={excelSectionsLoading}
                  sx={{ minWidth: 140 }}
                >
                  <MenuItem value="">All sections</MenuItem>
                  {excelSections.map((s) => (
                    <MenuItem key={s._id} value={s._id}>{s.name}</MenuItem>
                  ))}
                </TextField>
              )}

              <Tooltip title={excelClassId ? "Only this class/section's students will be imported/exported" : "Import/export covers every class — Excel must then include its own Class Name/Section columns"}>
                <span>
                  <Button
                    variant="outlined"
                    startIcon={<UploadFileOutlinedIcon />}
                    onClick={() => excelInputRef.current?.click()}
                    disabled={importStudentsMutation.isPending}
                    sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
                  >
                    {importStudentsMutation.isPending ? "Importing..." : "Import Excel"}
                  </Button>
                </span>
              </Tooltip>

              <Tooltip title={excelClassId ? "Exports just this class/section" : "Exports every class, each in its own sheet inside one Excel file"}>
                <span>
                  <Button
                    variant="outlined"
                    startIcon={<DownloadOutlinedIcon />}
                    onClick={handleExcelExport}
                    disabled={exportStudentsMutation.isPending}
                    sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
                  >
                    {exportStudentsMutation.isPending ? "Exporting..." : excelClassId ? "Export Excel" : "Export All (per class)"}
                  </Button>
                </span>
              </Tooltip>

              <Button
                variant="contained"
                size={isMobile ? "medium" : "large"}
                fullWidth={isMobile}
                startIcon={<PersonAddIcon />}
                onClick={() => setCreateOpen(true)}
                sx={{ ...primaryButtonSx, bgcolor: BRAND.school.main, "&:hover": { ...primaryButtonSx["&:hover"], bgcolor: BRAND.school.main }, px: 2.25, py: 1, minWidth: { sm: 145 } }}
              >
                Add Student
              </Button>
            </Stack>
          </Stack>
        </Paper>

        {/* REAL STATS (whole institution, not just current page) */}
        <StatsOverview />

        {/* MAIN NAVIGATION */}
        <Paper elevation={0} sx={{ borderRadius: { xs: 2.5, md: 3 }, border: `1px solid ${INK.border}`, mb: 1, overflow: "hidden", boxShadow: "0 1px 2px rgba(15,23,42,.04)" }}>
          <Tabs
            value={mainTab}
            onChange={(_, v) => setMainTab(v)}
            variant={isMobile ? "scrollable" : "standard"}
            scrollButtons={isMobile ? "auto" : false}
            TabIndicatorProps={{ sx: { bgcolor: BRAND.school.main, height: 2.5 } }}
            sx={{
              px: 1,
              bgcolor: "#fff",
              minHeight: 46,
              "& .MuiTab-root": { minHeight: 46, textTransform: "none", fontSize: 12.5, fontWeight: 700, gap: 0.5, color: INK[500] },
              "& .Mui-selected": { color: `${BRAND.school.main} !important` },
            }}
          >
            <Tab icon={<SchoolIcon fontSize="small" />} iconPosition="start" label="School" />
            <Tab icon={<AutoStoriesOutlinedIcon fontSize="small" />} iconPosition="start" label="College" />
            <Tab icon={<AssignmentLateOutlinedIcon fontSize="small" />} iconPosition="start" label="Reports" />
            <Tab icon={<LogoutOutlinedIcon fontSize="small" />} iconPosition="start" label="Left Students" />
          </Tabs>
        </Paper>

        {mainTab === 0 && (
          <SchoolDirectory
            classes={classes}
            onView={setViewStudent}
            onEdit={setEditStudent}
            onDelete={setDeleteCandidate}
            onMarkLeft={setMarkLeftCandidate}
            onReactivate={handleReactivate}
            onAdd={() => setCreateOpen(true)}
          />
        )}

        {mainTab === 1 && (
          <CollegeDirectory
            programs={programs}
            onView={setViewStudent}
            onEdit={setEditStudent}
            onDelete={setDeleteCandidate}
            onMarkLeft={setMarkLeftCandidate}
            onReactivate={handleReactivate}
            onAdd={() => setCreateOpen(true)}
          />
        )}

        {mainTab === 2 && <ReportsPanel classes={classes} />}

        {mainTab === 3 && <LeftStudentsPanel onView={setViewStudent} />}
      </Box>

      <CreateStudentDialog open={createOpen} onClose={() => setCreateOpen(false)} classes={classes} programs={programs} />

      <StudentEditDialog student={editStudent} open={!!editStudent} onClose={() => setEditStudent(null)} />

      <ProfileViewDialog profile={viewStudent} type="student" open={!!viewStudent} onClose={() => setViewStudent(null)} />

      <DeleteStudentDialog student={deleteCandidate} open={!!deleteCandidate} onClose={() => setDeleteCandidate(null)} />

      <MarkLeftDialog student={markLeftCandidate} open={!!markLeftCandidate} onClose={() => setMarkLeftCandidate(null)} />

      <ImportResultDialog result={importResult} onClose={() => setImportResult(null)} />
    </Box>
  );
}

// FIX: naya — row-by-row import breakdown, student names included, so
// it's clear which rows were actually added vs. why a row failed
// (e.g. "Email already registered" — never a modification of that
// existing account, just a skipped row).
function ImportResultDialog({ result, onClose }) {
  if (!result) return null;

  const { successCount = 0, failedCount = 0, success = [], failed = [] } = result;

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={{ fontWeight: 800 }}>Import Result</DialogTitle>
      <DialogContent dividers sx={{ maxHeight: 480 }}>
        <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
          <Chip color="success" label={`${successCount} added`} size="small" />
          <Chip color={failedCount ? "error" : "default"} label={`${failedCount} failed`} size="small" />
        </Stack>

        {success.length > 0 && (
          <>
            <Typography variant="subtitle2" fontWeight={800} sx={{ mb: 1 }}>Added</Typography>
            <Table size="small" sx={{ mb: 2 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Class</TableCell>
                  <TableCell>Roll No</TableCell>
                  <TableCell>Login Password</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {success.map((row, i) => (
                  <TableRow key={`${row.studentId || i}`}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.className}{row.section ? ` - ${row.section}` : ""}</TableCell>
                    <TableCell>{row.rollNumber}</TableCell>
                    <TableCell>{row.password}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}

        {failed.length > 0 && (
          <>
            <Typography variant="subtitle2" fontWeight={800} color="error" sx={{ mb: 1 }}>Failed</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Row</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Reason</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {failed.map((row, i) => (
                  <TableRow key={`${row.row}-${i}`}>
                    <TableCell>{row.row}</TableCell>
                    <TableCell>{row.name || "—"}</TableCell>
                    <TableCell>{row.error}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} variant="contained">Close</Button>
      </DialogActions>
    </Dialog>
  );
}
