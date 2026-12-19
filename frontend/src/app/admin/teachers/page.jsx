"use client";

import { useMemo, useRef, useState } from "react";

import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  TextField,
  Grid,
  Divider,
  Stack,
  InputAdornment,
  MenuItem,
  Pagination,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Chip,
  IconButton,
  Tooltip,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  PersonOutline,
  EmailOutlined,
  LockOutlined,
  SchoolOutlined,
  PhoneOutlined,
  LocationCityOutlined,
  SaveOutlined,
  BadgeOutlined,
  EventOutlined,
  WorkHistoryOutlined,
  FingerprintOutlined,
  PublicOutlined,
  EditOutlined,
  VisibilityOutlined,
  CloseOutlined,
  UploadFileOutlined,
  AccountBalanceOutlined,
  ContactEmergencyOutlined,
  DeleteOutline,
  DescriptionOutlined,
  PersonAddOutlined,
  DownloadOutlined,
  AddOutlined,
  Search,
} from "@mui/icons-material";

import {
  useCreateTeacher,
  useAllTeachers,
  useUpdateTeacherByAdmin,
  useUploadTeacherDocument,
  useDeleteTeacherDocument,
  useImportTeachers,
  useExportTeachers,
} from "@/hooks/useTeacher";

import { useSchool } from "@/hooks/useSchool";

// ======================================================
// UI TOKENS (AllLeads jaisa)
// ======================================================

const BRAND = "#6B12B7";
const TABLE_LINE = "#e0e0e0";
const MUTED = "#6b7280";

// ======================================================
// CONSTANTS
// ======================================================

const PROFILE_STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending (not filled yet)" },
  { value: "SUBMITTED", label: "Submitted (awaiting review)" },
  { value: "VERIFIED", label: "Verified (locks self-edit)" },
  { value: "REJECTED", label: "Rejected" },
];

