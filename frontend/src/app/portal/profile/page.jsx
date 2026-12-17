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
import DeleteOutlineOutlinedIcon from "@mui/icons-material/DeleteOutlineOutlined";

import {
  useMyStudentProfile,
  useUpdateMyStudentProfile,
  useUploadMyStudentProfilePhoto,
  useDownloadMyStudentProfile,
  useUploadMyStudentDocument,
} from "@/hooks/useStudent";

import {
  useMyTeacherProfile,
  useUpdateMyTeacherProfile,
  useUploadMyTeacherProfilePhoto,
  useUploadMyTeacherDocument,
  useDeleteMyTeacherDocument,
} from "@/hooks/useTeacher";

// ======================================================
// HELPERS
// ======================================================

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

  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const safeValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return String(value);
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

// ======================================================
// DOCUMENT VALIDATION
// ======================================================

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

// ======================================================
// TEACHER DOCUMENT FLATTENING
// FIX: new. TeacherProfile.documents is an OBJECT with named slots
// (aadharCard, panCard, resume, offerLetter, joiningLetter,
// appointmentLetter — each a single sub-document — plus
// degreeCertificates[], experienceCertificates[] and otherDocuments[]
// arrays). The old code did `Array.isArray(profile.documents) &&
// profile.documents.map(...)`, which is always false for an object, so
// none of a teacher's uploaded documents ever rendered here. It also
// read a top-level `profile.aadharCardUrl` field that doesn't exist on
// the schema at all (the real path is `profile.documents.aadharCard.url`).
// ======================================================

const SINGLE_TEACHER_DOC_LABELS = {
  aadharCard: "Aadhar Card",
  panCard: "PAN Card",
  resume: "Resume",
  passbook: "Bank Passbook",
  offerLetter: "Offer Letter",
  joiningLetter: "Joining Letter",
  appointmentLetter: "Appointment Letter",
};

// FIX: teacher document types the self-service uploader lets a teacher
// pick from — matches the backend's ALLOWED_DOCUMENTS exactly.
const TEACHER_DOCUMENT_TYPES = [
  { value: "aadharCard", label: "Aadhar Card" },
  { value: "panCard", label: "PAN Card" },
  { value: "resume", label: "Resume" },
  { value: "passbook", label: "Bank Passbook" },
  { value: "degreeCertificates", label: "Degree Certificate" },
  { value: "experienceCertificates", label: "Experience Certificate" },
  { value: "offerLetter", label: "Offer Letter" },
  { value: "joiningLetter", label: "Joining Letter" },
  { value: "appointmentLetter", label: "Appointment Letter" },
  { value: "otherDocuments", label: "Other" },
];

function flattenTeacherDocuments(documents, currentUserId) {
  if (!documents) return [];

  const items = [];

  for (const [key, label] of Object.entries(SINGLE_TEACHER_DOC_LABELS)) {
    const doc = documents[key];
    if (doc?.url) {
      items.push({
        id: key,
        url: doc.url,
        title: label,
        documentType: key,
        documentId: null,
        uploadedBy: doc.uploadedBy,
      });
    }
  }

  (documents.degreeCertificates || []).forEach((doc, i) => {
    if (doc?.url) {
      items.push({
        id: doc._id || `degree-${i}`,
        url: doc.url,
        title: "Degree Certificate",
        documentType: "degreeCertificates",
        documentId: doc._id,
        uploadedBy: doc.uploadedBy,
      });
    }
  });

  (documents.experienceCertificates || []).forEach((doc, i) => {
    if (doc?.url) {
      items.push({
        id: doc._id || `experience-${i}`,
        url: doc.url,
        title: "Experience Certificate",
        documentType: "experienceCertificates",
        documentId: doc._id,
        uploadedBy: doc.uploadedBy,
      });
    }
  });

  (documents.otherDocuments || []).forEach((doc, i) => {
    if (doc?.url) {
      items.push({
        id: doc._id || `other-${i}`,
        url: doc.url,
        title: doc.name || "Other Document",
        documentType: "otherDocuments",
        documentId: doc._id,
        uploadedBy: doc.uploadedBy,
      });
    }
  });

  // FIX: a teacher may only delete documents they uploaded themselves —
  // matches the backend's uploadedBy check (deleteMyTeacherDocument
  // 403s otherwise, so hiding the button avoids a guaranteed-to-fail
  // click, e.g. for documents an admin uploaded on their behalf).
  return items.map((item) => ({
    ...item,
    canDelete: currentUserId
      ? String(item.uploadedBy || "") === String(currentUserId)
      : false,
  }));
}

// ======================================================
// SECTION CARD
// ======================================================

