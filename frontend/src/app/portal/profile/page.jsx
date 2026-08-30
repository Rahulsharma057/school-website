"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";

import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CloseIcon from "@mui/icons-material/Close";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";

import {
  useMyStudentProfile,
  useUpdateMyStudentProfile,
  useUploadMyStudentProfilePhoto,
  useUploadMyStudentAadhar,
  useDownloadMyStudentProfile,
  useUploadMyStudentDocument,
} from "@/hooks/useStudent";

import {
  useMyTeacherProfile,
  useUpdateMyTeacherProfile,
  useUploadMyTeacherProfilePhoto,
  useUploadMyTeacherDocument,
} from "@/hooks/useTeacher";

import { downloadFile, isImageUrl } from "@/utils/downloadFile";

// ======================================================
// THEME TOKENS — same purple scale used on the admin
// Students page, so the self-service profile matches it.
// ======================================================

const PURPLE = {
  50: "#F5F3FF",
  100: "#EDE9FE",
  200: "#DDD6FE",
  500: "#8B5CF6",
  600: "#7C3AED",
  700: "#6D28D9",
  800: "#5B21B6",
  ink: "#1F1530",
  muted: "#6B7280",
  border: "#E5E7EB",
  bg: "#F8F7FC",
};

const SEMANTIC = {
  success: "#059669",
  successBg: "#ECFDF5",
  warning: "#D97706",
  warningBg: "#FFFBEB",
  danger: "#DC2626",
  dangerBg: "#FEF2F2",
  info: "#2563EB",
  infoBg: "#EFF6FF",
};

const PROFILE_STATUS_STYLE = {
  PENDING: {
    color: SEMANTIC.warning,
    bg: SEMANTIC.warningBg,
    label: "Pending review",
  },
  SUBMITTED: { color: SEMANTIC.info, bg: SEMANTIC.infoBg, label: "Submitted" },
  VERIFIED: {
    color: SEMANTIC.success,
    bg: SEMANTIC.successBg,
    label: "Verified",
  },
  REJECTED: {
    color: SEMANTIC.danger,
    bg: SEMANTIC.dangerBg,
    label: "Rejected",
  },
};

// Shared validation, mirrors the backend regexes exactly
// (StudentProfile / models) so the client rejects the same
// values the server would.
const PHONE_REGEX = /^[6-9]\d{9}$/;
const AADHAR_REGEX = /^\d{12}$/;
const PINCODE_REGEX = /^[1-9]\d{5}$/;

const getInitials = (name = "") => {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("") || "U"
  );
};

const formatDate = (date) => {
  if (!date) return "—";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateInput = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
};

const safeValue = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
};

const safeFileName = (name, suffix) => {
  return `${(name || "profile").replace(/[^a-z0-9]/gi, "_")}_${suffix}`;
};

const MAX_PHOTO_SIZE_MB = 5;
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const validatePhotoFile = (file) => {
  if (!file) return "";
  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    return "Only JPG, PNG or WEBP images are allowed.";
  }
  if (file.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
    return "Image must be smaller than 5MB.";
  }
  return "";
};

const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/jpg",
];
const MAX_DOCUMENT_SIZE_MB = 5;

const validateDocumentFile = (file) => {
  if (!file) return "";
  if (!ALLOWED_DOCUMENT_TYPES.includes(file.type)) {
    return "Only PDF, JPG or PNG files are allowed.";
  }
  if (file.size > MAX_DOCUMENT_SIZE_MB * 1024 * 1024) {
    return "Document must be smaller than 5MB.";
  }
  return "";
};

const SINGLE_TEACHER_DOC_LABELS = {
  aadharCard: "Aadhar Card",
  panCard: "PAN Card",
  resume: "Resume",
  offerLetter: "Offer Letter",
  joiningLetter: "Joining Letter",
  appointmentLetter: "Appointment Letter",
};

function flattenTeacherDocuments(documents) {
  if (!documents) return [];

  const items = [];

  for (const [key, label] of Object.entries(SINGLE_TEACHER_DOC_LABELS)) {
    const doc = documents[key];
    if (doc?.url) {
      items.push({ id: key, url: doc.url, title: label });
    }
  }

  (documents.degreeCertificates || []).forEach((doc, i) => {
    if (doc?.url) {
      items.push({
        id: doc._id || `degree-${i}`,
        url: doc.url,
        title: "Degree Certificate",
      });
    }
  });

  (documents.experienceCertificates || []).forEach((doc, i) => {
    if (doc?.url) {
      items.push({
        id: doc._id || `experience-${i}`,
        url: doc.url,
        title: "Experience Certificate",
      });
    }
  });

  (documents.otherDocuments || []).forEach((doc, i) => {
    if (doc?.url) {
      items.push({
        id: doc._id || `other-${i}`,
        url: doc.url,
        title: doc.name || "Other Document",
      });
    }
  });

  return items;
}

// ======================================================
// SECTION CARD
// ======================================================

function SectionCard({ icon, title, subtitle, action, children }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.75, sm: 2.5, md: 3 },
        borderRadius: { xs: 2.5, md: 3 },
        border: `1px solid ${PURPLE.border}`,
        backgroundColor: "#fff",
        mb: { xs: 2, md: 2.5 },
        boxShadow: "0 2px 10px rgba(31,21,48,0.03)",
      }}
    >
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={{ xs: 1.5, sm: 2 }}
        alignItems={{ xs: "stretch", sm: "center" }}
        justifyContent="space-between"
        sx={{ mb: 2 }}
      >
        <Stack
          direction="row"
          spacing={1.25}
          alignItems="center"
          sx={{ minWidth: 0 }}
        >
          <Box
            sx={{
              width: 38,
              height: 38,
              minWidth: 38,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: PURPLE[100],
              color: PURPLE[700],
            }}
          >
            {icon}
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: 15, sm: 16 },
                fontWeight: 700,
                color: PURPLE.ink,
              }}
            >
              {title}
            </Typography>

            {subtitle && (
              <Typography
                sx={{
                  fontSize: 12.5,
                  color: PURPLE.muted,
                  mt: 0.25,
                  lineHeight: 1.4,
                }}
              >
                {subtitle}
              </Typography>
            )}
          </Box>
        </Stack>

        {action && (
          <Box
            sx={{
              alignSelf: { xs: "flex-start", sm: "center" },
              width: { xs: "100%", sm: "auto" },
            }}
          >
            {action}
          </Box>
        )}
      </Stack>

      <Divider sx={{ mb: 2.5, borderColor: PURPLE.border }} />

      {children}
    </Paper>
  );
}

function ReadField({ label, value, icon }) {
  const displayValue = safeValue(value);

  return (
    <Box
      sx={{
        p: { xs: 1.25, sm: 1.5 },
        borderRadius: 2,
        backgroundColor: "#FAFAFC",
        border: `1px solid ${PURPLE.border}`,
        minHeight: 66,
        transition: "all .2s ease",
        "&:hover": { borderColor: PURPLE[200], backgroundColor: PURPLE[50] },
      }}
    >
      <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mb: 0.5 }}>
        {icon && (
          <Box sx={{ display: "flex", color: PURPLE.muted }}>{icon}</Box>
        )}
        <Typography
          sx={{
            fontSize: 11.5,
            color: PURPLE.muted,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: 0.25,
          }}
        >
          {label}
        </Typography>
      </Stack>

      <Typography
        sx={{
          fontSize: 14,
          fontWeight: 600,
          color: displayValue === "—" ? "#9ca3af" : "#1f2937",
          wordBreak: "break-word",
          lineHeight: 1.45,
        }}
      >
        {displayValue}
      </Typography>
    </Box>
  );
}

