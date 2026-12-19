"use client";

import { useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Pagination,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import { AddOutlined, Search } from "@mui/icons-material";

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

// AllLeads jaisa primary + borders
const BRAND = "#6B12B7";
const TABLE_LINE = "#e0e0e0";
const MUTED = "#6b7280";

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "Untitled Session";

export default function StudentEnrollmentsPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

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

  /* =====================================================
     STYLES (AllLeads jaisa: 35px height, 13px font)
  ===================================================== */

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
    "& .MuiSelect-select": { fontSize: "13px", py: "8px !important" },
    mb: { md: 0, xs: 1 },
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f7f6fb", px: { xs: 1.25, sm: 2, md: 0.5 } }}>
      <Card sx={{ mt: 0, borderRadius: 2, boxShadow: "0 1px 4px rgba(0,0,0,0.10)" }}>
        <CardContent>
          {/* TOOLBAR: title left, search + filters + button right */}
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
              Student Enrollments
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
                placeholder="Search name, roll / admission / enrollment no."
                value={search}
                onChange={(e) => handleFilterChange(setSearch)(e.target.value)}
                size="small"
                sx={{ ...toolbarFieldSx, minWidth: { md: "300px", xs: "100%" } }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search sx={{ fontSize: 18, color: "#9ca3af" }} />
                    </InputAdornment>
                  ),
                }}
              />

              <TextField
                select
                size="small"
                value={sessionFilter}
                onChange={(e) => handleFilterChange(setSessionFilter)(e.target.value)}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (v) => {
                    if (!v) return "All Sessions";
                    const s = academicSessions.find((x) => x._id === v);
                    return s ? getSessionLabel(s) : "All Sessions";
                  },
                }}
                sx={{ ...toolbarFieldSx, minWidth: { md: "170px", xs: "100%" } }}
              >
                <MenuItem value="" sx={{ fontSize: 13 }}>
                  All Sessions
                </MenuItem>
                {academicSessions.map((session) => (
                  <MenuItem key={session._id} value={session._id} sx={{ fontSize: 13 }}>
                    {getSessionLabel(session)}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                size="small"
                value={classFilter}
                onChange={(e) => handleFilterChange(setClassFilter)(e.target.value)}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (v) => {
                    if (!v) return "All Classes";
                    const c = classes.find((x) => x._id === v);
                    return c ? c.className : "All Classes";
                  },
                }}
                sx={{ ...toolbarFieldSx, minWidth: { md: "150px", xs: "100%" } }}
              >
                <MenuItem value="" sx={{ fontSize: 13 }}>
                  All Classes
                </MenuItem>
                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id} sx={{ fontSize: 13 }}>
                    {c.className}
                  </MenuItem>
                ))}
              </TextField>

              <Button
                variant="contained"
                size="small"
                onClick={openCreate}
                sx={{
                  mr: { md: 0.25, xs: 1 },
                  mb: { md: 0, xs: 1 },
                  height: "35px",
                  minHeight: "35px",
                  padding: "8px",
                  fontWeight: 400,
                  fontSize: "12px",
                  textTransform: "none",
                  boxShadow: "none",
                  background: `${BRAND} !important`,
                  color: "#fff",
                  "&:hover": { background: `${BRAND} !important` },
                }}
              >
                <AddOutlined sx={{ fontSize: "16px", marginRight: "3px" }} />
                Add Enrollment
              </Button>
            </Box>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2, fontSize: 13 }}>
              {error?.response?.data?.message || "Failed to load enrollments"}
            </Alert>
          )}

          {/* TABLE */}
          <Box sx={{ mt: 2 }}>
            {isLoading ? (
              <Box sx={{ py: 5, display: "flex", justifyContent: "center" }}>
                <CircularProgress size={30} sx={{ color: BRAND }} />
              </Box>
            ) : (
              <>
                {isFetching && (
                  <LinearProgress
                    sx={{
                      height: 2,
                      mb: 0.5,
                      bgcolor: "#efe6f8",
                      "& .MuiLinearProgress-bar": { bgcolor: BRAND },
                    }}
                  />
                )}

                <StudentEnrollmentTable
                  enrollments={enrollments}
                  onEdit={openEdit}
                  onDelete={setDeleteId}
                  onTransfer={setTransferTarget}
                  onStatusChange={handleStatusChange}
                  isUpdatingStatus={isUpdatingStatus}
                  startIndex={(page - 1) * limit}
                />
              </>
            )}
          </Box>

          {/* PAGINATION (server-side) */}
          {!isLoading && pagination.totalPages > 1 && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              sx={{ p: 1, borderTop: `1px solid ${TABLE_LINE}`, mt: 2 }}
            >
              <Typography sx={{ fontSize: 12.5, color: MUTED }}>
                Page {page} of {pagination.totalPages}
              </Typography>

              <Pagination
                count={pagination.totalPages}
                page={page}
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
          )}
        </CardContent>
      </Card>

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