function SectionCard({ icon, title, subtitle, action, children }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: {
          xs: 1.75,
          sm: 2.5,
          md: 3,
        },
        borderRadius: {
          xs: 2.5,
          md: 3,
        },
        border: "1px solid #e5e7eb",
        backgroundColor: "#fff",
        mb: {
          xs: 2,
          md: 2.5,
        },
        boxShadow: "0 2px 10px rgba(15,23,42,0.03)",
      }}
    >
      <Stack
        direction={{
          xs: "column",
          sm: "row",
        }}
        spacing={{
          xs: 1.5,
          sm: 2,
        }}
        alignItems={{
          xs: "stretch",
          sm: "center",
        }}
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
              backgroundColor: "#eef2ff",
              color: "#3150fd",
            }}
          >
            {icon}
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: {
                  xs: 15,
                  sm: 16,
                },
                fontWeight: 700,
                color: "#111827",
              }}
            >
              {title}
            </Typography>

            {subtitle && (
              <Typography
                sx={{
                  fontSize: 12.5,
                  color: "#6b7280",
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
              alignSelf: {
                xs: "flex-start",
                sm: "center",
              },
              width: {
                xs: "100%",
                sm: "auto",
              },
            }}
          >
            {action}
          </Box>
        )}
      </Stack>

      <Divider sx={{ mb: 2.5 }} />

      {children}
    </Paper>
  );
}

// ======================================================
// READ FIELD
// ======================================================

function ReadField({ label, value, icon }) {
  const displayValue = safeValue(value);

  return (
    <Box
      sx={{
        p: {
          xs: 1.25,
          sm: 1.5,
        },
        borderRadius: 2,
        backgroundColor: "#f8fafc",
        border: "1px solid #eef0f3",
        minHeight: 66,
        transition: "all .2s ease",
        "&:hover": {
          borderColor: "#dbe1ea",
          backgroundColor: "#f6f8fb",
        },
      }}
    >
      <Stack direction="row" spacing={0.6} alignItems="center" sx={{ mb: 0.5 }}>
        {icon && (
          <Box
            sx={{
              display: "flex",
              color: "#64748b",
            }}
          >
            {icon}
          </Box>
        )}

        <Typography
          sx={{
            fontSize: 11.5,
            color: "#6b7280",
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

// ======================================================
// PROFILE HEADER
// ======================================================

function ProfileHeader({ profile, type }) {
  const name = profile?.user?.name || "User";

  const email = profile?.user?.email || "";

  const isStudent = type === "student";

  return (
    <Paper
      elevation={0}
      sx={{
        p: {
          xs: 1.75,
          sm: 2.5,
          md: 3,
        },
        borderRadius: {
          xs: 2.5,
          md: 3,
        },
        border: "1px solid #e5e7eb",
        mb: {
          xs: 2,
          md: 2.5,
        },
        overflow: "hidden",
        position: "relative",
        background: "linear-gradient(135deg,#fff 0%,#f5f7ff 100%)",
      }}
    >
      <Box
        sx={{
          position: "absolute",
          width: {
            xs: 130,
            sm: 180,
          },
          height: {
            xs: 130,
            sm: 180,
          },
          borderRadius: "50%",
          backgroundColor: "#3150fd",
          opacity: 0.035,
          right: {
            xs: -60,
            sm: -70,
          },
          top: {
            xs: -60,
            sm: -80,
          },
        }}
      />

      <Stack
        direction={{
          xs: "column",
          sm: "row",
        }}
        spacing={{
          xs: 2,
          sm: 2.5,
        }}
        alignItems={{
          xs: "flex-start",
          sm: "center",
        }}
        sx={{
          position: "relative",
        }}
      >
        <Avatar
          src={profile?.profilePhoto || undefined}
          alt={name}
          sx={{
            width: {
              xs: 72,
              sm: 82,
            },
            height: {
              xs: 72,
              sm: 82,
            },
            fontSize: {
              xs: 24,
              sm: 28,
            },
            fontWeight: 700,
            bgcolor: "#3150fd",
            border: "4px solid #fff",
            boxShadow: "0 4px 15px rgba(49,80,253,.18)",
            flexShrink: 0,
          }}
        >
          {getInitials(name)}
        </Avatar>

        <Box
          sx={{
            minWidth: 0,
            flex: 1,
            width: "100%",
          }}
        >
          <Typography
            sx={{
              fontSize: {
                xs: 21,
                sm: 24,
                md: 26,
              },
              lineHeight: 1.2,
              fontWeight: 750,
              color: "#111827",
              wordBreak: "break-word",
            }}
          >
            {name}
          </Typography>

          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            sx={{
              mt: 0.75,
              color: "#6b7280",
              minWidth: 0,
            }}
          >
            <EmailOutlinedIcon
              sx={{
                fontSize: 16,
                flexShrink: 0,
              }}
            />

            <Typography
              sx={{
                fontSize: 13,
                color: "#6b7280",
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
                backgroundColor: "#eef2ff",
                color: "#3150fd",
                "& .MuiChip-icon": {
                  color: "#3150fd",
                  fontSize: 17,
                },
              }}
            />

            {isStudent && (
              <>
                <Chip
                  size="small"
                  label={`${safeValue(profile?.class?.className)} - ${safeValue(
                    profile?.currentEnrollment?.section?.name,
                  )}`}
                  variant="outlined"
                  sx={{
                    height: 28,
                    fontWeight: 600,
                  }}
                />

                <Chip
                  size="small"
                  label={`Roll No. ${safeValue(profile?.rollNumber)}`}
                  variant="outlined"
                  sx={{
                    height: 28,
                    fontWeight: 600,
                  }}
                />
              </>
            )}

            {!isStudent && profile?.qualification && (
              <Chip
                size="small"
                label={profile.qualification}
                variant="outlined"
                sx={{
                  height: 28,
                  fontWeight: 600,
                }}
              />
            )}

            {!isStudent && profile?.classTeacherOf?.className && (
              <Chip
                size="small"
                variant="outlined"
                label={`Class Teacher: ${profile.classTeacherOf.className}${
                  profile.classTeacherOf.sectionName
                    ? ` - ${profile.classTeacherOf.sectionName}`
                    : ""
                }`}
                sx={{
                  height: 28,
                  fontWeight: 600,
                  maxWidth: {
                    xs: "100%",
                    sm: "none",
                  },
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
              sx={{
                height: 28,
                fontWeight: 600,
              }}
            />
          </Stack>
        </Box>
      </Stack>
    </Paper>
  );
}

// ======================================================
// PHOTO UPLOADER
// ======================================================

function ProfilePhotoUploader({ currentUrl, name, onUpload, isUploading }) {
  const fileInputRef = useRef(null);

  const [previewUrl, setPreviewUrl] = useState(null);

  const [localError, setLocalError] = useState("");

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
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

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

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
        backgroundColor: "#f8fafc",
        border: "1px solid #eef0f3",
        flexWrap: "wrap",
      }}
    >
      <Avatar
        src={displayUrl || undefined}
        alt={name || "Profile"}
        sx={{
          width: 56,
          height: 56,
          bgcolor: "#3150fd",
          flexShrink: 0,
        }}
      >
        {getInitials(name)}
      </Avatar>

      <Box
        sx={{
          minWidth: 0,
          flex: 1,
        }}
      >
        <Typography
          sx={{
            fontSize: 13,
            fontWeight: 700,
            color: "#1f2937",
          }}
        >
          Profile photo
        </Typography>

        <Typography
          sx={{
            fontSize: 12,
            color: localError ? "#dc2626" : "#6b7280",
            mt: 0.25,
          }}
        >
          {localError || "JPG, PNG or WEBP, up to 5MB."}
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
        }}
      >
        {isUploading ? "Uploading..." : "Change Photo"}
      </Button>
    </Box>
  );
}

// ======================================================
// DOCUMENT UPLOADER
// ======================================================

function DocumentUploader({ title, description, onUpload, isUploading }) {
  const inputRef = useRef(null);

  const [error, setError] = useState("");

  const handleChange = (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    const validationError = validateDocumentFile(file);

    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");

    const formData = new FormData();

    formData.append("file", file);

    onUpload(formData);
  };

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2,
        border: "1px solid #eef0f3",
        backgroundColor: "#f8fafc",
      }}
    >
      <Stack
        direction={{
          xs: "column",
          sm: "row",
        }}
        spacing={1.5}
        alignItems={{
          xs: "flex-start",
          sm: "center",
        }}
        justifyContent="space-between"
      >
        <Stack
          direction="row"
          spacing={1}
          alignItems="center"
          sx={{ minWidth: 0 }}
        >
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 1.5,
              backgroundColor: "#eef2ff",
              color: "#3150fd",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <DescriptionOutlinedIcon fontSize="small" />
          </Box>

          <Box>
            <Typography
              sx={{
                fontSize: 13,
                fontWeight: 700,
                color: "#1f2937",
              }}
            >
              {title}
            </Typography>

            <Typography
              sx={{
                fontSize: 12,
                color: error ? "#dc2626" : "#6b7280",
                mt: 0.25,
              }}
            >
              {error || description || "PDF, JPG or PNG up to 5MB"}
            </Typography>
          </Box>
        </Stack>

        <input
          ref={inputRef}
          hidden
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={handleChange}
        />

        <Button
          size="small"
          variant="outlined"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          startIcon={
            isUploading ? (
              <CircularProgress size={14} color="inherit" />
            ) : (
              <CloudUploadOutlinedIcon fontSize="small" />
            )
          }
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 1.5,
            width: {
              xs: "100%",
              sm: "auto",
            },
          }}
        >
          {isUploading ? "Uploading..." : "Upload"}
        </Button>
      </Stack>
    </Box>
  );
}

