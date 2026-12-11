"use client";

import { useEffect, useState } from "react";

import {
  Box,
  Button,
  Typography,
  MenuItem,
  Select,
  Switch,
  TextField,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Stack,
  InputAdornment,
  Divider,
  LinearProgress,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import { DataGrid, GridToolbarContainer } from "@mui/x-data-grid";

import {
  Search,
  Edit,
  Delete,
  People,
  Close,
  DeleteSweep,
  PersonAdd,
} from "@mui/icons-material";

import {
  useUsers,
  useUpdateUserCoreInfo,
  useBulkDeleteUsers,
  useCreateUser,
} from "@/hooks/useUsers";

import {
  changeUserRole,
  changeUserStatus,
  deleteUser,
} from "@/services/userManagementService";

import { toast } from "react-toastify";

const EMPTY_SELECTION = { type: "include", ids: new Set() };

const ROLE_OPTIONS = [
  { value: "SUPER_ADMIN", label: "Super Admin" },
  { value: "ADMIN", label: "Admin" },
  { value: "PRINCIPAL", label: "Principal" },
  { value: "TEACHER", label: "Teacher" },
  { value: "ACCOUNTANT", label: "Accountant" },
  { value: "STUDENT", label: "Student" },
  { value: "PARENT", label: "Parent" },
];

// =====================================================
// VALIDATION — frontend side, backend bhi same rules follow karta hai
// =====================================================

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,50}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/; // Indian 10-digit mobile

function validateUserForm(values, { requirePassword }) {
  const errors = {};

  const name = values.name.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();
  const password = values.password.trim();

  if (!name) {
    errors.name = "Name is required";
  } else if (!NAME_REGEX.test(name)) {
    errors.name = "Letters only, 2-50 characters";
  }

  if (!email) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address";
  }

  if (phone && !PHONE_REGEX.test(phone)) {
    errors.phone = "Enter a valid 10-digit mobile number";
  }

  if (requirePassword) {
    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 6) {
      errors.password = "Minimum 6 characters";
    }
  } else if (password && password.length < 6) {
    errors.password = "Minimum 6 characters";
  }

  return errors;
}

// =====================================================
// CUSTOM TOOLBAR
// =====================================================

