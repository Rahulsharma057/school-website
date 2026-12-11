"use client";

import { useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { Add } from "@mui/icons-material";

import { useClasses } from "@/hooks/useClasses";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import {
  useStudentEnrollments,
  useCreateStudentEnrollment,
  useUpdateStudentEnrollment,
  useUpdateEnrollmentStatus,
  useDeleteStudentEnrollment,
} from "@/hooks/useStudentEnrollments";

import StudentEnrollmentForm from "@/components/admin/student-enrollment/StudentEnrollmentForm";
import StudentEnrollmentTable from "@/components/admin/student-enrollment/StudentEnrollmentTable";
import TransferStudentDialog from "@/components/admin/student-enrollment/TransferStudentDialog";

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "Untitled Session";

export default function StudentEnrollmentsPage() {
  const { data: academicSessions = [] } = useAcademicSessions();
  const { data: classes = [] } = useClasses();

  /* =====================================================
     FILTERS
  ===================================================== */

  const [sessionFilter, setSessionFilter] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const limit = 20;

  const filterParams = useMemo(
    () => ({
      ...(sessionFilter ? { academicSession: sessionFilter } : {}),
      ...(classFilter ? { class: classFilter } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
      page,
      limit,
    }),
    [sessionFilter, classFilter, search, page],
  );

  // FIX: the backend used to return every matching enrollment with no
  // limit — fine with a handful of records, but this list only grows
  // (every promotion/repeat/transfer adds another document), so it's
  // now paginated server-side. The response shape changed from a bare
  // array to { enrollments, pagination } to match.
  const { data, isLoading, isFetching, error } = useStudentEnrollments(filterParams);
  const enrollments = data?.enrollments ?? [];
  const pagination = data?.pagination ?? { totalPages: 1 };

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1); // any filter/search change starts back at page 1
  };

  /* =====================================================
     MUTATIONS
  ===================================================== */

  const { mutate: createEnrollment, isPending: isCreating } = useCreateStudentEnrollment();
  const { mutate: updateEnrollment, isPending: isUpdating } = useUpdateStudentEnrollment();
  const { mutate: updateStatus, isPending: isUpdatingStatus } = useUpdateEnrollmentStatus();
  const { mutate: removeEnrollment, isPending: isDeleting } = useDeleteStudentEnrollment();

  /* =====================================================
     CREATE / EDIT DIALOG
  ===================================================== */

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (enrollment) => {
    setEditing(enrollment);
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditing(null);
  };

  /* =====================================================
     TRANSFER DIALOG — moves a student to a different class/section,
     or (the common retrofit case) assigns a section to a student who
     was admitted before their class had any sections at all.
  ===================================================== */

  const [transferTarget, setTransferTarget] = useState(null);

  const handleSubmit = (data) => {
    if (editing?._id) {
      updateEnrollment(
        { id: editing._id, data },
        { onSuccess: closeDialog },
      );
    } else {
      createEnrollment(data, { onSuccess: closeDialog });
    }
  };

  const handleStatusChange = (enrollment, status) => {
    updateStatus({ id: enrollment._id, data: { status } });
  };

  /* =====================================================
     DELETE CONFIRMATION
  ===================================================== */

  const [deleteId, setDeleteId] = useState(null);

  const confirmDelete = () => {
    removeEnrollment(deleteId, { onSuccess: () => setDeleteId(null) });
  };

  return (
    <Box sx={{ p: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Student Enrollments</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={openCreate}>
          Add Enrollment
        </Button>
      </Stack>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2} mb={3}>
        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel>Academic Session</InputLabel>
          <Select
            value={sessionFilter}
            label="Academic Session"
            onChange={(e) => handleFilterChange(setSessionFilter)(e.target.value)}
          >
            <MenuItem value="">All Sessions</MenuItem>
            {academicSessions.map((session) => (
              <MenuItem key={session._id} value={session._id}>
                {getSessionLabel(session)}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 220 }}>
          <InputLabel>Class</InputLabel>
          <Select value={classFilter} label="Class" onChange={(e) => handleFilterChange(setClassFilter)(e.target.value)}>
            <MenuItem value="">All Classes</MenuItem>
            {classes.map((c) => (
              <MenuItem key={c._id} value={c._id}>
                {c.className}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <TextField
          size="small"
          label="Search name, roll / admission / enrollment no."
          value={search}
          onChange={(e) => handleFilterChange(setSearch)(e.target.value)}
          sx={{ minWidth: 260 }}
        />
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error?.response?.data?.message || "Failed to load enrollments"}
        </Alert>
      )}

      {(isLoading || isFetching) && (
        <Box sx={{ py: 4, display: "flex", justifyContent: "center" }}>
          <CircularProgress sx={{ color: "#7c3aed" }} />
        </Box>
      )}

      {!isLoading && (
        <>
          <StudentEnrollmentTable
            enrollments={enrollments}
            onEdit={openEdit}
            onDelete={setDeleteId}
            onTransfer={setTransferTarget}
            onStatusChange={handleStatusChange}
            isUpdatingStatus={isUpdatingStatus}
          />

          {pagination.totalPages > 1 && (
            <Stack direction="row" justifyContent="center" sx={{ mt: 2 }}>
              <Pagination
                count={pagination.totalPages}
                page={page}
                onChange={(_, value) => setPage(value)}
                size="small"
                shape="rounded"
              />
            </Stack>
          )}
        </>
      )}

      {/* =====================================================
          CREATE / EDIT DIALOG
      ===================================================== */}
      <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="md" fullWidth>
        <DialogTitle>{editing ? "Edit Enrollment" : "Add Enrollment"}</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1 }}>
            <StudentEnrollmentForm
              initialData={editing}
              onSubmit={handleSubmit}
              onCancel={closeDialog}
              isSubmitting={isCreating || isUpdating}
            />
          </Box>
        </DialogContent>
      </Dialog>

      {/* =====================================================
          TRANSFER DIALOG
      ===================================================== */}
      <TransferStudentDialog
        open={Boolean(transferTarget)}
        onClose={() => setTransferTarget(null)}
        enrollment={transferTarget}
      />

      {/* =====================================================
          DELETE CONFIRMATION
      ===================================================== */}
      <Dialog open={Boolean(deleteId)} onClose={() => setDeleteId(null)}>
        <DialogTitle>Delete Enrollment</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will permanently delete this enrollment record. This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteId(null)} disabled={isDeleting}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={confirmDelete} disabled={isDeleting}>
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