// ======================================================
// TEACHER DOCUMENT UPLOADER
// FIX: new — the generic DocumentUploader above has no way to say what
// kind of document is being uploaded, which is exactly why every
// teacher self-upload used to land in the catch-all "Other" bucket. This
// variant adds a required document-type dropdown (matching the
// backend's ALLOWED_DOCUMENTS) and a name field that only appears for
// "Other".
// ======================================================

function TeacherDocumentUploader({ onUpload, isUploading }) {
  const inputRef = useRef(null);

  const [docType, setDocType] = useState("aadharCard");
  const [docName, setDocName] = useState("");
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    const validationError = validateDocumentFile(file);

    if (validationError) {
      setError(validationError);
      return;
    }

    if (docType === "otherDocuments" && !docName.trim()) {
      setError("Please name this document (e.g. 'Aadhar back side').");
      return;
    }

    setError("");

    const formData = new FormData();
    formData.append("file", file);
    formData.append("documentType", docType);

    if (docType === "otherDocuments") {
      formData.append("documentName", docName.trim());
    }

    onUpload(formData);

    if (docType === "otherDocuments") {
      setDocName("");
    }
  };

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2,
        border: "1px solid #eef0f3",
        backgroundColor: "#f8fafc",
      }}
    >
      <Typography sx={{ fontSize: 13, fontWeight: 700, color: "#1f2937", mb: 1 }}>
        Upload a document
      </Typography>

      <Stack spacing={1.25}>
        <TextField
          select
          size="small"
          label="Document type"
          value={docType}
          onChange={(e) => {
            setDocType(e.target.value);
            setError("");
          }}
          SelectProps={{ native: true }}
        >
          {TEACHER_DOCUMENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </TextField>

        {docType === "otherDocuments" && (
          <TextField
            size="small"
            label="Document name"
            placeholder="e.g. Aadhar back side"
            value={docName}
            onChange={(e) => {
              setDocName(e.target.value);
              setError("");
            }}
          />
        )}

        <Typography
          sx={{
            fontSize: 12,
            color: error ? "#dc2626" : "#6b7280",
          }}
        >
          {error || "PDF, JPG or PNG up to 5MB"}
        </Typography>

        <input
          ref={inputRef}
          hidden
          type="file"
          accept=".pdf,.jpg,.jpeg,.png"
          onChange={handleChange}
        />

        <Button
          size="small"
          variant="outlined"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
          startIcon={
            isUploading ? (
              <CircularProgress size={14} color="inherit" />
            ) : (
              <CloudUploadOutlinedIcon fontSize="small" />
            )
          }
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: 1.5,
          }}
        >
          {isUploading ? "Uploading..." : "Choose File & Upload"}
        </Button>
      </Stack>
    </Box>
  );
}

