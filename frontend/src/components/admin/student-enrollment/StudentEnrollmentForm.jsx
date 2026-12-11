"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import { useStudents } from "@/hooks/useStudent";

const ENROLLMENT_TYPES = [
  { value: "FRESH_ADMISSION", label: "Fresh Admission" },
  { value: "PROMOTION", label: "Promotion" },
  { value: "TRANSFER", label: "Transfer" },
];

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "Untitled Session";

const getClassName = (classData) => classData?.className || "Unknown Class";

const getStudentLabel = (student) =>
  `${student?.user?.name || "Unknown"}${student?.user?.email ? ` (${student.user.email})` : ""}`;

// initialData present -> editing an EXISTING enrollment. Only
// admissionNumber/admissionDate/notes are actually editable here —
// class/section/session changes go through the dedicated Transfer
// action, matching what the backend itself allows (updateEnrollment
// only accepts non-structural fields; structural changes are
// transferStudent's job).
export default function StudentEnrollmentForm({ initialData, onSubmit, onCancel, isSubmitting }) {
  const isEditing = Boolean(initialData?._id);

  const { data: academicSessions = [], isLoading: sessionsLoading } = useAcademicSessions();
  const { data: classes = [], isLoading: classesLoading } = useClasses();

  const [form, setForm] = useState({
    student: null,
    academicSessionId: "",
    classId: "",
    sectionId: "",
    rollNumber: "",
    admissionNumber: "",
    admissionDate: "",
    enrollmentType: "FRESH_ADMISSION",
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isEditing) {
      setForm({
        student: initialData.student || null,
        academicSessionId: initialData.academicSession?._id || "",
        classId: initialData.class?._id || "",
        sectionId: initialData.section?._id || "",
        rollNumber: initialData.rollNumber || "",
        admissionNumber: initialData.admissionNumber || "",
        admissionDate: initialData.admissionDate
          ? String(initialData.admissionDate).slice(0, 10)
          : "",
        enrollmentType: initialData.enrollmentType || "FRESH_ADMISSION",
      });
    } else {
      setForm({
        student: null,
        academicSessionId: "",
        classId: "",
        sectionId: "",
        rollNumber: "",
        admissionNumber: "",
        admissionDate: "",
        enrollmentType: "FRESH_ADMISSION",
      });
    }
    setErrors({});
  }, [initialData, isEditing]);

  const selectedClass = useMemo(
    () => classes.find((c) => c._id === form.classId) || null,
    [classes, form.classId],
  );
  const classHasSections = Boolean(selectedClass?.hasSections);

  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? form.classId : undefined,
  );

  useEffect(() => {
    if (!isEditing) {
      setForm((prev) => ({ ...prev, sectionId: "" }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.classId]);

  /* =====================================================
     STUDENT SEARCH (debounced)
  ===================================================== */

  const [studentInput, setStudentInput] = useState("");
  const [studentSearch, setStudentSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setStudentSearch(studentInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [studentInput]);

  const { data: studentResults, isFetching: studentsLoading } = useStudents(
    { search: studentSearch, limit: 20 },
    { enabled: !isEditing && studentSearch.length >= 2 },
  );

  const studentOptions = studentResults?.students || [];

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const nextErrors = {};

    if (!isEditing) {
      if (!form.student) nextErrors.student = "Select a student";
      if (!form.academicSessionId) nextErrors.academicSessionId = "Select an academic session";
      if (!form.classId) nextErrors.classId = "Select a class";
      if (classHasSections && !form.sectionId) nextErrors.sectionId = "Select a section";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    if (isEditing) {
      onSubmit({
        admissionNumber: form.admissionNumber || undefined,
        admissionDate: form.admissionDate || undefined,
      });
      return;
    }

    onSubmit({
      student: form.student?.user?._id,
      academicSession: form.academicSessionId,
      class: form.classId,
      section: classHasSections ? form.sectionId : undefined,
      rollNumber: form.rollNumber || undefined,
      admissionNumber: form.admissionNumber || undefined,
      admissionDate: form.admissionDate || undefined,
      enrollmentType: form.enrollmentType,
    });
  };

  if (!isEditing && !sessionsLoading && academicSessions.length === 0) {
    return (
      <Alert severity="warning">
        No academic sessions exist yet — create one under Academic Sessions before enrolling students.
      </Alert>
    );
  }

  if (!isEditing && !classesLoading && classes.length === 0) {
    return <Alert severity="warning">No classes exist yet — create a class before enrolling students.</Alert>;
  }

  return (
    <Stack spacing={2.2}>
      {isEditing && (
        <Box sx={{ p: 1.5, bgcolor: "action.hover", borderRadius: 1 }}>
          <Typography variant="body2" fontWeight={600}>
            {initialData.student?.name || "Student"}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {getClassName(initialData.class)}
            {initialData.section?.name ? ` - ${initialData.section.name}` : ""} ·{" "}
            {getSessionLabel(initialData.academicSession)} · Roll No {initialData.rollNumber}
          </Typography>
          <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
            Class, section and session changes are handled from the Transfer action, not here.
          </Typography>
        </Box>
      )}

      {!isEditing && (
        <>
          <Autocomplete
            options={studentOptions}
            value={form.student}
            loading={studentsLoading}
            filterOptions={(x) => x}
            getOptionLabel={(option) => getStudentLabel(option)}
            isOptionEqualToValue={(option, value) => option?._id === value?._id}
            onInputChange={(_, value) => setStudentInput(value)}
            onChange={(_, value) => {
              setForm((prev) => ({ ...prev, student: value }));
              setErrors((prev) => ({ ...prev, student: undefined }));
            }}
            noOptionsText={
              studentInput.trim().length < 2
                ? "Type at least 2 characters to search"
                : "No students found"
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label="Student"
                error={Boolean(errors.student)}
                helperText={errors.student || "Search by name or email"}
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {studentsLoading ? <CircularProgress size={16} /> : null}
                      {params.InputProps.endAdornment}
                    </>
                  ),
                }}
              />
            )}
          />

          {/* Short selects/fields side by side on tablet+ instead of each
              forcing its own full-width row — the "sm" dialog used to be
              one field per line even though a dialog this size has room
              for two. */}
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small" error={Boolean(errors.academicSessionId)}>
                <InputLabel>Academic Session</InputLabel>
                <Select
                  value={form.academicSessionId}
                  label="Academic Session"
                  onChange={handleChange("academicSessionId")}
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
                {errors.academicSessionId && <FormHelperText>{errors.academicSessionId}</FormHelperText>}
              </FormControl>
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small" error={Boolean(errors.classId)}>
                <InputLabel>Class</InputLabel>
                <Select value={form.classId} label="Class" onChange={handleChange("classId")}>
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
                {errors.classId && <FormHelperText>{errors.classId}</FormHelperText>}
              </FormControl>
            </Grid>

            {form.classId && classHasSections && (
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth size="small" error={Boolean(errors.sectionId)} disabled={sectionsLoading}>
                  <InputLabel>Section</InputLabel>
                  <Select value={form.sectionId} label="Section" onChange={handleChange("sectionId")}>
                    <MenuItem value="">
                      <em>{sectionsLoading ? "Loading sections..." : "Select Section"}</em>
                    </MenuItem>
                    {sections.map((section) => (
                      <MenuItem key={section._id} value={section._id}>
                        {section.name}
                      </MenuItem>
                    ))}
                  </Select>
                  {errors.sectionId && <FormHelperText>{errors.sectionId}</FormHelperText>}
                </FormControl>
              </Grid>
            )}

            {form.classId && !classHasSections && (
              <Grid size={{ xs: 12, sm: 6 }} sx={{ display: "flex", alignItems: "center" }}>
                <Typography variant="caption" color="text.secondary">
                  This class doesn&apos;t use sections.
                </Typography>
              </Grid>
            )}

            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Roll Number (optional)"
                value={form.rollNumber}
                onChange={handleChange("rollNumber")}
                helperText="Leave blank to auto-generate the next roll number"
              />
            </Grid>

            <Grid size={{ xs: 12, sm: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Enrollment Type</InputLabel>
                <Select
                  value={form.enrollmentType}
                  label="Enrollment Type"
                  onChange={handleChange("enrollmentType")}
                >
                  {ENROLLMENT_TYPES.map((opt) => (
                    <MenuItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </>
      )}

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            fullWidth
            size="small"
            label="Admission Number (optional)"
            value={form.admissionNumber}
            onChange={handleChange("admissionNumber")}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            fullWidth
            size="small"
            type="date"
            label="Admission Date (optional)"
            InputLabelProps={{ shrink: true }}
            value={form.admissionDate}
            onChange={handleChange("admissionDate")}
          />
        </Grid>
      </Grid>

      <Stack direction="row" spacing={1} justifyContent="flex-end">
        {isEditing && (
          <Button onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button variant="contained" onClick={handleSubmit} disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : isEditing ? "Update Enrollment" : "Create Enrollment"}
        </Button>
      </Stack>
    </Stack>
  );
}