function SubHeading({ children }) {
  return (
    <Typography
      sx={{
        fontSize: 12.5,
        fontWeight: 800,
        color: PURPLE[700],
        mb: 1,
        mt: 0.5,
      }}
    >
      {children}
    </Typography>
  );
}

// ======================================================
// LOCKED CHIP — replaces the Edit button once a profile
// is VERIFIED. There's no "unverify" action here on
// purpose — that's an admin-only action, a student can't
// self-unverify, so all this can do is explain why editing
// is off and point them at the school office.
// ======================================================

function VerifiedLockChip() {
  return (
    <Tooltip title="Your profile has been verified by the school. Contact the school office to request changes.">
      <Chip
        size="small"
        icon={<LockOutlinedIcon sx={{ fontSize: "15px !important" }} />}
        label="Verified — locked"
        sx={{
          height: 30,
          fontWeight: 700,
          fontSize: 12,
          bgcolor: SEMANTIC.successBg,
          color: SEMANTIC.success,
          "& .MuiChip-icon": { color: SEMANTIC.success },
        }}
      />
    </Tooltip>
  );
}

function ProfileHeader({ profile, type }) {
  const name = profile?.user?.name || "User";
  const email = profile?.user?.email || "";
  const isStudent = type === "student";
  const verification = PROFILE_STATUS_STYLE[profile?.profileStatus];

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 1.75, sm: 2.5, md: 3 },
        borderRadius: { xs: 2.5, md: 3 },
        border: `1px solid ${PURPLE.border}`,
        mb: { xs: 2, md: 2.5 },
        overflow: "hidden",
        position: "relative",
        background: `linear-gradient(135deg,#fff 0%,${PURPLE[50]} 100%)`,
      }}
    >
      <Box
        sx={{
          position: "absolute",
          width: { xs: 130, sm: 180 },
          height: { xs: 130, sm: 180 },
          borderRadius: "50%",
          backgroundColor: PURPLE[700],
          opacity: 0.05,
          right: { xs: -60, sm: -70 },
          top: { xs: -60, sm: -80 },
        }}
      />

      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={{ xs: 2, sm: 2.5 }}
        alignItems={{ xs: "flex-start", sm: "center" }}
        sx={{ position: "relative" }}
      >
        <Avatar
          src={profile?.profilePhoto || undefined}
          alt={name}
          sx={{
            width: { xs: 72, sm: 82 },
            height: { xs: 72, sm: 82 },
            fontSize: { xs: 24, sm: 28 },
            fontWeight: 700,
            bgcolor: PURPLE[700],
            border: "4px solid #fff",
            boxShadow: "0 4px 15px rgba(109,40,217,.22)",
            flexShrink: 0,
          }}
        >
          {getInitials(name)}
        </Avatar>

        <Box sx={{ minWidth: 0, flex: 1, width: "100%" }}>
          <Typography
            sx={{
              fontSize: { xs: 21, sm: 24, md: 26 },
              lineHeight: 1.2,
              fontWeight: 750,
              color: PURPLE.ink,
              wordBreak: "break-word",
            }}
          >
            {name}
          </Typography>

          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            sx={{ mt: 0.75, color: PURPLE.muted, minWidth: 0 }}
          >
            <EmailOutlinedIcon sx={{ fontSize: 16, flexShrink: 0 }} />
            <Typography
              sx={{
                fontSize: 13,
                color: PURPLE.muted,
                overflow: "hidden",
                textOverflow: "ellipsis",
                wordBreak: "break-word",
              }}
            >
              {email || "No email available"}
            </Typography>
          </Stack>

          <Stack
            direction="row"
            spacing={0.75}
            useFlexGap
            flexWrap="wrap"
            sx={{ mt: 1.5 }}
          >
            <Chip
              size="small"
              icon={<PersonOutlineOutlinedIcon />}
              label={isStudent ? "Student" : "Teacher"}
              sx={{
                height: 28,
                fontWeight: 600,
                backgroundColor: PURPLE[100],
                color: PURPLE[700],
                "& .MuiChip-icon": { color: PURPLE[700], fontSize: 17 },
              }}
            />

            {isStudent && (
              <>
                <Chip
                  size="small"
                  label={`${safeValue(profile?.class?.className)} - ${safeValue(profile?.class?.section)}`}
                  variant="outlined"
                  sx={{ height: 28, fontWeight: 600, borderColor: PURPLE[200] }}
                />

                <Chip
                  size="small"
                  label={`Roll No. ${safeValue(profile?.rollNumber)}`}
                  variant="outlined"
                  sx={{ height: 28, fontWeight: 600, borderColor: PURPLE[200] }}
                />
              </>
            )}

            {!isStudent && profile?.qualification && (
              <Chip
                size="small"
                label={profile.qualification}
                variant="outlined"
                sx={{ height: 28, fontWeight: 600, borderColor: PURPLE[200] }}
              />
            )}

            {!isStudent && profile?.classTeacherOf?.className && (
              <Chip
                size="small"
                variant="outlined"
                label={`Class Teacher: ${profile.classTeacherOf.className} - ${profile.classTeacherOf.section || "—"}`}
                sx={{
                  height: 28,
                  fontWeight: 600,
                  borderColor: PURPLE[200],
                  maxWidth: { xs: "100%", sm: "none" },
                  "& .MuiChip-label": {
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  },
                }}
              />
            )}

            <Chip
              size="small"
              label={profile?.status || "—"}
              color={profile?.status === "ACTIVE" ? "success" : "default"}
              sx={{ height: 28, fontWeight: 600 }}
            />

            {verification && (
              <Chip
                size="small"
                icon={
                  profile?.profileStatus === "VERIFIED" ? (
                    <VerifiedOutlinedIcon
                      sx={{ fontSize: "15px !important" }}
                    />
                  ) : undefined
                }
                label={verification.label}
                sx={{
                  height: 28,
                  fontWeight: 600,
                  bgcolor: verification.bg,
                  color: verification.color,
                  "& .MuiChip-icon": { color: verification.color },
                }}
              />
            )}
          </Stack>
        </Box>
      </Stack>
    </Paper>
  );
}