// ======================================================
// EDIT ACTIONS
// ======================================================

function EditActions({ editing, isPending, onEdit, onCancel, onSave }) {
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
          width: {
            xs: "100%",
            sm: "auto",
          },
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
      sx={{
        width: {
          xs: "100%",
          sm: "auto",
        },
      }}
    >
      <Tooltip title="Cancel">
        <span>
          <IconButton
            size="small"
            onClick={onCancel}
            disabled={isPending}
            sx={{
              border: "1px solid #e5e7eb",
              borderRadius: 1.5,
            }}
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
          flex: {
            xs: 1,
            sm: "initial",
          },
        }}
      >
        {isPending ? "Saving..." : "Save Changes"}
      </Button>
    </Stack>
  );
}

// ======================================================
// DOCUMENT CARD
// ======================================================

function DocumentCard({ url, title, onDelete, isDeleting }) {
  if (!url) return null;

  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2,
        backgroundColor: "#f8fafc",
        border: "1px solid #eef0f3",
      }}
    >
      <Stack
        direction={{
          xs: "column",
          sm: "row",
        }}
        spacing={1.5}
        alignItems={{
          xs: "flex-start",
          sm: "center",
        }}
        justifyContent="space-between"
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 1.5,
              backgroundColor: "#eef2ff",
              color: "#3150fd",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <DescriptionOutlinedIcon fontSize="small" />
          </Box>

          <Box>
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 700,
                color: "#1f2937",
              }}
            >
              {title}
            </Typography>

            <Typography
              sx={{
                fontSize: 11.5,
                color: "#64748b",
                mt: 0.25,
              }}
            >
              Official document
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} sx={{ width: { xs: "100%", sm: "auto" } }}>
          <Button
            size="small"
            variant="outlined"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            startIcon={<DownloadOutlinedIcon fontSize="small" />}
            sx={{
              textTransform: "none",
              fontWeight: 600,
              borderRadius: 1.5,
              flex: { xs: 1, sm: "initial" },
            }}
          >
            View / Download
          </Button>

          {/* FIX: new — optional delete action. Only rendered when the
              caller passes onDelete (student's document list is
              unaffected — it never passes this prop). */}
          {onDelete && (
            <IconButton
              size="small"
              onClick={onDelete}
              disabled={isDeleting}
              sx={{ color: "#dc2626", bgcolor: "#fef2f2" }}
            >
              <DeleteOutlineOutlinedIcon fontSize="small" />
            </IconButton>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}

// ======================================================
// STUDENT FORM
// ======================================================

const STUDENT_EMPTY_FORM = {
  bloodGroup: "",
  bio: "",
};

function StudentProfileView() {
  const { data: profile, isLoading, isError } = useMyStudentProfile();

  const { mutate: updateProfile, isPending } = useUpdateMyStudentProfile();

  const { mutate: uploadPhoto, isPending: isUploadingPhoto } =
    useUploadMyStudentProfilePhoto();

  const { mutate: downloadProfile, isPending: isDownloading } =
    useDownloadMyStudentProfile();

  // FIX: was calling useUploadTeacherDocument() here — a STUDENT self
  // profile page was uploading documents through the teacher-only,
  // admin-gated /teachers/:teacherId/documents endpoint. It also passed
  // a raw FormData where that hook expects { teacherId, formData },
  // so even ignoring the wrong endpoint the call was shaped incorrectly.
  // useUploadMyStudentDocument takes the FormData directly and posts to
  // /students/my-profile/documents, which is what a student can actually
  // call.
  const {
    mutate: uploadDocument,
    isPending: isUploadingDocument,
  } = useUploadMyStudentDocument();

  const [editing, setEditing] = useState(false);

  const [form, setForm] = useState(STUDENT_EMPTY_FORM);

  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!profile || editing) return;

    setForm({
      bloodGroup: profile.bloodGroup || "",
      bio: profile.bio || "",
    });
  }, [profile, editing]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormError("");

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleEdit = () => {
    setForm({
      bloodGroup: profile?.bloodGroup || "",
      bio: profile?.bio || "",
    });

    setFormError("");
    setEditing(true);
  };

  const handleCancel = () => {
    setForm({
      bloodGroup: profile?.bloodGroup || "",
      bio: profile?.bio || "",
    });

    setFormError("");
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

    const bio = form.bio.trim();

    if (bio.length > 300) {
      setFormError("Bio cannot be more than 300 characters.");
      return;
    }

    setFormError("");

    updateProfile(
      {
        bloodGroup: form.bloodGroup.trim(),
        bio,
      },
      {
        onSuccess: () => {
          setEditing(false);
        },
      },
    );
  };

  if (isLoading) {
    return <ProfileLoading />;
  }

  if (isError || !profile) {
    return <ProfileError />;
  }

  return (
    <Box>
      <ProfileHeader profile={profile} type="student" />

      <SectionCard
        icon={<EditOutlinedIcon fontSize="small" />}
        title="Your Details"
        subtitle="You can update these details yourself"
        action={
          <EditActions
            editing={editing}
            isPending={isPending}
            onEdit={handleEdit}
            onCancel={handleCancel}
            onSave={handleSave}
          />
        }
      >
        {formError && (
          <Alert
            severity="error"
            sx={{
              mb: 2,
              borderRadius: 2,
            }}
          >
            {formError}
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
              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                }}
              >
                <TextField
                  fullWidth
                  size="small"
                  select
                  SelectProps={{
                    native: true,
                  }}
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

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Bio"
                  name="bio"
                  value={form.bio}
                  onChange={handleChange}
                  multiline
                  minRows={3}
                  inputProps={{
                    maxLength: 300,
                  }}
                  helperText={`${form.bio.length}/300`}
                />
              </Grid>
            </Grid>
          ) : (
            <Grid container spacing={2}>
              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                }}
              >
                <ReadField label="Blood Group" value={profile.bloodGroup} />
              </Grid>

              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                }}
              >
                <ReadField label="Profile Status" value={profile.status} />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <ReadField label="Bio" value={profile.bio} />
              </Grid>
            </Grid>
          )}
        </Box>
      </SectionCard>

      <SectionCard
        icon={<LockOutlinedIcon fontSize="small" />}
        title="Official Details"
        subtitle="These details are managed by the school admin"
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
            }}
          >
            {isDownloading ? "Preparing..." : "Download PDF"}
          </Button>
        }
      >
        <Grid container spacing={1.5}>
          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Phone"
              value={profile.phone}
              icon={<PhoneOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="City"
              value={profile.address?.city}
              icon={<LocationOnOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Admission Number"
              value={profile.admissionNumber}
              icon={<BadgeOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Admission Date"
              value={formatDate(profile.admissionDate)}
              icon={<CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Date of Birth"
              value={formatDate(profile.dateOfBirth)}
              icon={<CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="House" value={profile.house} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Previous School" value={profile.previousSchool} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Transport Mode" value={profile.transportMode} />
          </Grid>

          {profile.transportMode === "SCHOOL_BUS" && (
            <Grid
              size={{
                xs: 12,
                sm: 6,
                md: 4,
              }}
            >
              <ReadField label="Bus Route" value={profile.busRoute} />
            </Grid>
          )}

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Parent / Guardian" value={profile.parent?.name} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Father's Name" value={profile.fatherName} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Mother's Name" value={profile.motherName} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Emergency Contact"
              value={profile.emergencyContact?.name}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Emergency Phone"
              value={profile.emergencyContact?.phone}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Category" value={profile.category} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Religion" value={profile.religion} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Aadhar Number" value={profile.aadharNumber} />
          </Grid>

          {profile.medicalConditions && (
            <Grid size={{ xs: 12 }}>
              <ReadField
                label="Medical Conditions"
                value={profile.medicalConditions}
              />
            </Grid>
          )}
        </Grid>
      </SectionCard>

      <SectionCard
        icon={<DescriptionOutlinedIcon fontSize="small" />}
        title="Documents"
        subtitle="View or upload your documents"
      >
        <Grid container spacing={1.5}>
          {profile.aadharFrontUrl && (
            <Grid
              size={{
                xs: 12,
                sm: 6,
              }}
            >
              <DocumentCard
                url={profile.aadharFrontUrl}
                title="Aadhar Card — Front"
              />
            </Grid>
          )}

          {profile.aadharBackUrl && (
            <Grid
              size={{
                xs: 12,
                sm: 6,
              }}
            >
              <DocumentCard
                url={profile.aadharBackUrl}
                title="Aadhar Card — Back"
              />
            </Grid>
          )}

          {profile.documents?.map((doc) => (
            <Grid
              size={{
                xs: 12,
                sm: 6,
              }}
              key={doc._id}
            >
              <DocumentCard
                url={doc.url}
                title={
                  doc.type === "OTHER"
                    ? doc.label || "Other Document"
                    : doc.type.replace(/_/g, " ")
                }
              />
            </Grid>
          ))}

          <Grid
            size={{
              xs: 12,
              sm: 6,
            }}
          >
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
// TEACHER FORM
// ======================================================

const TEACHER_EMPTY_FORM = {
  bio: "",
  phone: "",
  emergencyContact: {
    name: "",
    phone: "",
    relation: "",
  },
  address: {
    street: "",
    city: "",
    state: "",
    pincode: "",
  },
  // FIX: new — bank/payroll details are now self-editable until the
  // profile is verified (backend SELF_EDITABLE_FIELDS updated to match).
  bankAccount: "",
  ifsc: "",
  bankName: "",
  accountHolderName: "",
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

  bankAccount: profile?.bankAccount || "",
  ifsc: profile?.ifsc || "",
  bankName: profile?.bankName || "",
  accountHolderName: profile?.accountHolderName || "",
});

const validateTeacherForm = (form) => {
  const errors = {};

  const phone = form.phone.trim();

  const emergencyPhone = form.emergencyContact.phone.trim();

  const pincode = form.address.pincode.trim();

  const bio = form.bio.trim();

  const ifsc = form.ifsc.trim();

  if (phone && !/^[6-9]\d{9}$/.test(phone)) {
    errors.phone = "Enter a valid 10-digit mobile number.";
  }

  if (bio.length > 300) {
    errors.bio = "Bio cannot be more than 300 characters.";
  }

  if (emergencyPhone && !/^[6-9]\d{9}$/.test(emergencyPhone)) {
    errors.emergencyPhone = "Enter a valid 10-digit emergency phone number.";
  }

  // FIX: new — matches the backend's IFSC_REGEX so a bad IFSC is caught
  // before the request round-trip instead of only server-side.
  if (ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc.toUpperCase())) {
    errors.ifsc = "Enter a valid IFSC code (e.g. SBIN0001234).";
  }

  // FIX: was /^\d{6}$/, allowing a pincode starting with 0 — aligned with
  // the same rule used everywhere else (backend included).
  if (pincode && !/^[1-9]\d{5}$/.test(pincode)) {
    errors.pincode = "Enter a valid 6-digit pincode.";
  }

  return errors;
};

// ======================================================
// TEACHER
// ======================================================

function TeacherProfileView() {
  const { data: profile, isLoading, isError } = useMyTeacherProfile();

  const { mutate: updateProfile, isPending } = useUpdateMyTeacherProfile();

  const { mutate: uploadPhoto, isPending: isUploadingPhoto } =
    useUploadMyTeacherProfilePhoto();

  // FIX: was useUploadTeacherDocument() (the admin-only hook, which
  // requires { teacherId, formData } and hits a route a TEACHER-role
  // user is blocked from). Swapped to the new self-service hook, which
  // takes the FormData directly and posts to
  // /teachers/my-profile/documents.
  const { mutate: uploadDocument, isPending: isUploadingDocument } =
    useUploadMyTeacherDocument();

  // FIX: new — wires up the documentType-aware delete endpoint. Without
  // this, a teacher could upload documents into proper slots but never
  // remove one.
  const { mutate: deleteDocument, isPending: isDeletingDocument } =
    useDeleteMyTeacherDocument();

  const [editing, setEditing] = useState(false);

  const [form, setForm] = useState(TEACHER_EMPTY_FORM);

  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    if (!profile || editing) return;

    setForm(createTeacherForm(profile));
  }, [profile, editing]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleNestedChange = (section, field, value) => {
    setFormErrors((previous) => ({
      ...previous,
      [field]: "",
      [`${section}.${field}`]: "",
      ...(section === "emergencyContact" && field === "phone"
        ? {
            emergencyPhone: "",
          }
        : {}),
      ...(section === "address" && field === "pincode"
        ? {
            pincode: "",
          }
        : {}),
    }));

    setForm((previous) => ({
      ...previous,

      [section]: {
        ...previous[section],
        [field]: value,
      },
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

    if (Object.keys(errors).length > 0) {
      return;
    }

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

      // FIX: new — previously omitted entirely, so even after adding
      // the fields to the form the save button would silently drop them.
      bankAccount: form.bankAccount.trim(),
      ifsc: form.ifsc.trim(),
      bankName: form.bankName.trim(),
      accountHolderName: form.accountHolderName.trim(),
    };

    updateProfile(payload, {
      onSuccess: () => {
        setEditing(false);
        setFormErrors({});
      },
    });
  };

  if (isLoading) {
    return <ProfileLoading />;
  }

  if (isError || !profile) {
    return <ProfileError />;
  }

  const teacherDocuments = flattenTeacherDocuments(
    profile.documents,
    profile.user?._id,
  );

  const handleDocumentDelete = (doc) => {
    deleteDocument({ documentType: doc.documentType, documentId: doc.documentId });
  };

  return (
    <Box>
      <ProfileHeader profile={profile} type="teacher" />

      {/* ==================================================
          YOUR DETAILS
      ================================================== */}

      <SectionCard
        icon={<EditOutlinedIcon fontSize="small" />}
        title="Your Details"
        subtitle="You can update your personal contact details"
        action={
          <EditActions
            editing={editing}
            isPending={isPending}
            onEdit={handleEdit}
            onCancel={handleCancel}
            onSave={handleSave}
          />
        }
      >
        {Object.keys(formErrors).length > 0 && (
          <Alert
            severity="error"
            sx={{
              mb: 2,
              borderRadius: 2,
            }}
          >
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
              {/* PHONE */}

              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                }}
              >
                <TextField
                  fullWidth
                  size="small"
                  label="Phone"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  error={Boolean(formErrors.phone)}
                  helperText={formErrors.phone || "10-digit mobile number"}
                  inputProps={{
                    maxLength: 10,
                    inputMode: "numeric",
                  }}
                />
              </Grid>

              {/* BIO */}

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
                  inputProps={{
                    maxLength: 300,
                  }}
                />
              </Grid>

              {/* EMERGENCY TITLE */}

              <Grid size={{ xs: 12 }}>
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#374151",
                    mb: 1,
                  }}
                >
                  Emergency Contact
                </Typography>
              </Grid>

              {/* EMERGENCY NAME */}

              <Grid
                size={{
                  xs: 12,
                  sm: 4,
                }}
              >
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

              {/* EMERGENCY PHONE */}

              <Grid
                size={{
                  xs: 12,
                  sm: 4,
                }}
              >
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
                  inputProps={{
                    maxLength: 10,
                    inputMode: "numeric",
                  }}
                />
              </Grid>

              {/* RELATION */}

              <Grid
                size={{
                  xs: 12,
                  sm: 4,
                }}
              >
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

              {/* ADDRESS TITLE */}

              <Grid size={{ xs: 12 }}>
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#374151",
                    mb: 1,
                  }}
                >
                  Address
                </Typography>
              </Grid>

              {/* STREET */}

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

              {/* CITY */}

              <Grid
                size={{
                  xs: 12,
                  sm: 4,
                }}
              >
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

              {/* STATE */}

              <Grid
                size={{
                  xs: 12,
                  sm: 4,
                }}
              >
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

              {/* PINCODE */}

              <Grid
                size={{
                  xs: 12,
                  sm: 4,
                }}
              >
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
                  inputProps={{
                    maxLength: 6,
                    inputMode: "numeric",
                  }}
                />
              </Grid>

              {/* FIX: new — Bank / Payroll section. These fields exist
                  on the profile and now flow through
                  SELF_EDITABLE_FIELDS on the backend, but the edit form
                  never had inputs for them at all. */}
              <Grid size={{ xs: 12 }}>
                <Typography
                  sx={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#374151",
                    mt: 1,
                    mb: 1,
                  }}
                >
                  Bank Details
                </Typography>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Account Holder Name"
                  name="accountHolderName"
                  value={form.accountHolderName}
                  onChange={handleChange}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Bank Name"
                  name="bankName"
                  value={form.bankName}
                  onChange={handleChange}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Account Number"
                  name="bankAccount"
                  value={form.bankAccount}
                  onChange={handleChange}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  size="small"
                  label="IFSC Code"
                  name="ifsc"
                  value={form.ifsc}
                  onChange={handleChange}
                  error={Boolean(formErrors.ifsc)}
                  helperText={formErrors.ifsc || "e.g. SBIN0001234"}
                  inputProps={{ style: { textTransform: "uppercase" } }}
                />
              </Grid>
            </Grid>
          ) : (
            <Grid container spacing={2}>
              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                  md: 4,
                }}
              >
                <ReadField
                  label="Phone"
                  value={profile.phone}
                  icon={<PhoneOutlinedIcon sx={{ fontSize: 15 }} />}
                />
              </Grid>

              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                  md: 4,
                }}
              >
                <ReadField
                  label="City"
                  value={profile.address?.city}
                  icon={<LocationOnOutlinedIcon sx={{ fontSize: 15 }} />}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <ReadField label="Bio" value={profile.bio} />
              </Grid>

              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                }}
              >
                <ReadField
                  label="Emergency Contact"
                  value={profile.emergencyContact?.name}
                />
              </Grid>

              <Grid
                size={{
                  xs: 12,
                  sm: 6,
                }}
              >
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

              {/* FIX: new — bank details are now self-editable but the
                  read-only view never displayed them anywhere. */}
              <Grid size={{ xs: 12, sm: 6 }}>
                <ReadField
                  label="Bank Account"
                  value={
                    profile.bankName || profile.bankAccount
                      ? `${profile.bankName || ""} ${
                          profile.bankAccount ? `(•••• ${profile.bankAccount.slice(-4)})` : ""
                        }`.trim()
                      : ""
                  }
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <ReadField label="IFSC Code" value={profile.ifsc} />
              </Grid>
            </Grid>
          )}
        </Box>
      </SectionCard>

      {/* ==================================================
          OFFICIAL DETAILS
      ================================================== */}

      <SectionCard
        icon={<LockOutlinedIcon fontSize="small" />}
        title="Official Details"
        subtitle="These details are managed by the school admin"
      >
        <Grid container spacing={1.5}>
          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Employee ID"
              value={profile.employeeId}
              icon={<BadgeOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Joining Date"
              value={formatDate(profile.joiningDate)}
              icon={<CalendarMonthOutlinedIcon sx={{ fontSize: 15 }} />}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Experience"
              value={
                profile.experienceYears ? `${profile.experienceYears} yrs` : ""
              }
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Qualification" value={profile.qualification} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Specialization" value={profile.specialization} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Other Qualification" value={profile.otherQualification} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Employment Type" value={profile.employmentType} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Subjects"
              value={
                profile.subjects?.length ? profile.subjects.join(", ") : ""
              }
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Category" value={profile.category} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Religion" value={profile.religion} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Aadhar Number" value={profile.aadharNumber} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="PAN Number" value={profile.panNumber} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField
              label="Date of Birth"
              value={formatDate(profile.dateOfBirth)}
            />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Gender" value={profile.gender} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Blood Group" value={profile.bloodGroup} />
          </Grid>

          <Grid
            size={{
              xs: 12,
              sm: 6,
              md: 4,
            }}
          >
            <ReadField label="Marital Status" value={profile.maritalStatus} />
          </Grid>
        </Grid>
      </SectionCard>

      {/* ==================================================
          TEACHER DOCUMENTS
      ================================================== */}

      <SectionCard
        icon={<DescriptionOutlinedIcon fontSize="small" />}
        title="Documents"
        subtitle="View existing documents or upload a new document"
      >
        <Grid container spacing={1.5}>
          {/* FIX: was reading `profile.aadharCardUrl` (doesn't exist on
              the schema) and `Array.isArray(profile.documents)` (always
              false — documents is an object, not an array), so nothing
              ever rendered here. Now uses the flattened list built from
              the real documents object above. Each card's delete button
              only appears for documents the teacher uploaded themselves
              (see canDelete in flattenTeacherDocuments). */}
          {teacherDocuments.map((doc) => (
            <Grid size={{ xs: 12, sm: 6 }} key={doc.id}>
              <DocumentCard
                url={doc.url}
                title={doc.title}
                onDelete={doc.canDelete ? () => handleDocumentDelete(doc) : undefined}
                isDeleting={isDeletingDocument}
              />
            </Grid>
          ))}

          <Grid
            size={{
              xs: 12,
              md: 6,
            }}
          >
            {/* FIX: was the generic DocumentUploader (no type selector,
                so every upload landed in "Other"). Now uses
                TeacherDocumentUploader, which requires picking a real
                document type first. */}
            <TeacherDocumentUploader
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
// LOADING
// ======================================================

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
      <CircularProgress size={32} />

      <Typography
        sx={{
          fontSize: 13,
          color: "#6b7280",
        }}
      >
        Loading profile...
      </Typography>
    </Box>
  );
}

