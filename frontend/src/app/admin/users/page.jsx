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
  Stack,
  InputAdornment,
  Divider,
  LinearProgress,
  IconButton,
  Tooltip,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import { DataGrid } from "@mui/x-data-grid";

import {
  Search,
  Edit,
  Delete,
  Close,
  DeleteSweep,
  PersonAdd,
  PersonSearch,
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
// THEME — AllLeads wali color theme
// =====================================================

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
  errorHover: "#e63e39",
  disabledBg: "#b0b3b8",
  disabledText: "#e0e0e0",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  success: "#1d9e75",
  muted: "#6b7280",
};

// ERP-style compact control sizing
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

// shared field styling for dialogs
const FIELD_SX = {
  "& .MuiInputBase-input": { fontSize: "13.5px" },
  "& .MuiInputLabel-root": { fontSize: "13.5px" },
  "& .MuiFormHelperText-root": { fontSize: "11.5px", marginLeft: "2px" },
  "& label.Mui-focused": { color: THEME.primary },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
  },
};

// =====================================================
// EMPTY STATE
// =====================================================

function NoRowsOverlay() {
  return (
    <Stack
      alignItems="center"
      justifyContent="center"
      spacing={0.75}
      sx={{ height: "100%", py: 3 }}
    >
      <PersonSearch sx={{ fontSize: "30px", color: THEME.divider }} />

      <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>
        No users found
      </Typography>

      <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
        Try a different search, or create a new user
      </Typography>
    </Stack>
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
      headerName: "USER",
      flex: 1.2,
      minWidth: 190,

      renderCell: (params) => {
        const name = params.row.name || "--";
        const initials = name
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase())
          .join("");

        return (
          <Stack
            direction="row"
            alignItems="center"
            spacing={1.25}
            sx={{ minWidth: 0, width: "100%" }}
          >
            <Box
              sx={{
                width: 26,
                height: 26,
                flexShrink: 0,
                borderRadius: "50%",
                bgcolor: THEME.primarySoft,
                color: THEME.primary,
                fontSize: "11px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {initials || "?"}
            </Box>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={{
                  fontSize: "13px",
                  fontWeight: 500,
                  lineHeight: 1.25,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {name}
              </Typography>

              <Typography
                sx={{
                  fontSize: "11.5px",
                  color: THEME.muted,
                  lineHeight: 1.25,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {params.row.phone || "No phone"}
              </Typography>
            </Box>
          </Stack>
        );
      },
    },

    {
      field: "email",
      headerName: "EMAIL",
      flex: 1.4,
      minWidth: 210,

      renderCell: (params) => (
        <Typography
          title={params.row.email}
          sx={{
            width: "100%",
            fontSize: "12.5px",
            color: THEME.muted,
            lineHeight: 1.4,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {params.row.email || "--"}
        </Typography>
      ),
    },

    {
      field: "role",
      headerName: "ROLE",
      flex: 0.9,
      minWidth: 150,

      renderCell: (params) => {
        const isSuperAdmin = params.row.role === "SUPER_ADMIN";

        if (isSuperAdmin) {
          return (
            <Typography
              sx={{
                width: "100%",
                pl: 1,
                fontSize: "12.5px",
                fontWeight: 500,
                color: THEME.primary,
                lineHeight: 1.4,
              }}
            >
              Super Admin
            </Typography>
          );
        }

        // inline-edit style select — borderless until hover/focus
        return (
          <Select
            size="small"
            value={params.row.role}
            onChange={(e) => handleRoleChange(params.row._id, e.target.value)}
            sx={{
              width: "100%",
              maxWidth: 150,
              height: "28px",
              fontSize: "12.5px",
              bgcolor: "transparent",
              "& .MuiSelect-select": {
                py: 0.3,
                pl: 1,
                display: "flex",
                alignItems: "center",
              },
              "& .MuiOutlinedInput-notchedOutline": { borderColor: "transparent" },
              "&:hover": { bgcolor: THEME.primarySoft },
              "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
              "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
            }}
          >
            {ROLE_OPTIONS.map((r) => (
              <MenuItem key={r.value} value={r.value} sx={{ fontSize: "13px" }}>
                {r.label}
              </MenuItem>
            ))}
          </Select>
        );
      },
    },

    {
      field: "isActive",
      headerName: "STATUS",
      flex: 0.7,
      minWidth: 130,

      renderCell: (params) => {
        const active = Boolean(params.row.isActive);

        return (
          <Stack direction="row" alignItems="center" spacing={0.75} sx={{ width: "100%" }}>
            <Switch
              size="small"
              checked={active}
              disabled={params.row.role === "SUPER_ADMIN"}
              onChange={(e) => handleStatus(params.row._id, e.target.checked)}
              sx={{
                "& .MuiSwitch-switchBase.Mui-checked": { color: THEME.primary },
                "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                  backgroundColor: THEME.primary,
                },
              }}
            />

            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Box
                sx={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  bgcolor: active ? THEME.success : THEME.disabledBg,
                }}
              />
              <Typography
                sx={{
                  fontSize: "12px",
                  color: active ? THEME.success : THEME.muted,
                  fontWeight: 500,
                }}
              >
                {active ? "Active" : "Inactive"}
              </Typography>
            </Stack>
          </Stack>
        );
      },
    },

    {
      field: "actions",
      headerName: "ACTION",
      width: 100,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",

      renderCell: (params) => {
        const disabled = params.row.role === "SUPER_ADMIN";

        return (
          <Stack
            direction="row"
            spacing={0.5}
            alignItems="center"
            justifyContent="center"
            sx={{ width: "100%" }}
          >
            <Tooltip title={disabled ? "Super Admin cannot be edited" : "Edit"}>
              <span>
                <IconButton
                  size="small"
                  disabled={disabled}
                  onClick={() => handleEdit(params.row)}
                  sx={{ color: THEME.primary, "&:hover": { bgcolor: THEME.primarySoft } }}
                >
                  <Edit sx={{ fontSize: "17px" }} />
                </IconButton>
              </span>
            </Tooltip>

            <Tooltip title={disabled ? "Super Admin cannot be deleted" : "Delete"}>
              <span>
                <IconButton
                  size="small"
                  disabled={disabled}
                  onClick={() => handleDelete(params.row._id)}
                  sx={{ color: "error.main", "&:hover": { bgcolor: "rgba(230,62,57,0.08)" } }}
                >
                  <Delete sx={{ fontSize: "17px" }} />
                </IconButton>
              </span>
            </Tooltip>
          </Stack>
        );
      },
    },
  ];

  // ===================================================
  // UI
  // ===================================================

  return (
    <Box sx={{ px: { xs: 1.5, sm: 2, md: 2.5 } }}>
      {/* ONE BOX — header + search + actions + grid, ERP style */}
      <Paper
        elevation={0}
        sx={{
          width: "100%",
          border: "1px solid",
          borderColor: THEME.divider,
          borderRadius: "8px",
          overflow: "hidden",
          bgcolor: "#fff",
        }}
      >
        {/* HEADER STRIP */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          spacing={1.25}
          sx={{
            px: 2,
            py: 1.25,
            borderBottom: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
              User Management
            </Typography>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {total} records
              </Typography>

              {selectedCount > 0 && (
                <>
                  <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted }} />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.primary, fontWeight: 500 }}>
                    {selectedCount} selected
                  </Typography>
                </>
              )}

              {isFetching && (
                <>
                  <Box sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted }} />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>updating</Typography>
                </>
              )}
            </Stack>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" rowGap={1}>
            <TextField
              size="small"
              placeholder="Search name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{
                width: { xs: "100%", sm: "240px" },
                "& .MuiOutlinedInput-root": {
                  height: `${CONTROL_H}px`,
                  borderRadius: "6px",
                  bgcolor: "#fff",
                  "& input": { fontSize: "12.5px", padding: "6px 8px" },
                  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
                  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: THEME.primary,
                    borderWidth: "1px",
                  },
                },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start" sx={{ mr: 0.5 }}>
                    <Search sx={{ fontSize: "16px", color: THEME.muted }} />
                  </InputAdornment>
                ),

                endAdornment: searchInput ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearchInput("")} sx={{ p: 0.25 }}>
                      <Close sx={{ fontSize: "15px" }} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />

            {selectedCount > 0 && (
              <Button
                variant="outlined"
                color="error"
                size="small"
                onClick={() => setBulkDeleteOpen(true)}
                sx={{
                  ...BTN_SX,
                  bgcolor: "#fff",
                  "&:hover": {
                    borderColor: THEME.errorHover,
                    backgroundColor: "rgba(230,62,57,0.06)",
                  },
                }}
              >
                <DeleteSweep sx={ICON_SX} />
                Delete ({selectedCount})
              </Button>
            )}

            <Button
              variant="contained"
              color="inherit"
              size="small"
              onClick={handleOpenCreate}
              sx={{
                ...BTN_SX,
                background: `${THEME.primary} !important`,
                color: "#fff",
                "&:hover": { background: `${THEME.primary} !important` },
                "&.Mui-disabled": {
                  background: `${THEME.disabledBg} !important`,
                  color: THEME.disabledText,
                },
              }}
            >
              <PersonAdd sx={ICON_SX} />
              Create User
            </Button>
          </Stack>
        </Stack>

        {isFetching && (
          <LinearProgress
            sx={{
              height: 2,
              backgroundColor: THEME.primarySoft,
              "& .MuiLinearProgress-bar": { backgroundColor: THEME.primary },
            }}
          />
        )}

        <Box sx={{ width: "100%", overflowX: "auto" }}>
          <Box sx={{ minWidth: 900 }}>
            <DataGrid
              rows={users}
              columns={columns}
              getRowId={(row) => row._id}
              loading={isLoading}
              checkboxSelection
              disableRowSelectionOnClick
              disableColumnMenu
              isRowSelectable={(params) => params.row.role !== "SUPER_ADMIN"}
              rowSelectionModel={selectionModel}
              onRowSelectionModelChange={(newModel) => setSelectionModel(newModel)}
              autoHeight
              rowHeight={46}
              columnHeaderHeight={40}
              paginationMode="server"
              rowCount={total}
              paginationModel={paginationModel}
              onPaginationModelChange={setPaginationModel}
              pageSizeOptions={[10, 25, 50]}
              pagination
              getRowClassName={(params) =>
                params.indexRelativeToCurrentPage % 2 === 1 ? "erp-zebra" : ""
              }
              columnVisibilityModel={{
                email: !isMobile,
              }}
              slots={{ noRowsOverlay: NoRowsOverlay }}
              sx={{
                border: 0,
                fontSize: "12.5px",
                opacity: isPlaceholderData ? 0.6 : 1,
                transition: "opacity 0.15s ease",

                // purple header — AllLeads grid jaisa
                "& .MuiDataGrid-columnHeaders": {
                  backgroundColor: THEME.primary,
                  color: THEME.headerText,
                  borderBottom: "none",
                },
                "& .MuiDataGrid-columnHeader": {
                  backgroundColor: THEME.primary,
                  color: THEME.headerText,
                  px: 1.5,
                  "&:focus, &:focus-within": { outline: "none" },
                },
                "& .MuiDataGrid-columnHeaderTitle": {
                  fontWeight: 600,
                  fontSize: "11.5px",
                  letterSpacing: "0.5px",
                },
                "& .MuiDataGrid-columnSeparator": { display: "none" },

                // SORT ICON FIX — white icon + soft hover circle on purple header
                "& .MuiDataGrid-iconButtonContainer": {
                  visibility: "visible",
                  width: "auto",
                  marginLeft: "2px",
                },
                "& .MuiDataGrid-iconButtonContainer .MuiIconButton-root": {
                  color: "#fff",
                  padding: "2px",
                  backgroundColor: "transparent",
                  "&:hover": { backgroundColor: "transparent" },
                  "&:active": { backgroundColor: "transparent" },
                  "&.Mui-focusVisible": { backgroundColor: "transparent" },
                  "& .MuiTouchRipple-root": { display: "none" },
                },
                "& .MuiDataGrid-sortIcon, & .MuiDataGrid-menuIcon, & .MuiDataGrid-menuIconButton": {
                  color: "#fff !important",
                  opacity: 1,
                  fill: "#fff",
                },
                "& .MuiDataGrid-sortIcon svg, & .MuiDataGrid-menuIcon svg": { fill: "#fff" },
                "& .MuiDataGrid-columnHeader--sorted .MuiDataGrid-sortIcon": {
                  color: "#fff !important",
                  opacity: 1,
                },
                "& .MuiDataGrid-columnHeader .MuiSvgIcon-root": { color: "#fff" },
                "& .MuiDataGrid-columnHeaders .MuiCheckbox-root": {
                  color: "#fff",
                  "&.Mui-checked, &.MuiCheckbox-indeterminate": { color: "#fff" },
                  "& .MuiSvgIcon-root": { fontSize: 17 },
                },

                "& .MuiDataGrid-cell": {
                  borderColor: THEME.divider,
                  px: 1.5,
                  display: "flex",
                  alignItems: "center",
                  "&:focus, &:focus-within": { outline: "none" },
                },
                "& .MuiDataGrid-cellCheckbox, & .MuiDataGrid-columnHeaderCheckbox": {
                  justifyContent: "center",
                  px: 0,
                },
                "& .MuiDataGrid-columnHeaderTitleContainer": { padding: 0 },
                "& .erp-zebra": { backgroundColor: THEME.zebra },
                "& .MuiDataGrid-row:hover": { backgroundColor: THEME.primarySoft },
                "& .MuiDataGrid-row.Mui-selected": {
                  backgroundColor: THEME.primarySoft,
                  "&:hover": { backgroundColor: THEME.primarySoftHover },
                },
                "& .MuiDataGrid-cell .MuiCheckbox-root": {
                  color: THEME.muted,
                  "&.Mui-checked": { color: THEME.primary },
                  "& .MuiSvgIcon-root": { fontSize: 17 },
                },
                "& .MuiDataGrid-footerContainer": {
                  borderTop: "1px solid",
                  borderColor: THEME.divider,
                  minHeight: "44px",
                },
                "& .MuiTablePagination-root": { fontSize: "12.5px" },
                "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
                  fontSize: "12.5px",
                  color: THEME.muted,
                },
                "& .MuiDataGrid-overlay": { fontSize: "13px", backgroundColor: "transparent" },
                "& .MuiTablePagination-select": { fontSize: "12.5px" },
                "& .MuiTablePagination-actions .MuiIconButton-root": {
                  color: THEME.muted,
                  "&:hover": { backgroundColor: THEME.primarySoft, color: THEME.primary },
                },
                "& .MuiDataGrid-virtualScroller": { minHeight: users.length ? "auto" : "160px" },
              }}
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
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Typography
            component="span"
            display="block"
            sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}
          >
            Edit User
          </Typography>

          <Typography
            component="span"
            display="block"
            sx={{ fontSize: "12.5px", color: THEME.muted }}
          >
            Update user information and login credentials
          </Typography>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          <Stack spacing={2}>
            <TextField
              label="Full Name"
              size="small"
              value={form.name}
              onChange={(e) => handleFormChange("name", e.target.value)}
              fullWidth
              required
              error={Boolean(formErrors.name)}
              helperText={formErrors.name || " "}
              sx={FIELD_SX}
            />

            <TextField
              label="Email Address"
              size="small"
              type="email"
              value={form.email}
              onChange={(e) => handleFormChange("email", e.target.value)}
              fullWidth
              required
              error={Boolean(formErrors.email)}
              helperText={formErrors.email || " "}
              sx={FIELD_SX}
            />

            <TextField
              label="Phone Number"
              size="small"
              value={form.phone}
              onChange={(e) => handleFormChange("phone", e.target.value)}
              fullWidth
              inputProps={{ maxLength: 10 }}
              error={Boolean(formErrors.phone)}
              helperText={formErrors.phone || "Optional — 10-digit mobile number"}
              sx={FIELD_SX}
            />

            <TextField
              label="New Password"
              size="small"
              type="password"
              value={form.password}
              onChange={(e) => handleFormChange("password", e.target.value)}
              fullWidth
              error={Boolean(formErrors.password)}
              helperText={formErrors.password || "Leave blank if you don't want to change the password"}
              sx={FIELD_SX}
            />
          </Stack>
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={handleCloseEdit}
            disabled={updateUser.isPending}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleUpdate}
            disabled={updateUser.isPending}
            sx={{
              ...BTN_SX,
              minWidth: 120,
              background: `${THEME.primary} !important`,
              color: "#fff",
              "&:hover": { background: `${THEME.primary} !important` },
              "&.Mui-disabled": {
                background: `${THEME.disabledBg} !important`,
                color: THEME.disabledText,
              },
            }}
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
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Typography
            component="span"
            display="block"
            sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}
          >
            Create User
          </Typography>

          <Typography
            component="span"
            display="block"
            sx={{ fontSize: "12.5px", color: THEME.muted }}
          >
            Add a new user and assign their role
          </Typography>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          <Stack spacing={2}>
            <TextField
              label="Full Name"
              size="small"
              value={createForm.name}
              onChange={(e) => handleCreateFormChange("name", e.target.value)}
              fullWidth
              required
              error={Boolean(createErrors.name)}
              helperText={createErrors.name || " "}
              sx={FIELD_SX}
            />

            <TextField
              label="Email Address"
              size="small"
              type="email"
              value={createForm.email}
              onChange={(e) => handleCreateFormChange("email", e.target.value)}
              fullWidth
              required
              error={Boolean(createErrors.email)}
              helperText={createErrors.email || " "}
              sx={FIELD_SX}
            />

            <TextField
              label="Phone Number"
              size="small"
              value={createForm.phone}
              onChange={(e) => handleCreateFormChange("phone", e.target.value)}
              fullWidth
              inputProps={{ maxLength: 10 }}
              error={Boolean(createErrors.phone)}
              helperText={createErrors.phone || "Optional — 10-digit mobile number"}
              sx={FIELD_SX}
            />

            <TextField
              label="Password"
              size="small"
              type="password"
              value={createForm.password}
              onChange={(e) => handleCreateFormChange("password", e.target.value)}
              fullWidth
              required
              error={Boolean(createErrors.password)}
              helperText={createErrors.password || "Minimum 6 characters"}
              sx={FIELD_SX}
            />

            <Box>
              <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                Role
              </Typography>

              <Select
                fullWidth
                size="small"
                value={createForm.role}
                onChange={(e) => handleCreateFormChange("role", e.target.value)}
                sx={{
                  fontSize: "13.5px",
                  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
                  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
                }}
              >
                {ROLE_OPTIONS.map((r) => (
                  <MenuItem key={r.value} value={r.value} sx={{ fontSize: "13px" }}>
                    {r.label}
                  </MenuItem>
                ))}
              </Select>
            </Box>
          </Stack>
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={handleCloseCreate}
            disabled={createUser.isPending}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleCreateSubmit}
            disabled={createUser.isPending}
            sx={{
              ...BTN_SX,
              minWidth: 120,
              background: `${THEME.primary} !important`,
              color: "#fff",
              "&:hover": { background: `${THEME.primary} !important` },
              "&.Mui-disabled": {
                background: `${THEME.disabledBg} !important`,
                color: THEME.disabledText,
              },
            }}
          >
            {createUser.isPending ? "Creating..." : "Create User"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* BULK DELETE CONFIRM DIALOG */}
      <Dialog
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle sx={{ fontSize: "16px", fontWeight: 600, color: "#111", pb: 1 }}>
          Delete {selectedCount} user(s)?
        </DialogTitle>

        <DialogContent>
          <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
            This action cannot be undone. Super Admin accounts, if any got selected, will be skipped automatically.
          </Typography>
        </DialogContent>

        <DialogActions sx={{ px: 2.5, pb: 2 }}>
          <Button
            onClick={() => setBulkDeleteOpen(false)}
            disabled={bulkDelete.isPending}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleBulkDeleteConfirm}
            disabled={bulkDelete.isPending}
            sx={{ ...BTN_SX, "&:hover": { backgroundColor: THEME.errorHover } }}
          >
            {bulkDelete.isPending ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}