function ProfilePhotoUploader({ currentUrl, name, onUpload, isUploading }) {
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const error = validatePhotoFile(file);
    if (error) {
      setLocalError(error);
      return;
    }

    setLocalError("");
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    onUpload(file);
  };

  const displayUrl = previewUrl || currentUrl;

  return (
    <Box
      sx={{
        mt: 0.5,
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        p: 1.5,
        borderRadius: 2,
        backgroundColor: "#FAFAFC",
        border: `1px solid ${PURPLE.border}`,
        flexWrap: "wrap",
      }}
    >
      <Avatar
        src={displayUrl || undefined}
        alt={name || "Profile"}
        sx={{ width: 56, height: 56, bgcolor: PURPLE[700], flexShrink: 0 }}
      >
        {getInitials(name)}
      </Avatar>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#1f2937" }}>
          Profile photo
        </Typography>
        <Typography
          sx={{
            fontSize: 12,
            color: localError ? SEMANTIC.danger : PURPLE.muted,
            mt: 0.25,
          }}
        >
          {localError ||
            "JPG, PNG or WEBP, up to 5MB. Not affected by profile lock."}
        </Typography>
      </Box>

      <input
        ref={fileInputRef}
        type="file"
        hidden
        accept="image/png,image/jpeg,image/webp"
        onChange={handleChange}
      />

      <Button
        size="small"
        variant="outlined"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        startIcon={
          isUploading ? (
            <CircularProgress size={14} color="inherit" />
          ) : (
            <PhotoCameraOutlinedIcon fontSize="small" />
          )
        }
        sx={{
          textTransform: "none",
          fontWeight: 600,
          borderRadius: 1.5,
          borderColor: PURPLE[200],
          color: PURPLE[700],
          "&:hover": { borderColor: PURPLE[700], backgroundColor: PURPLE[50] },
        }}
      >
        {isUploading ? "Uploading..." : "Change Photo"}
      </Button>
    </Box>
  );
}
function DocumentUploader({ title, description, onUpload, isUploading }) {
  const inputRef = useRef(null);
  const [error, setError] = useState("");
  const [type, setType] = useState("OTHER");
  const [label, setLabel] = useState("");
  const [selectedFiles, setSelectedFiles] = useState([]);

  const DOC_TYPES = [
    "BIRTH_CERTIFICATE",
    "TRANSFER_CERTIFICATE",
    "MARKSHEET",
    "CASTE_CERTIFICATE",
    "MEDICAL_CERTIFICATE",
    "OTHER",
  ];

  const MAX_FILES = 5;

  const handleFileSelect = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    if (files.length > MAX_FILES) {
      setError(`You can upload up to ${MAX_FILES} files at once.`);
      return;
    }

    for (const file of files) {
      const validationError = validateDocumentFile(file);
      if (validationError) {
        setError(`${file.name}: ${validationError}`);
        return;
      }
    }

    setError("");
    setSelectedFiles(files);
  };

  const removeFile = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = () => {
    if (!selectedFiles.length) return;

    if (type === "OTHER" && !label.trim()) {
      setError("Label is required for 'Other' document type.");
      return;
    }

    setError("");
    const formData = new FormData();

    // Matches documentUpload.array("files", 5) in the route
    selectedFiles.forEach((file) => {
      formData.append("files", file);
    });

    formData.append("type", type);
    if (type === "OTHER") formData.append("label", label.trim());

    onUpload(formData);
    setSelectedFiles([]);
  };

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2,
        border: `1px solid ${PURPLE.border}`,
        backgroundColor: "#FAFAFC",
      }}
    >
      <Stack spacing={1.25}>
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 1.5,
              backgroundColor: PURPLE[100],
              color: PURPLE[700],
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <DescriptionOutlinedIcon fontSize="small" />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#1f2937" }}>
              {title}
            </Typography>
            <Typography
              sx={{
                fontSize: 12,
                color: error ? SEMANTIC.danger : PURPLE.muted,
                mt: 0.25,
              }}
            >
              {error || description || "PDF, JPG or PNG up to 5MB each — up to 5 files"}
            </Typography>
          </Box>
        </Stack>

        <TextField
          select
          size="small"
          label="Document Type"
          SelectProps={{ native: true }}
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setError("");
          }}
        >
          {DOC_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, " ")}
            </option>
          ))}
        </TextField>

        {type === "OTHER" && (
          <TextField
            size="small"
            label="Label"
            placeholder="e.g. Sports Certificate"
            value={label}
            onChange={(e) => {
              setLabel(e.target.value);
              setError("");
            }}
          />
        )}

        <input
          ref={inputRef}
          hidden
          type="file"
          multiple
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={handleFileSelect}
        />

        <Button
          size="small"
          fullWidth
          variant="outlined"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          startIcon={<CloudUploadOutlinedIcon fontSize="small" />}
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 1.5,
            borderColor: PURPLE[200],
            color: PURPLE[700],
            "&:hover": { borderColor: PURPLE[700], backgroundColor: PURPLE[50] },
          }}
        >
          {selectedFiles.length
            ? `${selectedFiles.length} file(s) selected`
            : "Choose Files"}
        </Button>

        {selectedFiles.length > 0 && (
          <Stack spacing={0.5}>
            {selectedFiles.map((file, i) => (
              <Stack
                key={`${file.name}-${i}`}
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                sx={{
                  px: 1,
                  py: 0.5,
                  borderRadius: 1,
                  bgcolor: PURPLE[50],
                }}
              >
                <Typography noWrap sx={{ fontSize: 11.5, color: "#1f2937" }}>
                  {file.name}
                </Typography>
                <IconButton size="small" onClick={() => removeFile(i)}>
                  <CloseIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </Stack>
            ))}

            <Button
              size="small"
              fullWidth
              variant="contained"
              onClick={handleUpload}
              disabled={isUploading}
              startIcon={
                isUploading ? (
                  <CircularProgress size={13} color="inherit" />
                ) : (
                  <CloudUploadOutlinedIcon sx={{ fontSize: 15 }} />
                )
              }
              sx={{
                textTransform: "none",
                fontWeight: 700,
                borderRadius: 1.5,
                boxShadow: "none",
                backgroundColor: PURPLE[700],
                "&:hover": { backgroundColor: PURPLE[800] },
              }}
            >
              {isUploading ? "Uploading..." : "Upload"}
            </Button>
          </Stack>
        )}
      </Stack>
    </Box>
  );
}
function EditActions({
  editing,
  isPending,
  isLocked,
  onEdit,
  onCancel,
  onSave,
}) {
  if (isLocked) {
    return <VerifiedLockChip />;
  }

  if (!editing) {
    return (
      <Button
        size="small"
        variant="outlined"
        startIcon={<EditOutlinedIcon />}
        onClick={onEdit}
        sx={{
          textTransform: "none",
          fontWeight: 600,
          borderRadius: 1.5,
          px: 2,
          width: { xs: "100%", sm: "auto" },
          borderColor: PURPLE[200],
          color: PURPLE[700],
          "&:hover": { borderColor: PURPLE[700], backgroundColor: PURPLE[50] },
        }}
      >
        Edit
      </Button>
    );
  }

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{ width: { xs: "100%", sm: "auto" } }}
    >
      <Tooltip title="Cancel">
        <span>
          <IconButton
            size="small"
            onClick={onCancel}
            disabled={isPending}
            sx={{ border: `1px solid ${PURPLE.border}`, borderRadius: 1.5 }}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>

      <Button
        size="small"
        variant="contained"
        startIcon={
          isPending ? (
            <CircularProgress size={15} color="inherit" />
          ) : (
            <SaveOutlinedIcon />
          )
        }
        onClick={onSave}
        disabled={isPending}
        sx={{
          textTransform: "none",
          fontWeight: 600,
          borderRadius: 1.5,
          boxShadow: "none",
          px: 2,
          flex: { xs: 1, sm: "initial" },
          backgroundColor: PURPLE[700],
          "&:hover": { backgroundColor: PURPLE[800] },
        }}
      >
        {isPending ? "Saving..." : "Save Changes"}
      </Button>
    </Stack>
  );
}

// ======================================================
// DOCUMENT PREVIEW CARD
//
// Shows an actual image thumbnail when the file is a photo
// (Aadhar front/back almost always are), so you can tell
// what's uploaded without opening it. Falls back to a file
// icon for PDFs. "View" opens the file as-is; "Save" forces
// an actual download via the downloadFile() utility instead
// of relying on the browser's default link behavior, which
// varies by file type and browser.
// ======================================================