const documentTypes = [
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

const ARRAY_DOCUMENT_TYPES = [
  "degreeCertificates",
  "experienceCertificates",
  "otherDocuments",
];

const SINGLE_DOC_LABELS = {
  aadharCard: "Aadhar Card",
  panCard: "PAN Card",
  resume: "Resume",
  passbook: "Bank Passbook",
  offerLetter: "Offer Letter",
  joiningLetter: "Joining Letter",
  appointmentLetter: "Appointment Letter",
};

// ======================================================
// FORM SHAPE
// ======================================================

const emptyForm = {
  name: "",
  email: "",
  password: "",

  school: "",
  qualification: "",
  specialization: "",
  otherQualification: "",
  employmentType: "FULL_TIME",
  previousInstitutions: "",
  subjects: "",

  phone: "",
  alternatePhone: "",
  personalEmail: "",

  street: "",
  city: "",
  state: "",
  pincode: "",

  emergencyName: "",
  emergencyPhone: "",
  emergencyRelation: "",

  employeeId: "",
  joiningDate: "",
  experienceYears: "",

  aadharNumber: "",
  panNumber: "",
  nationality: "Indian",
  category: "",
  religion: "",
  dateOfBirth: "",
  gender: "",
  bloodGroup: "",
  maritalStatus: "",

  bankAccount: "",
  ifsc: "",
  bankName: "",
  accountHolderName: "",

  status: "ACTIVE",
  profileStatus: "PENDING",
};

function flattenTeacherDocuments(documents) {
  if (!documents) return [];

  const items = [];

  for (const [key, label] of Object.entries(SINGLE_DOC_LABELS)) {
    const doc = documents[key];
    if (doc?.url) {
      items.push({ documentType: key, documentId: null, url: doc.url, title: label });
    }
  }

  (documents.degreeCertificates || []).forEach((doc) => {
    if (doc?.url) {
      items.push({ documentType: "degreeCertificates", documentId: doc._id, url: doc.url, title: "Degree Certificate" });
    }
  });

  (documents.experienceCertificates || []).forEach((doc) => {
    if (doc?.url) {
      items.push({ documentType: "experienceCertificates", documentId: doc._id, url: doc.url, title: "Experience Certificate" });
    }
  });

  (documents.otherDocuments || []).forEach((doc) => {
    if (doc?.url) {
      items.push({ documentType: "otherDocuments", documentId: doc._id, url: doc.url, title: doc.name || "Other Document" });
    }
  });

  return items;
}

function getFormFromTeacher(teacher) {
  const address = teacher?.address || {};
  const emergency = teacher?.emergencyContact || {};

  return {
    name: teacher?.user?.name || "",
    email: teacher?.user?.email || "",
    password: "",

    school: teacher?.school?._id || teacher?.school || "",
    qualification: teacher?.qualification || "",
    specialization: teacher?.specialization || "",
    otherQualification: teacher?.otherQualification || "",
    employmentType: teacher?.employmentType || "FULL_TIME",
    previousInstitutions: Array.isArray(teacher?.previousInstitutions)
      ? teacher.previousInstitutions.join(", ")
      : "",
    subjects: Array.isArray(teacher?.subjects) ? teacher.subjects.join(", ") : "",

    phone: teacher?.phone || "",
    alternatePhone: teacher?.alternatePhone || "",
    personalEmail: teacher?.personalEmail || "",

    street: address.street || "",
    city: address.city || "",
    state: address.state || "",
    pincode: address.pincode || "",

    emergencyName: emergency.name || "",
    emergencyPhone: emergency.phone || "",
    emergencyRelation: emergency.relation || "",

    employeeId: teacher?.employeeId || "",
    joiningDate: teacher?.joiningDate ? teacher.joiningDate.substring(0, 10) : "",
    experienceYears: teacher?.experienceYears ?? "",

    aadharNumber: teacher?.aadharNumber || "",
    panNumber: teacher?.panNumber || "",
    nationality: teacher?.nationality || "Indian",
    category: teacher?.category || "",
    religion: teacher?.religion || "",
    dateOfBirth: teacher?.dateOfBirth ? teacher.dateOfBirth.substring(0, 10) : "",
    gender: teacher?.gender || "",
    bloodGroup: teacher?.bloodGroup || "",
    maritalStatus: teacher?.maritalStatus || "",

    bankAccount: teacher?.bankAccount || "",
    ifsc: teacher?.ifsc || "",
    bankName: teacher?.bankName || "",
    accountHolderName: teacher?.accountHolderName || "",

    status: teacher?.status || "ACTIVE",
    profileStatus: teacher?.profileStatus || "PENDING",
  };
}

// getPayload — mode-aware. Create mode name/email/password bhejta hai
// (createTeacher backend User + TeacherProfile dono banata hai).
// Edit mode name/email/password KABHI nahi bhejta — backend inhe
// ADMIN_ONLY_FIELDS mein include hi nahi karta, isliye bhejna faltu hai.
function getPayload(form, isEdit) {
  const payload = {
    school: form.school || null,

    qualification: form.qualification.trim(),
    specialization: form.specialization.trim(),
    otherQualification: form.otherQualification.trim(),
    employmentType: form.employmentType,

    previousInstitutions: form.previousInstitutions
      ? form.previousInstitutions.split(",").map((x) => x.trim()).filter(Boolean)
      : [],

    subjects: form.subjects
      ? form.subjects.split(",").map((x) => x.trim()).filter(Boolean)
      : [],

    phone: form.phone.trim(),
    alternatePhone: form.alternatePhone.trim(),
    personalEmail: form.personalEmail.trim(),

    address: {
      street: form.street.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
    },

    emergencyContact: {
      name: form.emergencyName.trim(),
      phone: form.emergencyPhone.trim(),
      relation: form.emergencyRelation.trim(),
    },

    employeeId: form.employeeId.trim(),
    joiningDate: form.joiningDate || null,
    experienceYears: form.experienceYears === "" ? 0 : Number(form.experienceYears),

    aadharNumber: form.aadharNumber.trim(),
    panNumber: form.panNumber.trim(),
    nationality: form.nationality.trim(),
    category: form.category,
    religion: form.religion.trim(),
    dateOfBirth: form.dateOfBirth || null,
    gender: form.gender,
    bloodGroup: form.bloodGroup,
    maritalStatus: form.maritalStatus,

    bankAccount: form.bankAccount.trim(),
    ifsc: form.ifsc.trim(),
    bankName: form.bankName.trim(),
    accountHolderName: form.accountHolderName.trim(),
  };

  if (!isEdit) {
    // sirf create pe jaate hain — backend User document yahin banata hai
    payload.name = form.name.trim();
    payload.email = form.email.trim();
    payload.password = form.password;
  }

  if (isEdit) {
    payload.status = form.status;
    payload.profileStatus = form.profileStatus;
  }

  return payload;
}

function validateForm(form, isEdit) {
  const errors = {};

  if (!isEdit) {
    if (!form.name.trim()) errors.name = "Teacher name is required";
    if (!form.email.trim()) errors.email = "Email is required";
    if (!form.password) errors.password = "Password is required";
    if (form.password && form.password.length < 6) errors.password = "Minimum 6 characters";
  }

  if (!form.qualification.trim()) {
    errors.qualification = "Qualification is required";
  }

  if (form.phone && !/^[6-9]\d{9}$/.test(form.phone.trim())) {
    errors.phone = "Enter valid 10 digit mobile number";
  }

  if (form.alternatePhone && !/^[6-9]\d{9}$/.test(form.alternatePhone.trim())) {
    errors.alternatePhone = "Enter valid 10 digit mobile number";
  }

  if (form.pincode && !/^[1-9]\d{5}$/.test(form.pincode.trim())) {
    errors.pincode = "Enter valid 6 digit pincode";
  }

  if (form.aadharNumber && !/^\d{12}$/.test(form.aadharNumber.trim())) {
    errors.aadharNumber = "Aadhar must contain 12 digits";
  }

  if (form.panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]$/i.test(form.panNumber.trim())) {
    errors.panNumber = "Enter valid PAN number";
  }

  if (form.experienceYears !== "" && Number(form.experienceYears) < 0) {
    errors.experienceYears = "Experience cannot be negative";
  }

  if (form.dateOfBirth) {
    const dob = new Date(form.dateOfBirth);
    if (dob > new Date()) errors.dateOfBirth = "Cannot be in the future";
  }

  return errors;
}

// ======================================================
// FIELD COMPONENT
// ======================================================

function Field({ label, name, value, onChange, icon, type = "text", disabled, tooltip, ...props }) {
  const field = (
    <TextField
      fullWidth
      label={label}
      name={name}
      value={value}
      onChange={onChange}
      type={type}
      disabled={disabled}
      InputLabelProps={type === "date" ? { shrink: true } : undefined}
      InputProps={
        icon
          ? { startAdornment: <InputAdornment position="start">{icon}</InputAdornment> }
          : undefined
      }
      {...props}
    />
  );

  if (disabled && tooltip) {
    return (
      <Tooltip title={tooltip} arrow>
        <span style={{ display: "block" }}>{field}</span>
      </Tooltip>
    );
  }

  return field;
}