// ======================================================
// ERROR
// ======================================================

function ProfileError() {
  return (
    <Alert
      severity="error"
      sx={{
        borderRadius: 2.5,
      }}
    >
      Unable to load your profile. Please try again later.
    </Alert>
  );
}

// ======================================================
// PAGE
// ======================================================

export default function ProfilePage() {
  const { user, isLoading: authLoading } = useAuth();

  if (authLoading) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          backgroundColor: "#f8fafc",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  const role = user?.role;

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor: "#f8fafc",
        p: {
          xs: 1.25,
          sm: 2.5,
          md: 3,
          lg: 4,
        },
        overflowX: "hidden",
      }}
    >
      {/* PAGE HEADER */}

      <Box
        sx={{
          width: "100%",
          maxWidth: 1100,
          mx: "auto",
          mb: {
            xs: 2,
            md: 3,
          },
        }}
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
              backgroundColor: "#eef2ff",
              color: "#3150fd",
              flexShrink: 0,
            }}
          >
            <PersonOutlineOutlinedIcon />
          </Box>

          <Box sx={{ minWidth: 0 }}>
            <Typography
              sx={{
                fontSize: {
                  xs: 22,
                  sm: 25,
                  md: 28,
                },
                fontWeight: 750,
                color: "#111827",
                lineHeight: 1.2,
              }}
            >
              My Profile
            </Typography>

            <Typography
              sx={{
                mt: 0.5,
                fontSize: {
                  xs: 12.5,
                  sm: 14,
                },
                color: "#6b7280",
              }}
            >
              View and update your profile details.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* CONTENT */}

      <Box
        sx={{
          width: "100%",
          maxWidth: 1100,
          mx: "auto",
        }}
      >
        {role === "STUDENT" && <StudentProfileView />}

        {role === "TEACHER" && <TeacherProfileView />}

        {!["STUDENT", "TEACHER"].includes(role) && (
          <Paper
            elevation={0}
            sx={{
              p: {
                xs: 2,
                sm: 3,
              },
              borderRadius: 3,
              border: "1px solid #e5e7eb",
              backgroundColor: "#fff",
            }}
          >
            <Stack
              direction={{
                xs: "column",
                sm: "row",
              }}
              spacing={2}
              alignItems={{
                xs: "flex-start",
                sm: "center",
              }}
            >
              <Avatar
                sx={{
                  bgcolor: "#3150fd",
                  width: {
                    xs: 60,
                    sm: 68,
                  },
                  height: {
                    xs: 60,
                    sm: 68,
                  },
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
                    color: "#6b7280",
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
                  sx={{
                    mt: 1,
                    height: 28,
                    fontWeight: 600,
                  }}
                />
              </Box>
            </Stack>
          </Paper>
        )}
      </Box>
    </Box>
  );
}