function DocumentPreviewCard({ url, title, downloadName }) {
  const [downloading, setDownloading] = useState(false);

  if (!url) return null;

  const isImage = isImageUrl(url);

  const handleDownload = async () => {
    try {
      setDownloading(true);
      await downloadFile(url, downloadName || title);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Box
      sx={{
        height: "100%",
        borderRadius: 2,
        border: `1px solid ${PURPLE.border}`,
        overflow: "hidden",
        bgcolor: "#fff",
        transition: "all .2s ease",
        "&:hover": {
          borderColor: PURPLE[200],
          boxShadow: "0 6px 18px rgba(31,21,48,.08)",
        },
      }}
    >
      <Box
        onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
        sx={{
          height: 110,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          bgcolor: PURPLE[50],
          backgroundImage: isImage ? `url(${url})` : "none",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {!isImage && (
          <Box
            sx={{
              width: 46,
              height: 46,
              borderRadius: 2,
              bgcolor: PURPLE[100],
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <DescriptionOutlinedIcon
              sx={{ fontSize: 24, color: PURPLE[700] }}
            />
          </Box>
        )}
      </Box>

      <Box sx={{ p: 1.1 }}>
        <Typography
          noWrap
          sx={{ fontSize: 12, fontWeight: 700, color: "#1f2937", mb: 1 }}
        >
          {title}
        </Typography>

        <Stack direction="row" spacing={0.75}>
          <Button
            size="small"
            fullWidth
            variant="outlined"
            onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
            sx={{
              textTransform: "none",
              fontSize: 11,
              borderRadius: 1.5,
              borderColor: PURPLE[200],
              color: PURPLE[700],
              "&:hover": {
                borderColor: PURPLE[700],
                backgroundColor: PURPLE[50],
              },
            }}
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
                <CircularProgress size={11} color="inherit" />
              ) : (
                <DownloadOutlinedIcon sx={{ fontSize: 13 }} />
              )
            }
            sx={{
              textTransform: "none",
              fontSize: 11,
              borderRadius: 1.5,
              backgroundColor: PURPLE[700],
              "&:hover": { backgroundColor: PURPLE[800] },
            }}
          >
            {downloading ? "..." : "Save"}
          </Button>
        </Stack>
      </Box>
    </Box>
  );
}

// Same footprint as DocumentPreviewCard, shown in the Aadhar
// front/back slot when that side hasn't been uploaded yet —
// keeps the two cards aligned in the grid instead of the row
// collapsing to one card when only one side exists.
function MissingDocPlaceholder({ label }) {
  return (
    <Box
      sx={{
        height: "100%",
        minHeight: 168,
        borderRadius: 2,
        border: `1.5px dashed ${PURPLE[200]}`,
        bgcolor: PURPLE[50],
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 0.5,
        p: 1.5,
        textAlign: "center",
      }}
    >
      <DescriptionOutlinedIcon sx={{ fontSize: 22, color: PURPLE[300] }} />
      <Typography sx={{ fontSize: 11.5, fontWeight: 700, color: PURPLE.muted }}>
        {label}
      </Typography>
      <Typography sx={{ fontSize: 10.5, color: "#9ca3af" }}>
        Not uploaded yet
      </Typography>
    </Box>
  );
}

// ======================================================
// STUDENT — form fields now match StudentProfile's
// SELF_EDITABLE_FIELDS exactly:
//   dateOfBirth, phone, address, bloodGroup, profilePhoto,
//   bio, emergencyContact, previousSchool, transportMode,
//   busRoute, medicalConditions, aadharNumber, fatherName,
//   motherName, guardianOccupation, category, religion,
//   nationality
// Only truly admin-only fields (admissionNumber,
// admissionDate, house, parent, class, rollNumber, status)
// stay in the read-only "Official Details" card below.
// ======================================================

const createStudentForm = (profile) => ({
  phone: profile?.phone || "",
  dateOfBirth: toDateInput(profile?.dateOfBirth),
  bloodGroup: profile?.bloodGroup || "",
  bio: profile?.bio || "",
  previousSchool: profile?.previousSchool || "",
  transportMode: profile?.transportMode || "",
  busRoute: profile?.busRoute || "",
  medicalConditions: profile?.medicalConditions || "",
  aadharNumber: profile?.aadharNumber || "",
  fatherName: profile?.fatherName || "",
  motherName: profile?.motherName || "",
  guardianOccupation: profile?.guardianOccupation || "",
  category: profile?.category || "",
  religion: profile?.religion || "",
  nationality: profile?.nationality || "",

  address: {
    street: profile?.address?.street || "",
    city: profile?.address?.city || "",
    state: profile?.address?.state || "",
    pincode: profile?.address?.pincode || "",
  },

  emergencyContact: {
    name: profile?.emergencyContact?.name || "",
    phone: profile?.emergencyContact?.phone || "",
    relation: profile?.emergencyContact?.relation || "",
  },
});

const validateStudentForm = (form) => {
  const errors = {};

  const phone = form.phone.trim();
  const emergencyPhone = form.emergencyContact.phone.trim();
  const pincode = form.address.pincode.trim();
  const bio = form.bio.trim();
  const aadhar = form.aadharNumber.trim();

  if (phone && !PHONE_REGEX.test(phone)) {
    errors.phone = "Enter a valid 10-digit mobile number.";
  }

  if (bio.length > 300) {
    errors.bio = "Bio cannot be more than 300 characters.";
  }

  if (aadhar && !AADHAR_REGEX.test(aadhar)) {
    errors.aadharNumber = "Aadhar must be exactly 12 digits.";
  }

  if (emergencyPhone && !PHONE_REGEX.test(emergencyPhone)) {
    errors.emergencyPhone = "Enter a valid 10-digit emergency phone number.";
  }

  if (pincode && !PINCODE_REGEX.test(pincode)) {
    errors.pincode = "Enter a valid 6-digit pincode.";
  }

  if (form.dateOfBirth) {
    const dob = new Date(form.dateOfBirth);
    if (dob > new Date()) {
      errors.dateOfBirth = "Date of birth cannot be in the future.";
    }
  }

  return errors;
};

function StudentProfileView() {
  const { data: profile, isLoading, isError } = useMyStudentProfile();
  const { mutate: updateProfile, isPending } = useUpdateMyStudentProfile();
  const { mutate: uploadPhoto, isPending: isUploadingPhoto } =
    useUploadMyStudentProfilePhoto();
  const { mutate: uploadAadhar, isPending: isUploadingAadhar } =
    useUploadMyStudentAadhar();
  const { mutate: downloadProfile, isPending: isDownloading } =
    useDownloadMyStudentProfile();
  const { mutate: uploadDocument, isPending: isUploadingDocument } =
    useUploadMyStudentDocument();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(() => createStudentForm(null));
  const [formErrors, setFormErrors] = useState({});

  const [aadharFront, setAadharFront] = useState(null);
  const [aadharBack, setAadharBack] = useState(null);
  const [aadharError, setAadharError] = useState("");

  useEffect(() => {
    if (!profile || editing) return;
    setForm(createStudentForm(profile));
  }, [profile, editing]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormErrors((prev) => ({ ...prev, [name]: "" }));
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleNestedChange = (section, field, value) => {
    setFormErrors((prev) => ({
      ...prev,
      ...(section === "emergencyContact" && field === "phone"
        ? { emergencyPhone: "" }
        : {}),
      ...(section === "address" && field === "pincode" ? { pincode: "" } : {}),
    }));

    setForm((prev) => ({
      ...prev,
      [section]: { ...prev[section], [field]: value },
    }));
  };

  const handleEdit = () => {
    if (!profile) return;
    setForm(createStudentForm(profile));
    setFormErrors({});
    setEditing(true);
  };

  const handleCancel = () => {
    setForm(createStudentForm(profile));
    setFormErrors({});
    setEditing(false);
  };

  const handlePhotoUpload = (file) => {
    const formData = new FormData();
    formData.append("file", file);
    uploadPhoto(formData);
  };

  const handleAadharFileSelect = (side, file) => {
    if (!file) return;

    const validationError = validateDocumentFile(file);
    if (validationError) {
      setAadharError(validationError);
      return;
    }

    setAadharError("");
    if (side === "front") setAadharFront(file);
    if (side === "back") setAadharBack(file);
  };

  const handleAadharUpload = () => {
    if (!aadharFront && !aadharBack) return;

    const formData = new FormData();
    if (aadharFront) formData.append("aadharFront", aadharFront);
    if (aadharBack) formData.append("aadharBack", aadharBack);

    uploadAadhar(formData, {
      onSuccess: () => {
        setAadharFront(null);
        setAadharBack(null);
      },
    });
  };

  const handleDocumentUpload = (formData) => {
    uploadDocument(formData);
  };

  const handleSave = () => {
    if (isPending) return;

    const errors = validateStudentForm(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      phone: form.phone.trim(),
      dateOfBirth: form.dateOfBirth || undefined,
      bloodGroup: form.bloodGroup.trim(),
      bio: form.bio.trim(),
      previousSchool: form.previousSchool.trim(),
      transportMode: form.transportMode,
      busRoute: form.transportMode === "SCHOOL_BUS" ? form.busRoute.trim() : "",
      medicalConditions: form.medicalConditions.trim(),
      aadharNumber: form.aadharNumber.trim(),
      fatherName: form.fatherName.trim(),
      motherName: form.motherName.trim(),
      guardianOccupation: form.guardianOccupation.trim(),
      category: form.category,
      religion: form.religion.trim(),
      nationality: form.nationality.trim(),

      address: {
        street: form.address.street.trim(),
        city: form.address.city.trim(),
        state: form.address.state.trim(),
        pincode: form.address.pincode.trim(),
      },

      emergencyContact: {
        name: form.emergencyContact.name.trim(),
        phone: form.emergencyContact.phone.trim(),
        relation: form.emergencyContact.relation.trim(),
      },
    };

    updateProfile(payload, {
      onSuccess: () => {
        setEditing(false);
        setFormErrors({});
      },
    });
  };

  if (isLoading) return <ProfileLoading />;
  if (isError || !profile) return <ProfileError />;

  const isLocked = profile.profileStatus === "VERIFIED";

  return (
    <Box>
      <ProfileHeader profile={profile} type="student" />

      {isLocked && (
        <Alert
          severity="success"
          icon={<VerifiedOutlinedIcon fontSize="small" />}
          sx={{
            mb: 2,
            borderRadius: 2,
            bgcolor: SEMANTIC.successBg,
            color: SEMANTIC.success,
            "& .MuiAlert-icon": { color: SEMANTIC.success },
          }}
        >
          Your profile is verified. To change any detail below, ask the school
          office to unverify it first.
        </Alert>
      )}

      <SectionCard
        icon={<EditOutlinedIcon fontSize="small" />}
        title="Your Details"
        subtitle="You can update these details yourself"
        action={
          <EditActions
            editing={editing}
            isPending={isPending}
            isLocked={isLocked}
            onEdit={handleEdit}
            onCancel={handleCancel}
            onSave={handleSave}
          />
        }
      >
        {Object.values(formErrors).some(Boolean) && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
            Please fix the highlighted fields.
          </Alert>
        )}

        <ProfilePhotoUploader
          currentUrl={profile.profilePhoto}
          name={profile?.user?.name}
          onUpload={handlePhotoUpload}
          isUploading={isUploadingPhoto}
        />

        <Box sx={{ mt: 2.5 }}>
          {editing ? (
            <Stack spacing={2.5}>
              {/* PERSONAL */}
              <Box>
                <SubHeading>Personal</SubHeading>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Phone"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      error={Boolean(formErrors.phone)}
                      helperText={formErrors.phone || "10-digit mobile number"}
                      inputProps={{ maxLength: 10, inputMode: "numeric" }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="date"
                      label="Date of Birth"
                      name="dateOfBirth"
                      InputLabelProps={{ shrink: true }}
                      value={form.dateOfBirth}
                      onChange={handleChange}
                      error={Boolean(formErrors.dateOfBirth)}
                      helperText={formErrors.dateOfBirth}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      select
                      SelectProps={{ native: true }}
                      label="Blood Group"
                      name="bloodGroup"
                      value={form.bloodGroup}
                      onChange={handleChange}
                    >
                      <option value="">Select Blood Group</option>
                      {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(
                        (group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ),
                      )}
                    </TextField>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Nationality"
                      name="nationality"
                      value={form.nationality}
                      onChange={handleChange}
                    />
                  </Grid>

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Bio"
                      name="bio"
                      value={form.bio}
                      onChange={handleChange}
                      error={Boolean(formErrors.bio)}
                      multiline
                      minRows={3}
                      inputProps={{ maxLength: 300 }}
                      helperText={formErrors.bio || `${form.bio.length}/300`}
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* FAMILY & IDENTITY */}
              <Box>
                <SubHeading>Family & Identity</SubHeading>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Father's Name"
                      name="fatherName"
                      value={form.fatherName}
                      onChange={handleChange}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Mother's Name"
                      name="motherName"
                      value={form.motherName}
                      onChange={handleChange}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Guardian Occupation"
                      name="guardianOccupation"
                      value={form.guardianOccupation}
                      onChange={handleChange}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Aadhar Number"
                      name="aadharNumber"
                      value={form.aadharNumber}
                      onChange={(e) => {
                        const value = e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 12);
                        setFormErrors((prev) => ({
                          ...prev,
                          aadharNumber: "",
                        }));
                        setForm((prev) => ({ ...prev, aadharNumber: value }));
                      }}
                      inputProps={{ inputMode: "numeric", maxLength: 12 }}
                      error={Boolean(formErrors.aadharNumber)}
                      helperText={
                        formErrors.aadharNumber ||
                        `${form.aadharNumber.length}/12 digits`
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      select
                      SelectProps={{ native: true }}
                      label="Category"
                      name="category"
                      value={form.category}
                      onChange={handleChange}
                    >
                      <option value="">—</option>
                      {["GENERAL", "OBC", "SC", "ST", "EWS"].map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </TextField>
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Religion"
                      name="religion"
                      value={form.religion}
                      onChange={handleChange}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Previous School"
                      name="previousSchool"
                      value={form.previousSchool}
                      onChange={handleChange}
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* ADDRESS */}
              <Box>
                <SubHeading>Address</SubHeading>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Street"
                      value={form.address.street}
                      onChange={(e) =>
                        handleNestedChange("address", "street", e.target.value)
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="City"
                      value={form.address.city}
                      onChange={(e) =>
                        handleNestedChange("address", "city", e.target.value)
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="State"
                      value={form.address.state}
                      onChange={(e) =>
                        handleNestedChange("address", "state", e.target.value)
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Pincode"
                      value={form.address.pincode}
                      onChange={(e) =>
                        handleNestedChange("address", "pincode", e.target.value)
                      }
                      error={Boolean(formErrors.pincode)}
                      helperText={formErrors.pincode}
                      inputProps={{ maxLength: 6, inputMode: "numeric" }}
                    />
                  </Grid>
                </Grid>
              </Box>

              {/* EMERGENCY & TRANSPORT */}
              <Box>
                <SubHeading>Emergency & Transport</SubHeading>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Emergency Contact Name"
                      value={form.emergencyContact.name}
                      onChange={(e) =>
                        handleNestedChange(
                          "emergencyContact",
                          "name",
                          e.target.value,
                        )
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Emergency Phone"
                      value={form.emergencyContact.phone}
                      onChange={(e) =>
                        handleNestedChange(
                          "emergencyContact",
                          "phone",
                          e.target.value,
                        )
                      }
                      error={Boolean(formErrors.emergencyPhone)}
                      helperText={formErrors.emergencyPhone}
                      inputProps={{ maxLength: 10, inputMode: "numeric" }}
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 4 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Relation"
                      value={form.emergencyContact.relation}
                      onChange={(e) =>
                        handleNestedChange(
                          "emergencyContact",
                          "relation",
                          e.target.value,
                        )
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      select
                      SelectProps={{ native: true }}
                      label="Transport Mode"
                      name="transportMode"
                      value={form.transportMode}
                      onChange={handleChange}
                    >
                      <option value="">—</option>
                      <option value="SCHOOL_BUS">School Bus</option>
                      <option value="SELF">Self</option>
                      <option value="WALKING">Walking</option>
                    </TextField>
                  </Grid>

                  {form.transportMode === "SCHOOL_BUS" && (
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        fullWidth
                        size="small"
                        label="Bus Route"
                        name="busRoute"
                        value={form.busRoute}
                        onChange={handleChange}
                      />
                    </Grid>
                  )}

                  <Grid size={{ xs: 12 }}>
                    <TextField
                      fullWidth
                      size="small"
                      label="Medical Conditions / Notes"
                      name="medicalConditions"
                      value={form.medicalConditions}
                      onChange={handleChange}
                      multiline
                      minRows={2}
                      inputProps={{ maxLength: 500 }}
                      helperText={`${form.medicalConditions.length}/500`}
                    />
                  </Grid>
                </Grid>
              </Box>
            </Stack>
          ) : (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="Phone"
                  value={profile.phone}
                  icon={<PhoneOutlinedIcon sx={{ fontSize: 15 }} />}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="Date of Birth"
                  value={formatDate(profile.dateOfBirth)}
                  icon={<CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField label="Blood Group" value={profile.bloodGroup} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField label="Nationality" value={profile.nationality} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField label="Category" value={profile.category} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField label="Religion" value={profile.religion} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField label="Father's Name" value={profile.fatherName} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField label="Mother's Name" value={profile.motherName} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="Guardian Occupation"
                  value={profile.guardianOccupation}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField label="Aadhar Number" value={profile.aadharNumber} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="Previous School"
                  value={profile.previousSchool}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="Transport Mode"
                  value={profile.transportMode}
                />
              </Grid>

              {profile.transportMode === "SCHOOL_BUS" && (
                <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                  <ReadField label="Bus Route" value={profile.busRoute} />
                </Grid>
              )}

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="City"
                  value={profile.address?.city}
                  icon={<LocationOnOutlinedIcon sx={{ fontSize: 15 }} />}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="Emergency Contact"
                  value={profile.emergencyContact?.name}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="Emergency Phone"
                  value={profile.emergencyContact?.phone}
                />
              </Grid>

              {profile.medicalConditions && (
                <Grid size={{ xs: 12 }}>
                  <ReadField
                    label="Medical Conditions"
                    value={profile.medicalConditions}
                  />
                </Grid>
              )}

              <Grid size={{ xs: 12 }}>
                <ReadField label="Bio" value={profile.bio} />
              </Grid>
            </Grid>
          )}
        </Box>
      </SectionCard>

      {/* Genuinely admin-only fields — not in SELF_EDITABLE_FIELDS,
          so there's no edit control for these anywhere in this view. */}
      <SectionCard
        icon={<LockOutlinedIcon fontSize="small" />}
        title="Official Details"
        subtitle="Set by the school admin during admission — contact the office to change these"
        action={
          <Button
            size="small"
            variant="outlined"
            onClick={() => downloadProfile()}
            disabled={isDownloading}
            startIcon={
              isDownloading ? (
                <CircularProgress size={14} color="inherit" />
              ) : (
                <DownloadOutlinedIcon fontSize="small" />
              )
            }
            sx={{
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 1.5,
              borderColor: PURPLE[200],
              color: PURPLE[700],
              "&:hover": {
                borderColor: PURPLE[700],
                backgroundColor: PURPLE[50],
              },
            }}
          >
            {isDownloading ? "Preparing..." : "Download PDF"}
          </Button>
        }
      >
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField
              label="Admission Number"
              value={profile.admissionNumber}
              icon={<BadgeOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField
              label="Admission Date"
              value={formatDate(profile.admissionDate)}
              icon={<CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="House" value={profile.house} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Parent / Guardian" value={profile.parent?.name} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Enrollment Status" value={profile.status} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField
              label="Verification Status"
              value={
                PROFILE_STATUS_STYLE[profile.profileStatus]?.label ||
                profile.profileStatus
              }
            />
          </Grid>
        </Grid>
      </SectionCard>

      <SectionCard
        icon={<DescriptionOutlinedIcon fontSize="small" />}
        title="Documents"
        subtitle="View or upload your documents — always available, even when your profile is locked"
      >
        {/* Aadhar gets its own row with real thumbnails, since these
            are photos of an ID card, not generic files — a name and
            a download icon alone don't tell you which side is which
            or whether it's even the right document. */}
        <Box sx={{ mb: 2.5 }}>
          <SubHeading>Aadhar Card</SubHeading>

          <Grid container spacing={1.5}>
            <Grid size={{ xs: 6, sm: 4, md: 3 }}>
              {profile.aadharFrontUrl ? (
                <DocumentPreviewCard
                  url={profile.aadharFrontUrl}
                  title="Front"
                  downloadName={safeFileName(
                    profile.user?.name,
                    "aadhar_front",
                  )}
                />
              ) : (
                <MissingDocPlaceholder label="Front" />
              )}
            </Grid>

            <Grid size={{ xs: 6, sm: 4, md: 3 }}>
              {profile.aadharBackUrl ? (
                <DocumentPreviewCard
                  url={profile.aadharBackUrl}
                  title="Back"
                  downloadName={safeFileName(profile.user?.name, "aadhar_back")}
                />
              ) : (
                <MissingDocPlaceholder label="Back" />
              )}
            </Grid>
          </Grid>

          <Typography sx={{ fontSize: 11, color: PURPLE.muted, mt: 1 }}>
            {isLocked
              ? "Your profile is verified — ask the school office to unverify it before replacing these."
              : "JPG, PNG or PDF, up to 5MB each. Uploading a new file replaces the old one."}
          </Typography>

          {!isLocked && (
            <Box sx={{ mt: 1.25 }}>
              {aadharError && (
                <Typography
                  sx={{ fontSize: 11, color: SEMANTIC.danger, mb: 0.75 }}
                >
                  {aadharError}
                </Typography>
              )}

              <Grid container spacing={1}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    component="label"
                    fullWidth
                    size="small"
                    variant="outlined"
                    startIcon={<CloudUploadOutlinedIcon fontSize="small" />}
                    sx={{
                      textTransform: "none",
                      fontWeight: 600,
                      borderRadius: 1.5,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                      borderColor: PURPLE[200],
                      color: PURPLE[700],
                      "&:hover": {
                        borderColor: PURPLE[700],
                        backgroundColor: PURPLE[50],
                      },
                    }}
                  >
                    {aadharFront ? aadharFront.name : "Choose Front"}
                    <input
                      type="file"
                      hidden
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        handleAadharFileSelect("front", file);
                      }}
                    />
                  </Button>
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    component="label"
                    fullWidth
                    size="small"
                    variant="outlined"
                    startIcon={<CloudUploadOutlinedIcon fontSize="small" />}
                    sx={{
                      textTransform: "none",
                      fontWeight: 600,
                      borderRadius: 1.5,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                      borderColor: PURPLE[200],
                      color: PURPLE[700],
                      "&:hover": {
                        borderColor: PURPLE[700],
                        backgroundColor: PURPLE[50],
                      },
                    }}
                  >
                    {aadharBack ? aadharBack.name : "Choose Back"}
                    <input
                      type="file"
                      hidden
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        handleAadharFileSelect("back", file);
                      }}
                    />
                  </Button>
                </Grid>

                {(aadharFront || aadharBack) && (
                  <Grid size={{ xs: 12 }}>
                    <Button
                      fullWidth
                      size="small"
                      variant="contained"
                      onClick={handleAadharUpload}
                      disabled={isUploadingAadhar}
                      startIcon={
                        isUploadingAadhar ? (
                          <CircularProgress size={13} color="inherit" />
                        ) : (
                          <CloudUploadOutlinedIcon sx={{ fontSize: 15 }} />
                        )
                      }
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        borderRadius: 1.5,
                        boxShadow: "none",
                        backgroundColor: PURPLE[700],
                        "&:hover": { backgroundColor: PURPLE[800] },
                      }}
                    >
                      {isUploadingAadhar ? "Uploading..." : "Upload Aadhar"}
                    </Button>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}
        </Box>

        <Divider sx={{ mb: 2.5, borderColor: PURPLE.border }} />

        <SubHeading>Other Documents</SubHeading>

        <Grid container spacing={1.5}>
          {profile.documents?.map((doc) => (
            <Grid size={{ xs: 6, sm: 4, md: 3 }} key={doc._id}>
              <DocumentPreviewCard
                url={doc.url}
                title={
                  doc.type === "OTHER"
                    ? doc.label || "Other Document"
                    : doc.type.replace(/_/g, " ")
                }
                downloadName={safeFileName(
                  profile.user?.name,
                  doc.type === "OTHER"
                    ? doc.label || "document"
                    : doc.type.toLowerCase(),
                )}
              />
            </Grid>
          ))}

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DocumentUploader
              title="Upload Document"
              description="PDF, JPG or PNG up to 5MB"
              onUpload={handleDocumentUpload}
              isUploading={isUploadingDocument}
            />
          </Grid>
        </Grid>
      </SectionCard>
    </Box>
  );
}

// ======================================================
// TEACHER
//
// Left the field split as-is (I don't have TeacherProfile's
// SELF_EDITABLE_FIELDS/ADMIN_ONLY_FIELDS lists the way I have
// the student ones, so I'm not guessing at moving fields
// around here). Only the theme and the verified-lock guard
// are new — the lock check is defensive: if this profile
// shape doesn't have profileStatus, isLocked just stays
// false and nothing changes.
// ======================================================

const TEACHER_EMPTY_FORM = {
  bio: "",
  phone: "",
  emergencyContact: { name: "", phone: "", relation: "" },
  address: { street: "", city: "", state: "", pincode: "" },
};

const createTeacherForm = (profile) => ({
  bio: profile?.bio || "",
  phone: profile?.phone || "",
  emergencyContact: {
    name: profile?.emergencyContact?.name || "",
    phone: profile?.emergencyContact?.phone || "",
    relation: profile?.emergencyContact?.relation || "",
  },
  address: {
    street: profile?.address?.street || "",
    city: profile?.address?.city || "",
    state: profile?.address?.state || "",
    pincode: profile?.address?.pincode || "",
  },
});

const validateTeacherForm = (form) => {
  const errors = {};

  const phone = form.phone.trim();
  const emergencyPhone = form.emergencyContact.phone.trim();
  const pincode = form.address.pincode.trim();
  const bio = form.bio.trim();

  if (phone && !PHONE_REGEX.test(phone)) {
    errors.phone = "Enter a valid 10-digit mobile number.";
  }

  if (bio.length > 300) {
    errors.bio = "Bio cannot be more than 300 characters.";
  }

  if (emergencyPhone && !PHONE_REGEX.test(emergencyPhone)) {
    errors.emergencyPhone = "Enter a valid 10-digit emergency phone number.";
  }

  if (pincode && !PINCODE_REGEX.test(pincode)) {
    errors.pincode = "Enter a valid 6-digit pincode.";
  }

  return errors;
};

function TeacherProfileView() {
  const { data: profile, isLoading, isError } = useMyTeacherProfile();
  const { mutate: updateProfile, isPending } = useUpdateMyTeacherProfile();
  const { mutate: uploadPhoto, isPending: isUploadingPhoto } =
    useUploadMyTeacherProfilePhoto();
  const { mutate: uploadDocument, isPending: isUploadingDocument } =
    useUploadMyTeacherDocument();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(TEACHER_EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (!profile || editing) return;
    setForm(createTeacherForm(profile));
  }, [profile, editing]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormErrors((previous) => ({ ...previous, [name]: "" }));
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleNestedChange = (section, field, value) => {
    setFormErrors((previous) => ({
      ...previous,
      [field]: "",
      [`${section}.${field}`]: "",
      ...(section === "emergencyContact" && field === "phone"
        ? { emergencyPhone: "" }
        : {}),
      ...(section === "address" && field === "pincode" ? { pincode: "" } : {}),
    }));

    setForm((previous) => ({
      ...previous,
      [section]: { ...previous[section], [field]: value },
    }));
  };

  const handleEdit = () => {
    if (!profile) return;
    setForm(createTeacherForm(profile));
    setFormErrors({});
    setEditing(true);
  };

  const handleCancel = () => {
    setForm(createTeacherForm(profile));
    setFormErrors({});
    setEditing(false);
  };

  const handlePhotoUpload = (file) => {
    const formData = new FormData();
    formData.append("file", file);
    uploadPhoto(formData);
  };

  const handleDocumentUpload = (formData) => {
    uploadDocument(formData);
  };

  const handleSave = () => {
    if (isPending) return;

    const errors = validateTeacherForm(form);
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const payload = {
      phone: form.phone.trim(),
      bio: form.bio.trim(),
      emergencyContact: {
        name: form.emergencyContact.name.trim(),
        phone: form.emergencyContact.phone.trim(),
        relation: form.emergencyContact.relation.trim(),
      },
      address: {
        street: form.address.street.trim(),
        city: form.address.city.trim(),
        state: form.address.state.trim(),
        pincode: form.address.pincode.trim(),
      },
    };

    updateProfile(payload, {
      onSuccess: () => {
        setEditing(false);
        setFormErrors({});
      },
    });
  };

  if (isLoading) return <ProfileLoading />;
  if (isError || !profile) return <ProfileError />;

  const isLocked = profile.profileStatus === "VERIFIED";
  const teacherDocuments = flattenTeacherDocuments(profile.documents);

  return (
    <Box>
      <ProfileHeader profile={profile} type="teacher" />

      {isLocked && (
        <Alert
          severity="success"
          icon={<VerifiedOutlinedIcon fontSize="small" />}
          sx={{
            mb: 2,
            borderRadius: 2,
            bgcolor: SEMANTIC.successBg,
            color: SEMANTIC.success,
            "& .MuiAlert-icon": { color: SEMANTIC.success },
          }}
        >
          Your profile is verified. To change any detail below, ask the school
          office to unverify it first.
        </Alert>
      )}

      <SectionCard
        icon={<EditOutlinedIcon fontSize="small" />}
        title="Your Details"
        subtitle="You can update your personal contact details"
        action={
          <EditActions
            editing={editing}
            isPending={isPending}
            isLocked={isLocked}
            onEdit={handleEdit}
            onCancel={handleCancel}
            onSave={handleSave}
          />
        }
      >
        {Object.values(formErrors).some(Boolean) && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
            Please fix the highlighted fields.
          </Alert>
        )}

        <ProfilePhotoUploader
          currentUrl={profile.profilePhoto}
          name={profile?.user?.name}
          onUpload={handlePhotoUpload}
          isUploading={isUploadingPhoto}
        />

        <Box sx={{ mt: 2.5 }}>
          {editing ? (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Phone"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  error={Boolean(formErrors.phone)}
                  helperText={formErrors.phone || "10-digit mobile number"}
                  inputProps={{ maxLength: 10, inputMode: "numeric" }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Bio"
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                  error={Boolean(formErrors.bio)}
                  helperText={formErrors.bio || `${form.bio.length}/300`}
                  multiline
                  minRows={3}
                  inputProps={{ maxLength: 300 }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <SubHeading>Emergency Contact</SubHeading>
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Name"
                  value={form.emergencyContact.name}
                  onChange={(event) =>
                    handleNestedChange(
                      "emergencyContact",
                      "name",
                      event.target.value,
                    )
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Phone"
                  value={form.emergencyContact.phone}
                  onChange={(event) =>
                    handleNestedChange(
                      "emergencyContact",
                      "phone",
                      event.target.value,
                    )
                  }
                  error={Boolean(formErrors.emergencyPhone)}
                  helperText={formErrors.emergencyPhone}
                  inputProps={{ maxLength: 10, inputMode: "numeric" }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Relation"
                  value={form.emergencyContact.relation}
                  onChange={(event) =>
                    handleNestedChange(
                      "emergencyContact",
                      "relation",
                      event.target.value,
                    )
                  }
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <SubHeading>Address</SubHeading>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Street / Address"
                  value={form.address.street}
                  onChange={(event) =>
                    handleNestedChange("address", "street", event.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="City"
                  value={form.address.city}
                  onChange={(event) =>
                    handleNestedChange("address", "city", event.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="State"
                  value={form.address.state}
                  onChange={(event) =>
                    handleNestedChange("address", "state", event.target.value)
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Pincode"
                  value={form.address.pincode}
                  onChange={(event) =>
                    handleNestedChange("address", "pincode", event.target.value)
                  }
                  error={Boolean(formErrors.pincode)}
                  helperText={formErrors.pincode}
                  inputProps={{ maxLength: 6, inputMode: "numeric" }}
                />
              </Grid>
            </Grid>
          ) : (
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="Phone"
                  value={profile.phone}
                  icon={<PhoneOutlinedIcon sx={{ fontSize: 15 }} />}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                <ReadField
                  label="City"
                  value={profile.address?.city}
                  icon={<LocationOnOutlinedIcon sx={{ fontSize: 15 }} />}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <ReadField label="Bio" value={profile.bio} />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <ReadField
                  label="Emergency Contact"
                  value={profile.emergencyContact?.name}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <ReadField
                  label="Emergency Phone"
                  value={profile.emergencyContact?.phone}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <ReadField
                  label="Address"
                  value={[
                    profile.address?.street,
                    profile.address?.city,
                    profile.address?.state,
                    profile.address?.pincode,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                />
              </Grid>
            </Grid>
          )}
        </Box>
      </SectionCard>

      <SectionCard
        icon={<LockOutlinedIcon fontSize="small" />}
        title="Official Details"
        subtitle="These details are managed by the school admin"
      >
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField
              label="Employee ID"
              value={profile.employeeId}
              icon={<BadgeOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField
              label="Joining Date"
              value={formatDate(profile.joiningDate)}
              icon={<CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField
              label="Experience"
              value={
                profile.experienceYears ? `${profile.experienceYears} yrs` : ""
              }
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Qualification" value={profile.qualification} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Specialization" value={profile.specialization} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Employment Type" value={profile.employmentType} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField
              label="Subjects"
              value={
                profile.subjects?.length ? profile.subjects.join(", ") : ""
              }
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Category" value={profile.category} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Religion" value={profile.religion} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Aadhar Number" value={profile.aadharNumber} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="PAN Number" value={profile.panNumber} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField
              label="Date of Birth"
              value={formatDate(profile.dateOfBirth)}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Gender" value={profile.gender} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Blood Group" value={profile.bloodGroup} />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <ReadField label="Marital Status" value={profile.maritalStatus} />
          </Grid>

          {profile.profileStatus && (
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <ReadField
                label="Verification Status"
                value={
                  PROFILE_STATUS_STYLE[profile.profileStatus]?.label ||
                  profile.profileStatus
                }
              />
            </Grid>
          )}
        </Grid>
      </SectionCard>

      <SectionCard
        icon={<DescriptionOutlinedIcon fontSize="small" />}
        title="Documents"
        subtitle="View existing documents or upload a new document"
      >
        <Grid container spacing={1.5}>
          {teacherDocuments.map((doc) => (
            <Grid size={{ xs: 6, sm: 4, md: 3 }} key={doc.id}>
              <DocumentPreviewCard
                url={doc.url}
                title={doc.title}
                downloadName={safeFileName(profile.user?.name, doc.title)}
              />
            </Grid>
          ))}

          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <DocumentUploader
              title="Upload Document"
              description="PDF, JPG or PNG up to 5MB"
              onUpload={handleDocumentUpload}
              isUploading={isUploadingDocument}
            />
          </Grid>
        </Grid>
      </SectionCard>
    </Box>
  );
}

function ProfileLoading() {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        py: 10,
        gap: 1.5,
      }}
    >
      <CircularProgress size={32} sx={{ color: PURPLE[700] }} />
      <Typography sx={{ fontSize: 13, color: PURPLE.muted }}>
        Loading profile...
      </Typography>
    </Box>
  );
}

function ProfileError() {
  return (
    <Alert severity="error" sx={{ borderRadius: 2.5 }}>
      Unable to load your profile. Please try again later.
    </Alert>
  );
}

export default function ProfilePage() {
  const { user, isLoading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          backgroundColor: PURPLE.bg,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CircularProgress sx={{ color: PURPLE[700] }} />
      </Box>
    );
  }

  const role = user?.role;

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor: PURPLE.bg,
        p: { xs: 1.25, sm: 2.5, md: 3, lg: 4 },
        overflowX: "hidden",
      }}
    >
      <Box
        sx={{ width: "100%", maxWidth: 1100, mx: "auto", mb: { xs: 2, md: 3 } }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: PURPLE[100],
              color: PURPLE[700],
              flexShrink: 0,
            }}
          >
            <PersonOutlineOutlinedIcon />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: { xs: 22, sm: 25, md: 28 },
                fontWeight: 750,
                color: PURPLE.ink,
                lineHeight: 1.2,
              }}
            >
              My Profile
            </Typography>
            <Typography
              sx={{
                mt: 0.5,
                fontSize: { xs: 12.5, sm: 14 },
                color: PURPLE.muted,
              }}
            >
              View and update your profile details.
            </Typography>
          </Box>
        </Stack>
      </Box>

      <Box sx={{ width: "100%", maxWidth: 1100, mx: "auto" }}>
        {role === "STUDENT" && <StudentProfileView />}
        {role === "TEACHER" && <TeacherProfileView />}

        {!["STUDENT", "TEACHER"].includes(role) && (
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2, sm: 3 },
              borderRadius: 3,
              border: `1px solid ${PURPLE.border}`,
              backgroundColor: "#fff",
            }}
          >
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              alignItems={{ xs: "flex-start", sm: "center" }}
            >
              <Avatar
                sx={{
                  bgcolor: PURPLE[700],
                  width: { xs: 60, sm: 68 },
                  height: { xs: 60, sm: 68 },
                  fontWeight: 700,
                }}
              >
                {getInitials(user?.name)}
              </Avatar>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontWeight: 700,
                    fontSize: 17,
                    wordBreak: "break-word",
                  }}
                >
                  {user?.name || "User"}
                </Typography>
                <Typography
                  sx={{
                    fontSize: 13,
                    color: PURPLE.muted,
                    mt: 0.25,
                    wordBreak: "break-word",
                  }}
                >
                  {user?.email || "No email available"}
                </Typography>
                <Chip
                  icon={<SchoolOutlinedIcon fontSize="small" />}
                  size="small"
                  label={user?.role || "USER"}
                  sx={{ mt: 1, height: 28, fontWeight: 600 }}
                />
              </Box>
            </Stack>
          </Paper>
        )}
      </Box>
    </Box>
  );
}