// ======================================================
// TEACHER FORM DIALOG — same dialog for Create & Edit
// ======================================================

function TeacherFormDialog({ open, mode, form, errors, onChange, onClose, onSubmit, isPending, schools }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isEdit = mode === "edit";

  const lockedFieldTooltip = "Name/Email can't be changed from here — only during account creation.";

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md" fullScreen={isMobile}>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography
          component="span"
          variant="h6"
          fontWeight={800}
          display="block"
        >
          {isEdit ? "Edit Teacher" : "Create Teacher"}
        </Typography>

        <Typography variant="body2" color="text.secondary">
          {isEdit
            ? "Update the teacher's professional and personal information."
            : "Fill in the complete teacher information."}
        </Typography>
      </DialogTitle>

      <DialogContent dividers sx={{ pt: 2 }}>
        <SectionTitle>Basic Information</SectionTitle>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Field
              label="Teacher Name"
              name="name"
              value={form.name}
              onChange={onChange}
              icon={<PersonOutline />}
              error={!!errors.name}
              helperText={errors.name}
              disabled={isEdit}
              tooltip={isEdit ? lockedFieldTooltip : undefined}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              icon={<EmailOutlined />}
              error={!!errors.email}
              helperText={errors.email}
              disabled={isEdit}
              tooltip={isEdit ? lockedFieldTooltip : undefined}
            />
          </Grid>

          {!isEdit && (
            <Grid item xs={12} md={6}>
              <Field
                label="Password"
                name="password"
                type="password"
                value={form.password}
                onChange={onChange}
                icon={<LockOutlined />}
                error={!!errors.password}
                helperText={errors.password}
              />
            </Grid>
          )}

          <Grid item xs={12} md={isEdit ? 6 : 6}>
            <Field
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={onChange}
              icon={<PhoneOutlined />}
              inputProps={{ maxLength: 10 }}
              error={!!errors.phone}
              helperText={errors.phone}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              select
              label="School"
              name="school"
              value={form.school}
              onChange={onChange}
              helperText="Which school this teacher belongs to"
            >
              <MenuItem value="">
                <em>Not assigned</em>
              </MenuItem>

              {schools.map((s) => (
                <MenuItem key={s._id} value={s._id}>
                  {s.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>

        <SectionTitle>Professional Information</SectionTitle>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Field
              label="Qualification"
              name="qualification"
              value={form.qualification}
              onChange={onChange}
              icon={<SchoolOutlined />}
              error={!!errors.qualification}
              helperText={errors.qualification}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field
              label="Specialization"
              name="specialization"
              value={form.specialization}
              onChange={onChange}
            />
          </Grid>

          <Grid item xs={12}>
            <Field
              label="Other Qualification"
              name="otherQualification"
              value={form.otherQualification}
              onChange={onChange}
              multiline
              minRows={2}
              helperText="Anything beyond diploma/graduation — a second degree, certification, etc. (optional)"
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <TextField
              fullWidth
              select
              label="Employment Type"
              name="employmentType"
              value={form.employmentType}
              onChange={onChange}
            >
              <MenuItem value="FULL_TIME">Full Time</MenuItem>
              <MenuItem value="PART_TIME">Part Time</MenuItem>
              <MenuItem value="CONTRACT">Contract</MenuItem>
              <MenuItem value="GUEST">Guest</MenuItem>
            </TextField>
          </Grid>

          <Grid item xs={12} md={6}>
            <Field
              label="Subjects"
              name="subjects"
              value={form.subjects}
              onChange={onChange}
              placeholder="Maths, Science"
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field
              label="Previous Institutions"
              name="previousInstitutions"
              value={form.previousInstitutions}
              onChange={onChange}
              placeholder="School A, School B"
            />
          </Grid>
        </Grid>

        <SectionTitle>Address</SectionTitle>

        <Grid container spacing={2}>
          <Grid item xs={12}>
            <Field label="Street" name="street" value={form.street} onChange={onChange} />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field
              label="City"
              name="city"
              value={form.city}
              onChange={onChange}
              icon={<LocationCityOutlined />}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field label="State" name="state" value={form.state} onChange={onChange} />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field
              label="Pincode"
              name="pincode"
              value={form.pincode}
              onChange={onChange}
              inputProps={{ maxLength: 6 }}
              error={!!errors.pincode}
              helperText={errors.pincode}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field
              label="Alternate Phone"
              name="alternatePhone"
              value={form.alternatePhone}
              onChange={onChange}
              error={!!errors.alternatePhone}
              helperText={errors.alternatePhone}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field
              label="Personal Email"
              name="personalEmail"
              type="email"
              value={form.personalEmail}
              onChange={onChange}
            />
          </Grid>
        </Grid>

        <SectionTitle>Employment Details</SectionTitle>

        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Field
              label="Employee ID"
              name="employeeId"
              value={form.employeeId}
              onChange={onChange}
              icon={<BadgeOutlined />}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field
              label="Joining Date"
              name="joiningDate"
              type="date"
              value={form.joiningDate}
              onChange={onChange}
              icon={<EventOutlined />}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field
              label="Experience Years"
              name="experienceYears"
              type="number"
              value={form.experienceYears}
              onChange={onChange}
              icon={<WorkHistoryOutlined />}
              error={!!errors.experienceYears}
              helperText={errors.experienceYears}
            />
          </Grid>

          {isEdit && (
            <>
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Enrollment Status"
                  name="status"
                  value={form.status}
                  onChange={onChange}
                >
                  <MenuItem value="ACTIVE">Active</MenuItem>
                  <MenuItem value="LEFT">Left</MenuItem>
                </TextField>
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  select
                  label="Verification Status"
                  name="profileStatus"
                  value={form.profileStatus}
                  onChange={onChange}
                  helperText="VERIFIED locks the teacher's own self-edit"
                >
                  {PROFILE_STATUS_OPTIONS.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </>
          )}
        </Grid>

        <SectionTitle>Identity & Personal</SectionTitle>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Field
              label="Aadhar Number"
              name="aadharNumber"
              value={form.aadharNumber}
              onChange={onChange}
              icon={<FingerprintOutlined />}
              inputProps={{ maxLength: 12 }}
              error={!!errors.aadharNumber}
              helperText={errors.aadharNumber}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field
              label="PAN Number"
              name="panNumber"
              value={form.panNumber}
              onChange={onChange}
              inputProps={{ maxLength: 10 }}
              error={!!errors.panNumber}
              helperText={errors.panNumber}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field
              label="Nationality"
              name="nationality"
              value={form.nationality}
              onChange={onChange}
              icon={<PublicOutlined />}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <TextField fullWidth select label="Category" name="category" value={form.category} onChange={onChange}>
              <MenuItem value="">Select</MenuItem>
              {["GENERAL", "OBC", "SC", "ST", "EWS"].map((x) => (
                <MenuItem key={x} value={x}>{x}</MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} md={4}>
            <Field label="Religion" name="religion" value={form.religion} onChange={onChange} />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field
              label="Date of Birth"
              name="dateOfBirth"
              type="date"
              value={form.dateOfBirth}
              onChange={onChange}
              error={!!errors.dateOfBirth}
              helperText={errors.dateOfBirth}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <TextField fullWidth select label="Gender" name="gender" value={form.gender} onChange={onChange}>
              <MenuItem value="">Select</MenuItem>
              <MenuItem value="MALE">Male</MenuItem>
              <MenuItem value="FEMALE">Female</MenuItem>
              <MenuItem value="OTHER">Other</MenuItem>
            </TextField>
          </Grid>

          <Grid item xs={12} md={4}>
            <TextField fullWidth select label="Blood Group" name="bloodGroup" value={form.bloodGroup} onChange={onChange}>
              <MenuItem value="">Select</MenuItem>
              {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((x) => (
                <MenuItem key={x} value={x}>{x}</MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid item xs={12} md={4}>
            <TextField fullWidth select label="Marital Status" name="maritalStatus" value={form.maritalStatus} onChange={onChange}>
              <MenuItem value="">Select</MenuItem>
              <MenuItem value="SINGLE">Single</MenuItem>
              <MenuItem value="MARRIED">Married</MenuItem>
              <MenuItem value="DIVORCED">Divorced</MenuItem>
              <MenuItem value="WIDOWED">Widowed</MenuItem>
            </TextField>
          </Grid>
        </Grid>

        <SectionTitle>Emergency Contact</SectionTitle>

        <Grid container spacing={2}>
          <Grid item xs={12} md={4}>
            <Field
              label="Contact Name"
              name="emergencyName"
              value={form.emergencyName}
              onChange={onChange}
              icon={<ContactEmergencyOutlined />}
            />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field label="Contact Phone" name="emergencyPhone" value={form.emergencyPhone} onChange={onChange} />
          </Grid>

          <Grid item xs={12} md={4}>
            <Field label="Relation" name="emergencyRelation" value={form.emergencyRelation} onChange={onChange} />
          </Grid>
        </Grid>

        <SectionTitle>Bank / Payroll</SectionTitle>

        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Field
              label="Bank Account"
              name="bankAccount"
              value={form.bankAccount}
              onChange={onChange}
              icon={<AccountBalanceOutlined />}
            />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field label="IFSC" name="ifsc" value={form.ifsc} onChange={onChange} />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field label="Bank Name" name="bankName" value={form.bankName} onChange={onChange} />
          </Grid>

          <Grid item xs={12} md={6}>
            <Field
              label="Account Holder Name"
              name="accountHolderName"
              value={form.accountHolderName}
              onChange={onChange}
            />
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={isPending} sx={{ textTransform: "none" }}>
          Cancel
        </Button>

        <Button
          variant="contained"
          startIcon={isEdit ? <SaveOutlined /> : <PersonAddOutlined />}
          onClick={onSubmit}
          disabled={isPending}
          sx={{ minWidth: 140, textTransform: "none", fontWeight: 700 }}
        >
          {isPending ? "Saving..." : isEdit ? "Save Changes" : "Create Teacher"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ======================================================
// SECTION TITLE
// ======================================================

function SectionTitle({ children }) {
  return (
    <Box sx={{ mt: 3, mb: 2, pb: 1, borderBottom: "1px solid #e2e8f0" }}>
      <Typography fontSize={13} fontWeight={800} color="#475569">
        {children}
      </Typography>
    </Box>
  );
}

// ======================================================
// PAGE
// ======================================================

export default function TeachersPage() {
  const { mutate: createTeacher, isPending: creating } = useCreateTeacher();
  const { data: teachers = [], isLoading } = useAllTeachers();
  const { mutate: updateTeacher, isPending: updating } = useUpdateTeacherByAdmin();
  const { mutate: uploadDocument, isPending: uploading } = useUploadTeacherDocument();
  const { mutate: deleteDocument, isPending: deletingDocument } = useDeleteTeacherDocument();
  const importTeachersMutation = useImportTeachers();
  const exportTeachersMutation = useExportTeachers();
  const teacherExcelInputRef = useRef(null);

  // FIX: naya — Teachers ke liye bhi Student module jaisa hi Excel
  // Import/Export add kiya. Import sirf naye teachers CREATE karta hai
  // (same as student import) — existing teacher kabhi overwrite nahi
  // hota, duplicate email sirf us row ko fail karta hai.
  const handleTeacherExcelImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith(".xlsx") && !fileName.endsWith(".xls")) {
      event.target.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    importTeachersMutation.mutate(formData, {
      onSuccess: (res) => setTeacherImportResult(res?.data?.data || null),
    });
    event.target.value = "";
  };

  const handleTeacherExcelExport = () => {
    exportTeachersMutation.mutate({});
  };

  const [teacherImportResult, setTeacherImportResult] = useState(null);
  const { data: school, isLoading: schoolsLoading } = useSchool();
  const schools = useMemo(() => {
    return school ? [school] : [];
  }, [school]);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [formMode, setFormMode] = useState(null); // "create" | "edit" | null
  const [activeTeacher, setActiveTeacher] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});

  const [viewTeacher, setViewTeacher] = useState(null);

  const [documentTeacher, setDocumentTeacher] = useState(null);
  const [documentType, setDocumentType] = useState("aadharCard");
  const [documentFile, setDocumentFile] = useState(null);
  const [documentName, setDocumentName] = useState("");
  const [documentErrors, setDocumentErrors] = useState({});

  // table search + pagination (client-side)
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const liveDocumentTeacher = documentTeacher
    ? teachers.find((t) => t._id === documentTeacher._id) || documentTeacher
    : null;

  const documentTeacherDocs = flattenTeacherDocuments(liveDocumentTeacher?.documents);

  const isPending = formMode === "edit" ? updating : creating;

  // ====================================================
  // SEARCH + PAGINATION
  // ====================================================

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;

    return teachers.filter((t) =>
      [t.user?.name, t.user?.email, t.employeeId, t.school?.name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [teachers, search]);

  const totalCount = filteredTeachers.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  const pagedTeachers = useMemo(
    () => filteredTeachers.slice(startIndex, startIndex + pageSize),
    [filteredTeachers, startIndex, pageSize],
  );

  // ====================================================
  // OPEN / CLOSE DIALOG
  // ====================================================

  const handleOpenCreate = () => {
    setForm(emptyForm);
    setErrors({});
    setActiveTeacher(null);
    setFormMode("create");
  };

  const handleOpenEdit = (teacher) => {
    setForm(getFormFromTeacher(teacher));
    setErrors({});
    setActiveTeacher(teacher);
    setFormMode("edit");
  };

  const handleCloseForm = () => {
    if (isPending) return;
    setFormMode(null);
    setActiveTeacher(null);
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = () => {
    const isEdit = formMode === "edit";
    const validationErrors = validateForm(form, isEdit);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (isEdit) {
      updateTeacher(
        { teacherId: activeTeacher._id, data: getPayload(form, true) },
        { onSuccess: handleCloseForm },
      );
    } else {
      createTeacher(getPayload(form, false), { onSuccess: handleCloseForm });
    }
  };

  // ====================================================
  // DOCUMENTS
  // ====================================================

  const handleDocumentUpload = () => {
    if (!documentTeacher || !documentFile) return;

    if (documentType === "otherDocuments" && !documentName.trim()) {
      setDocumentErrors((prev) => ({ ...prev, documentName: "Document name is required for 'Other'" }));
      return;
    }

    const fd = new FormData();
    fd.append("file", documentFile);
    fd.append("documentType", documentType);

    if (documentType === "otherDocuments") {
      fd.append("documentName", documentName.trim() || documentFile.name);
    }

    uploadDocument(
      { teacherId: documentTeacher._id, formData: fd },
      {
        onSuccess: () => {
          setDocumentFile(null);
          setDocumentName("");
          setDocumentType("aadharCard");
          setDocumentErrors({});
        },
      },
    );
  };

  const handleDocumentDelete = (doc) => {
    if (!documentTeacher) return;

    deleteDocument({
      teacherId: documentTeacher._id,
      documentType: doc.documentType,
      documentId: doc.documentId,
    });
  };

  const closeDocumentDialog = () => {
    setDocumentTeacher(null);
    setDocumentFile(null);
    setDocumentName("");
    setDocumentType("aadharCard");
    setDocumentErrors({});
  };

  // ====================================================
  // STYLES (AllLeads jaisa)
  // ====================================================

  const toolbarFieldSx = {
    "& .MuiOutlinedInput-root": {
      height: "35px",
      fontSize: "13px",
      bgcolor: "#fff",
      "& input": {
        fontSize: "13px",
        height: "100%",
        padding: "8px 12px",
        boxSizing: "border-box",
      },
    },
    "& .MuiOutlinedInput-root.Mui-focused fieldset": { borderColor: BRAND },
  };

  const toolbarBtnSx = {
    height: "35px",
    minHeight: "35px",
    padding: "8px",
    fontWeight: 400,
    fontSize: "12px",
    textTransform: "none",
    boxShadow: "none",
  };

  const outlinedBtnSx = {
    ...toolbarBtnSx,
    color: BRAND,
    borderColor: BRAND,
    "&:hover": { borderColor: BRAND, bgcolor: "#f6f0fc" },
  };

  const headCellSx = {
    bgcolor: BRAND,
    color: "#fff",
    fontWeight: 600,
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    whiteSpace: "nowrap",
    py: 1,
    px: 1.5,
    borderBottom: "none",
  };

  const bodyCellSx = {
    fontSize: 13,
    color: "#222",
    py: 0.75,
    px: 1.5,
    borderBottom: `1px solid ${TABLE_LINE}`,
  };

  const chipSx = { height: 22, fontSize: 11, fontWeight: 600, borderRadius: 1 };

  // ====================================================
  // RENDER
  // ====================================================

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f7f6fb", px: { xs: 1.25, sm: 2, md: 0.5 } }}>
      <Card sx={{ mt: 0, borderRadius: 2, boxShadow: "0 1px 4px rgba(0,0,0,0.10)" }}>
        <CardContent>
          <input
            ref={teacherExcelInputRef}
            type="file"
            accept=".xlsx,.xls"
            hidden
            onChange={handleTeacherExcelImport}
          />

          {/* TOOLBAR: title left, search + buttons right */}
          <Box
            sx={{
              display: { md: "flex", xs: "block" },
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography
              sx={{
                fontSize: "18px",
                fontWeight: 600,
                color: "black",
                px: 1,
                mb: { md: 0, xs: 1.5 },
              }}
            >
              Teachers
            </Typography>

            <Box
              sx={{
                display: { md: "flex", xs: "block" },
                gap: 0.5,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <TextField
                placeholder="Search teachers..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                size="small"
                sx={{
                  ...toolbarFieldSx,
                  mb: { md: 0, xs: 1 },
                  minWidth: { md: "350px", xs: "100%" },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search sx={{ fontSize: 18, color: "#9ca3af" }} />
                    </InputAdornment>
                  ),
                }}
              />

              <Button
                variant="outlined"
                size="small"
                onClick={() => teacherExcelInputRef.current?.click()}
                disabled={importTeachersMutation.isPending}
                sx={{ ...outlinedBtnSx, mr: { md: 0, xs: 1 }, mb: { md: 0, xs: 1 } }}
              >
                <UploadFileOutlined sx={{ fontSize: "16px", marginRight: "3px" }} />
                {importTeachersMutation.isPending ? "Importing..." : "Import Excel"}
              </Button>

              <Button
                variant="outlined"
                size="small"
                onClick={handleTeacherExcelExport}
                disabled={exportTeachersMutation.isPending}
                sx={{ ...outlinedBtnSx, mr: { md: 0, xs: 1 }, mb: { md: 0, xs: 1 } }}
              >
                <DownloadOutlined sx={{ fontSize: "16px", marginRight: "3px" }} />
                {exportTeachersMutation.isPending ? "Exporting..." : "Export Excel"}
              </Button>

              <Button
                variant="contained"
                size="small"
                onClick={handleOpenCreate}
                sx={{
                  ...toolbarBtnSx,
                  mr: { md: 0.25, xs: 1 },
                  mb: { md: 0, xs: 1 },
                  background: `${BRAND} !important`,
                  color: "#fff",
                  "&:hover": { background: `${BRAND} !important` },
                }}
              >
                <AddOutlined sx={{ fontSize: "16px", marginRight: "3px" }} />
                Create New
              </Button>
            </Box>
          </Box>

          {/* TABLE */}
          <Box sx={{ mt: 2 }}>
            <Box
              sx={{
                width: "100%",
                overflowX: "auto",
                border: `1px solid ${TABLE_LINE}`,
                borderRadius: 1,
              }}
            >
              <Table size="small" sx={{ minWidth: 860, tableLayout: "fixed" }}>
                <TableHead>
                  <TableRow>
                    <TableCell align="center" sx={{ ...headCellSx, width: 60 }}>S.No.</TableCell>
                    <TableCell sx={{ ...headCellSx, width: "26%" }}>Teacher</TableCell>
                    <TableCell sx={{ ...headCellSx, width: "18%" }}>School</TableCell>
                    <TableCell sx={{ ...headCellSx, width: 130 }}>Employee ID</TableCell>
                    <TableCell sx={{ ...headCellSx, width: 100 }}>Status</TableCell>
                    <TableCell sx={{ ...headCellSx, width: 130 }}>Verification</TableCell>
                    <TableCell align="center" sx={{ ...headCellSx, width: 130 }}>Action</TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {isLoading && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 4, borderBottom: 0 }}>
                        <CircularProgress size={28} sx={{ color: BRAND }} />
                      </TableCell>
                    </TableRow>
                  )}

                  {!isLoading &&
                    pagedTeachers.map((teacher, index) => (
                      <TableRow
                        key={teacher._id}
                        hover
                        sx={{
                          "&:hover": { bgcolor: "#f9f5fd" },
                          "&:last-child td": { borderBottom: 0 },
                        }}
                      >
                        <TableCell align="center" sx={bodyCellSx}>
                          {startIndex + index + 1}
                        </TableCell>

                        <TableCell sx={bodyCellSx}>
                          <Typography noWrap sx={{ fontSize: 13, fontWeight: 600 }}>
                            {teacher.user?.name || "--"}
                          </Typography>
                          <Typography noWrap sx={{ fontSize: 12, color: MUTED }}>
                            {teacher.user?.email || "--"}
                          </Typography>
                        </TableCell>

                        <TableCell sx={bodyCellSx}>
                          <Typography noWrap sx={{ fontSize: 13 }}>
                            {teacher.school?.name || "--"}
                          </Typography>
                        </TableCell>

                        <TableCell sx={bodyCellSx}>
                          {teacher.employeeId ? (
                            <Chip label={teacher.employeeId} size="small" variant="outlined" sx={chipSx} />
                          ) : (
                            "--"
                          )}
                        </TableCell>

                        <TableCell sx={bodyCellSx}>
                          <Chip
                            label={teacher.status || "ACTIVE"}
                            size="small"
                            color={teacher.status === "LEFT" ? "default" : "success"}
                            sx={chipSx}
                          />
                        </TableCell>

                        <TableCell sx={bodyCellSx}>
                          <Chip
                            label={teacher.profileStatus || "PENDING"}
                            size="small"
                            color={
                              teacher.profileStatus === "VERIFIED"
                                ? "success"
                                : teacher.profileStatus === "REJECTED"
                                  ? "error"
                                  : "warning"
                            }
                            variant="outlined"
                            sx={chipSx}
                          />
                        </TableCell>

                        <TableCell align="center" sx={bodyCellSx}>
                          <Stack direction="row" justifyContent="center">
                            <Tooltip title="View">
                              <IconButton size="small" sx={{ color: "#555" }} onClick={() => setViewTeacher(teacher)}>
                                <VisibilityOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Edit">
                              <IconButton size="small" sx={{ color: BRAND }} onClick={() => handleOpenEdit(teacher)}>
                                <EditOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Documents">
                              <IconButton size="small" sx={{ color: "#0288d1" }} onClick={() => setDocumentTeacher(teacher)}>
                                <UploadFileOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}

                  {!isLoading && totalCount === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} align="center" sx={{ py: 5, fontSize: 13, color: MUTED, borderBottom: 0 }}>
                        No teachers found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Box>
          </Box>

          {/* PAGINATION */}
          {!isLoading && totalCount > 0 && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              sx={{ p: 1, borderTop: `1px solid ${TABLE_LINE}`, mt: 2 }}
            >
              <Typography sx={{ fontSize: 12.5, color: MUTED }}>
                Showing {startIndex + 1}–{Math.min(startIndex + pageSize, totalCount)} of {totalCount}
              </Typography>

              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Stack direction="row" alignItems="center" spacing={0.75}>
                  <Typography sx={{ fontSize: 12.5, color: MUTED }}>Rows</Typography>
                  <TextField
                    select
                    size="small"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    sx={{
                      "& .MuiOutlinedInput-root": { fontSize: 13, height: 30, bgcolor: "#fff" },
                      "& .MuiOutlinedInput-root.Mui-focused fieldset": { borderColor: BRAND },
                    }}
                  >
                    {[10, 25, 50, 100].map((n) => (
                      <MenuItem key={n} value={n} sx={{ fontSize: 13 }}>
                        {n}
                      </MenuItem>
                    ))}
                  </TextField>
                </Stack>

                <Pagination
                  count={totalPages}
                  page={currentPage}
                  onChange={(_, value) => setPage(value)}
                  size="small"
                  shape="rounded"
                  siblingCount={isMobile ? 0 : 1}
                  sx={{
                    "& .MuiPaginationItem-root": { fontSize: 12.5 },
                    "& .MuiPaginationItem-root.Mui-selected": {
                      bgcolor: BRAND,
                      color: "#fff",
                      "&:hover": { bgcolor: BRAND },
                    },
                  }}
                />
              </Stack>
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* CREATE / EDIT DIALOG — unified */}
      <TeacherFormDialog
        open={Boolean(formMode)}
        mode={formMode}
        form={form}
        errors={errors}
        onChange={handleChange}
        onClose={handleCloseForm}
        onSubmit={handleSubmit}
        isPending={isPending}
        schools={schools}
      />

      {/* VIEW DIALOG */}
      <TeacherViewDialog teacher={viewTeacher} onClose={() => setViewTeacher(null)} />

      {/* DOCUMENT DIALOG */}
      <Dialog open={!!documentTeacher} onClose={closeDocumentDialog} fullWidth maxWidth="sm" fullScreen={isMobile}>
        <DialogTitle>Teacher Documents</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Teacher: <b>{documentTeacher?.user?.name}</b>
          </Typography>

          {documentTeacherDocs.length > 0 && (
            <Stack spacing={1} sx={{ mb: 2.5 }}>
              {documentTeacherDocs.map((doc) => (
                <Stack
                  key={`${doc.documentType}-${doc.documentId || "single"}`}
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  sx={{ p: 1, borderRadius: 1.5, bgcolor: "#f8fafc", border: "1px solid #eef0f3" }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
                    <DescriptionOutlined fontSize="small" sx={{ color: "#3150fd" }} />
                    <Button
                      size="small"
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{ textTransform: "none", fontSize: 13 }}
                    >
                      {doc.title}
                    </Button>
                  </Stack>

                  <IconButton size="small" onClick={() => handleDocumentDelete(doc)} disabled={deletingDocument} sx={{ color: "#dc2626" }}>
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Stack>
              ))}
            </Stack>
          )}

          <Divider sx={{ mb: 2.5 }} />

          <Stack spacing={2}>
            <TextField fullWidth select label="Document Type" value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
              {documentTypes.map((doc) => (
                <MenuItem key={doc.value} value={doc.value}>{doc.label}</MenuItem>
              ))}
            </TextField>

            {documentType === "otherDocuments" && (
              <TextField
                fullWidth
                label="Document Name"
                value={documentName}
                onChange={(e) => {
                  setDocumentName(e.target.value);
                  if (documentErrors.documentName) setDocumentErrors((prev) => ({ ...prev, documentName: "" }));
                }}
                error={!!documentErrors.documentName}
                helperText={documentErrors.documentName}
              />
            )}

            <Button component="label" variant="outlined" startIcon={<UploadFileOutlined />}>
              {documentFile ? documentFile.name : "Choose File"}
              <input hidden type="file" onChange={(e) => setDocumentFile(e.target.files?.[0] || null)} />
            </Button>
          </Stack>
        </DialogContent>

        <DialogActions>
          <Button onClick={closeDocumentDialog}>Close</Button>
          <Button variant="contained" disabled={uploading || !documentFile} onClick={handleDocumentUpload}>
            {uploading ? "Uploading..." : "Upload"}
          </Button>
        </DialogActions>
      </Dialog>

      <TeacherImportResultDialog result={teacherImportResult} onClose={() => setTeacherImportResult(null)} />
    </Box>
  );
}

// ======================================================
// IMPORT RESULT DIALOG — row-by-row breakdown (names included),
// same pattern as the student importer's result dialog.
// ======================================================

function TeacherImportResultDialog({ result, onClose }) {
  if (!result) return null;

  const { successCount = 0, failedCount = 0, success = [], failed = [] } = result;

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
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
                  <TableCell>Email</TableCell>
                  <TableCell>School</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {success.map((row, i) => (
                  <TableRow key={`${row.teacherId || i}`}>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.email}</TableCell>
                    <TableCell>{row.school || "—"}</TableCell>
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

// ======================================================
// VIEW DIALOG
// ======================================================

function TeacherViewDialog({ teacher, onClose }) {
  if (!teacher) return null;

  const address = teacher.address || {};
  const emergency = teacher.emergencyContact || {};

  const Row = ({ label, value }) => (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={600}>{value || "—"}</Typography>
    </Box>
  );

  return (
    <Dialog open={!!teacher} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h6" fontWeight={800}>{teacher.user?.name || "Teacher Profile"}</Typography>
            <Typography variant="body2" color="text.secondary">Complete teacher information</Typography>
          </Box>
          <IconButton onClick={onClose}><CloseOutlined /></IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Typography fontWeight={800} sx={{ mb: 1.5 }}>Basic Information</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><Row label="Name" value={teacher.user?.name} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Email" value={teacher.user?.email} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Phone" value={teacher.phone} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Personal Email" value={teacher.personalEmail} /></Grid>
              <Grid item xs={12} sm={6}><Row label="School" value={teacher.school?.name} /></Grid>
            </Grid>
          </Grid>

          <Grid item xs={12}><Divider /></Grid>

          <Grid item xs={12}>
            <Typography fontWeight={800} sx={{ mb: 1.5 }}>Professional</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><Row label="Qualification" value={teacher.qualification} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Specialization" value={teacher.specialization} /></Grid>
              <Grid item xs={12}><Row label="Other Qualification" value={teacher.otherQualification} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Employment Type" value={teacher.employmentType} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Employee ID" value={teacher.employeeId} /></Grid>
              <Grid item xs={12} sm={6}>
                <Row label="Experience" value={teacher.experienceYears ? `${teacher.experienceYears} years` : "—"} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Row label="Joining Date" value={teacher.joiningDate ? new Date(teacher.joiningDate).toLocaleDateString() : "—"} />
              </Grid>
              <Grid item xs={12} sm={6}><Row label="Status" value={teacher.status} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Verification Status" value={teacher.profileStatus} /></Grid>
              <Grid item xs={12}>
                <Row label="Subjects" value={teacher.subjects?.length ? teacher.subjects.join(", ") : "—"} />
              </Grid>
            </Grid>
          </Grid>

          <Grid item xs={12}><Divider /></Grid>

          <Grid item xs={12}>
            <Typography fontWeight={800} sx={{ mb: 1.5 }}>Address</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12}><Row label="Street" value={address.street} /></Grid>
              <Grid item xs={12} sm={4}><Row label="City" value={address.city} /></Grid>
              <Grid item xs={12} sm={4}><Row label="State" value={address.state} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Pincode" value={address.pincode} /></Grid>
            </Grid>
          </Grid>

          <Grid item xs={12}><Divider /></Grid>

          <Grid item xs={12}>
            <Typography fontWeight={800} sx={{ mb: 1.5 }}>Identity</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><Row label="Aadhar" value={teacher.aadharNumber} /></Grid>
              <Grid item xs={12} sm={6}><Row label="PAN" value={teacher.panNumber} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Nationality" value={teacher.nationality} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Category" value={teacher.category} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Religion" value={teacher.religion} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Gender" value={teacher.gender} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Blood Group" value={teacher.bloodGroup} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Marital Status" value={teacher.maritalStatus} /></Grid>
            </Grid>
          </Grid>

          <Grid item xs={12}><Divider /></Grid>

          <Grid item xs={12}>
            <Typography fontWeight={800} sx={{ mb: 1.5 }}>Emergency Contact</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}><Row label="Name" value={emergency.name} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Phone" value={emergency.phone} /></Grid>
              <Grid item xs={12} sm={4}><Row label="Relation" value={emergency.relation} /></Grid>
            </Grid>
          </Grid>

          <Grid item xs={12}><Divider /></Grid>

          <Grid item xs={12}>
            <Typography fontWeight={800} sx={{ mb: 1.5 }}>Bank Details</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}><Row label="Bank Name" value={teacher.bankName} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Account Holder" value={teacher.accountHolderName} /></Grid>
              <Grid item xs={12} sm={6}><Row label="Account Number" value={teacher.bankAccount} /></Grid>
              <Grid item xs={12} sm={6}><Row label="IFSC" value={teacher.ifsc} /></Grid>
            </Grid>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}