function CustomToolbar({ total, isFetching }) {
  return (
    <GridToolbarContainer
      sx={{
        px: 2,
        py: 1.5,
        borderBottom: "1px solid",
        borderColor: "divider",
        justifyContent: "space-between",
        flexWrap: "wrap",
        rowGap: 1,
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        <People fontSize="small" />

        <Typography variant="body2" fontWeight={600}>
          {total} Users
        </Typography>
      </Stack>

      {isFetching && (
        <Typography variant="caption" color="text.secondary">
          Updating...
        </Typography>
      )}
    </GridToolbarContainer>
  );
}

// =====================================================
// PAGE
// =====================================================

export default function UsersPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  // ===================================================
  // SEARCH (debounced)
  // ===================================================

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // ===================================================
  // PAGINATION
  // ===================================================

  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 10,
  });

  useEffect(() => {
    setPaginationModel((prev) => ({ ...prev, page: 0 }));
  }, [search]);

  // ===================================================
  // ROW SELECTION
  // ===================================================

  const [selectionModel, setSelectionModel] = useState(EMPTY_SELECTION);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const selectedCount = selectionModel.ids.size;

  // ===================================================
  // EDIT USER
  // ===================================================

  const [editUser, setEditUser] = useState(null);

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [formErrors, setFormErrors] = useState({});

  // ===================================================
  // CREATE USER
  // ===================================================

  const [createOpen, setCreateOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "STUDENT",
  });

  const [createErrors, setCreateErrors] = useState({});

  // ===================================================
  // DATA
  // ===================================================

  const { data, refetch, isLoading, isFetching, isPlaceholderData } = useUsers({
    search,
    page: paginationModel.page + 1,
    limit: paginationModel.pageSize,
  });

  const users = data?.users ?? [];
  const total = data?.total ?? 0;

  const updateUser = useUpdateUserCoreInfo();
  const bulkDelete = useBulkDeleteUsers();
  const createUser = useCreateUser();

  // ===================================================
  // EDIT
  // ===================================================

  const handleEdit = (user) => {
    setEditUser(user);
    setFormErrors({});

    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
    });
  };

  const handleCloseEdit = () => {
    if (updateUser.isPending) return;

    setEditUser(null);
    setForm({ name: "", email: "", phone: "", password: "" });
    setFormErrors({});
  };

  const handleFormChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));

    // typing shuru karte hi us field ka error hata do
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleUpdate = () => {
    if (!editUser) return;

    const errors = validateUserForm(form, { requirePassword: false });

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please fix the highlighted fields");
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    if (form.password.trim()) {
      payload.password = form.password.trim();
    }

    updateUser.mutate(
      { id: editUser._id, data: payload },
      {
        onSuccess: () => handleCloseEdit(),
        onError: (error) => {
          // backend se aaye field-wise errors bhi dikha do (jaise duplicate email)
          const backendErrors = error.response?.data?.errors;
          if (backendErrors) setFormErrors((prev) => ({ ...prev, ...backendErrors }));
        },
      },
    );
  };

  // ===================================================
  // CREATE
  // ===================================================

  const handleOpenCreate = () => {
    setCreateForm({ name: "", email: "", phone: "", password: "", role: "STUDENT" });
    setCreateErrors({});
    setCreateOpen(true);
  };

  const handleCloseCreate = () => {
    if (createUser.isPending) return;

    setCreateOpen(false);
    setCreateErrors({});
  };

  const handleCreateFormChange = (field, value) => {
    setCreateForm((prev) => ({ ...prev, [field]: value }));

    if (createErrors[field]) {
      setCreateErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleCreateSubmit = () => {
    const errors = validateUserForm(createForm, { requirePassword: true });

    if (Object.keys(errors).length > 0) {
      setCreateErrors(errors);
      toast.error("Please fix the highlighted fields");
      return;
    }

    createUser.mutate(
      {
        name: createForm.name.trim(),
        email: createForm.email.trim(),
        phone: createForm.phone.trim(),
        password: createForm.password.trim(),
        role: createForm.role,
      },
      {
        onSuccess: () => setCreateOpen(false),
        onError: (error) => {
          const backendErrors = error.response?.data?.errors;
          if (backendErrors) setCreateErrors((prev) => ({ ...prev, ...backendErrors }));
        },
      },
    );
  };

  // ===================================================
  // ROLE / STATUS
  // ===================================================

  const handleRoleChange = async (id, role) => {
    try {
      await changeUserRole(id, role);
      toast.success("Role updated successfully");
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || "Role update failed");
    }
  };

  const handleStatus = async (id, status) => {
    try {
      await changeUserStatus(id, status);
      toast.success("Status updated successfully");
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || "Status update failed");
    }
  };

  // ===================================================
  // SINGLE DELETE
  // ===================================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Are you sure you want to delete this user?");
    if (!confirmed) return;

    try {
      await deleteUser(id);
      toast.success("User deleted successfully");
      refetch();
    } catch (error) {
      toast.error(error.response?.data?.message || "Delete failed");
    }
  };

  // ===================================================
  // BULK DELETE
  // ===================================================

  const handleBulkDeleteConfirm = () => {
    const ids = Array.from(selectionModel.ids);

    bulkDelete.mutate(ids, {
      onSuccess: () => {
        setSelectionModel(EMPTY_SELECTION);
        setBulkDeleteOpen(false);
      },
    });
  };

  // ===================================================
  // COLUMNS
  // ===================================================

  const columns = [
    {
      field: "name",
      headerName: "User",
      flex: 1.2,
      minWidth: 180,

      renderCell: (params) => (
        <Stack justifyContent="center" sx={{ height: "100%", minWidth: 0, width: "100%" }}>
          <Typography
            fontWeight={600}
            fontSize={14}
            noWrap
            sx={{ overflow: "hidden", textOverflow: "ellipsis" }}
          >
            {params.row.name || "—"}
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{ overflow: "hidden", textOverflow: "ellipsis" }}
          >
            {params.row.phone || "No phone"}
          </Typography>
        </Stack>
      ),
    },

    {
      field: "email",
      headerName: "Email",
      flex: 1.4,
      minWidth: 200,

      renderCell: (params) => (
        <Typography
          fontSize={14}
          color="text.secondary"
          sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
        >
          {params.row.email}
        </Typography>
      ),
    },

    {
      field: "role",
      headerName: "Role",
      flex: 0.9,
      minWidth: 150,

      renderCell: (params) => {
        const isSuperAdmin = params.row.role === "SUPER_ADMIN";

        return (
          <Select
            size="small"
            value={params.row.role}
            disabled={isSuperAdmin}
            onChange={(e) => handleRoleChange(params.row._id, e.target.value)}
            sx={{ minWidth: 125, "& .MuiSelect-select": { py: 0.7 } }}
          >
            <MenuItem value="SUPER_ADMIN">Super Admin</MenuItem>
            <MenuItem value="ADMIN">Admin</MenuItem>
            <MenuItem value="PRINCIPAL">Principal</MenuItem>
            <MenuItem value="TEACHER">Teacher</MenuItem>
            <MenuItem value="ACCOUNTANT">Accountant</MenuItem>
            <MenuItem value="STUDENT">Student</MenuItem>
            <MenuItem value="PARENT">Parent</MenuItem>
          </Select>
        );
      },
    },

    {
      field: "isActive",
      headerName: "Status",
      flex: 0.7,
      minWidth: 120,

      renderCell: (params) => (
        <Stack direction="row" alignItems="center" spacing={0.5} sx={{ height: "100%" }}>
          <Switch
            size="small"
            checked={Boolean(params.row.isActive)}
            disabled={params.row.role === "SUPER_ADMIN"}
            onChange={(e) => handleStatus(params.row._id, e.target.checked)}
          />

          <Chip size="small" label={params.row.isActive ? "Active" : "Inactive"} variant="outlined" />
        </Stack>
      ),
    },

    {
      field: "actions",
      headerName: "Actions",
      flex: 1,
      minWidth: 150,
      sortable: false,
      filterable: false,

      renderCell: (params) => {
        const disabled = params.row.role === "SUPER_ADMIN";

        return (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ height: "100%" }}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<Edit />}
              disabled={disabled}
              onClick={() => handleEdit(params.row)}
              sx={{ textTransform: "none" }}
            >
              Edit
            </Button>

            <Button
              variant="outlined"
              color="error"
              size="small"
              startIcon={<Delete />}
              disabled={disabled}
              onClick={() => handleDelete(params.row._id)}
              sx={{ minWidth: 40, textTransform: "none" }}
            >
              Delete
            </Button>
          </Stack>
        );
      },
    },
  ];

  // ===================================================
  // UI
  // ===================================================

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2, md: 3 } }}>
      {/* HEADER */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h5" fontWeight={700} sx={{ fontSize: { xs: 20, sm: 24, md: 28 } }}>
            User Management
          </Typography>

          <Typography variant="body2" color="text.secondary" mt={0.5}>
            Manage users, roles, access and credentials
          </Typography>
        </Box>

        <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center">
          <Chip icon={<People />} label={`${total} Users`} variant="outlined" />

          {selectedCount > 0 && (
            <Button
              variant="contained"
              color="error"
              size="small"
              startIcon={<DeleteSweep />}
              onClick={() => setBulkDeleteOpen(true)}
              sx={{ textTransform: "none" }}
            >
              Delete Selected ({selectedCount})
            </Button>
          )}

          <Button
            variant="contained"
            size="small"
            startIcon={<PersonAdd />}
            onClick={handleOpenCreate}
            sx={{ textTransform: "none" }}
          >
            Create User
          </Button>
        </Stack>
      </Stack>

      {/* SEARCH CARD */}
      <Paper elevation={0} sx={{ p: 2, mb: 2, border: "1px solid", borderColor: "divider", borderRadius: 2 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by name or email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),

            endAdornment: searchInput ? (
              <InputAdornment position="end">
                <Button size="small" onClick={() => setSearchInput("")} sx={{ minWidth: 0, p: 0.5 }}>
                  <Close fontSize="small" />
                </Button>
              </InputAdornment>
            ) : null,
          }}
        />
      </Paper>

      {/* TABLE */}
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2,
          overflow: "hidden",
        }}
      >
        {isFetching && <LinearProgress sx={{ height: 2 }} />}

        <Box sx={{ width: "100%", overflowX: "auto" }}>
          <Box sx={{ minWidth: 900 }}>
            <DataGrid
              rows={users}
              columns={columns}
              getRowId={(row) => row._id}
              loading={isLoading}
              checkboxSelection
              disableRowSelectionOnClick
              isRowSelectable={(params) => params.row.role !== "SUPER_ADMIN"}
              rowSelectionModel={selectionModel}
              onRowSelectionModelChange={(newModel) => setSelectionModel(newModel)}
              autoHeight
              paginationMode="server"
              rowCount={total}
              paginationModel={paginationModel}
              onPaginationModelChange={setPaginationModel}
              pageSizeOptions={[10, 25, 50]}
              pagination
              columnVisibilityModel={{
                email: !isMobile,
              }}
              sx={{
                border: 0,
                opacity: isPlaceholderData ? 0.6 : 1,
                transition: "opacity 0.15s ease",

                "& .MuiDataGrid-columnHeaders": {
                  backgroundColor: "action.hover",
                  fontWeight: 700,
                },

                "& .MuiDataGrid-cell": { borderColor: "divider" },
                "& .MuiDataGrid-row:hover": { backgroundColor: "action.hover" },
                "& .MuiDataGrid-footerContainer": {
                  borderTop: "1px solid",
                  borderColor: "divider",
                },
              }}
              slots={{ toolbar: CustomToolbar }}
              slotProps={{ toolbar: { total, isFetching } }}
            />
          </Box>
        </Box>
      </Paper>

      {/* EDIT USER DIALOG */}
      <Dialog
        open={Boolean(editUser)}
        onClose={handleCloseEdit}
        fullWidth
        maxWidth="sm"
        fullScreen={isMobile}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography component="span" variant="h6" fontWeight={700} display="block">
            Edit User
          </Typography>

          <Typography component="span" variant="body2" color="text.secondary" display="block">
            Update user information and login credentials
          </Typography>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 3 }}>
          <Stack spacing={2.2}>
            <TextField
              label="Full Name"
              value={form.name}
              onChange={(e) => handleFormChange("name", e.target.value)}
              fullWidth
              required
              error={Boolean(formErrors.name)}
              helperText={formErrors.name || " "}
            />

            <TextField
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => handleFormChange("email", e.target.value)}
              fullWidth
              required
              error={Boolean(formErrors.email)}
              helperText={formErrors.email || " "}
            />

            <TextField
              label="Phone Number"
              value={form.phone}
              onChange={(e) => handleFormChange("phone", e.target.value)}
              fullWidth
              inputProps={{ maxLength: 10 }}
              error={Boolean(formErrors.phone)}
              helperText={formErrors.phone || "Optional — 10-digit mobile number"}
            />

            <TextField
              label="New Password"
              type="password"
              value={form.password}
              onChange={(e) => handleFormChange("password", e.target.value)}
              fullWidth
              error={Boolean(formErrors.password)}
              helperText={formErrors.password || "Leave blank if you don't want to change the password"}
            />
          </Stack>
        </DialogContent>

        <Divider />

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleCloseEdit} disabled={updateUser.isPending} sx={{ textTransform: "none" }}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleUpdate}
            disabled={updateUser.isPending}
            sx={{ minWidth: 130, textTransform: "none" }}
          >
            {updateUser.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* CREATE USER DIALOG */}
      <Dialog
        open={createOpen}
        onClose={handleCloseCreate}
        fullWidth
        maxWidth="sm"
        fullScreen={isMobile}
      >
        <DialogTitle sx={{ pb: 1 }}>
          <Typography component="span" variant="h6" fontWeight={700} display="block">
            Create User
          </Typography>

          <Typography component="span" variant="body2" color="text.secondary" display="block">
            Add a new user and assign their role
          </Typography>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 3 }}>
          <Stack spacing={2.2}>
            <TextField
              label="Full Name"
              value={createForm.name}
              onChange={(e) => handleCreateFormChange("name", e.target.value)}
              fullWidth
              required
              error={Boolean(createErrors.name)}
              helperText={createErrors.name || " "}
            />

            <TextField
              label="Email Address"
              type="email"
              value={createForm.email}
              onChange={(e) => handleCreateFormChange("email", e.target.value)}
              fullWidth
              required
              error={Boolean(createErrors.email)}
              helperText={createErrors.email || " "}
            />

            <TextField
              label="Phone Number"
              value={createForm.phone}
              onChange={(e) => handleCreateFormChange("phone", e.target.value)}
              fullWidth
              inputProps={{ maxLength: 10 }}
              error={Boolean(createErrors.phone)}
              helperText={createErrors.phone || "Optional — 10-digit mobile number"}
            />

            <TextField
              label="Password"
              type="password"
              value={createForm.password}
              onChange={(e) => handleCreateFormChange("password", e.target.value)}
              fullWidth
              required
              error={Boolean(createErrors.password)}
              helperText={createErrors.password || "Minimum 6 characters"}
            />

            <Box>
              <Typography variant="body2" fontWeight={600} mb={0.5}>
                Role
              </Typography>

              <Select
                fullWidth
                size="small"
                value={createForm.role}
                onChange={(e) => handleCreateFormChange("role", e.target.value)}
              >
                {ROLE_OPTIONS.map((r) => (
                  <MenuItem key={r.value} value={r.value}>
                    {r.label}
                  </MenuItem>
                ))}
              </Select>
            </Box>
          </Stack>
        </DialogContent>

        <Divider />

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleCloseCreate} disabled={createUser.isPending} sx={{ textTransform: "none" }}>
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleCreateSubmit}
            disabled={createUser.isPending}
            sx={{ minWidth: 130, textTransform: "none" }}
          >
            {createUser.isPending ? "Creating..." : "Create User"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* BULK DELETE CONFIRM DIALOG */}
      <Dialog open={bulkDeleteOpen} onClose={() => setBulkDeleteOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Delete {selectedCount} user(s)?</DialogTitle>

        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This action cannot be undone. Super Admin accounts, if any got selected, will be skipped automatically.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setBulkDeleteOpen(false)} disabled={bulkDelete.isPending} sx={{ textTransform: "none" }}>
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleBulkDeleteConfirm}
            disabled={bulkDelete.isPending}
            sx={{ textTransform: "none" }}
          >
            {bulkDelete.isPending ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}