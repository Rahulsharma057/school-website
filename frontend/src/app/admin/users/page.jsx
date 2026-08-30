"use client";

import { useState } from "react";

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
} from "@mui/material";

import { DataGrid, GridToolbarContainer } from "@mui/x-data-grid";

import { Search, Edit, Delete, People, Close } from "@mui/icons-material";

import { useUsers, useUpdateUserCoreInfo } from "@/hooks/useUsers";

import {
  changeUserRole,
  changeUserStatus,
  deleteUser,
} from "@/services/userManagementService";

import { toast } from "react-toastify";

// =====================================================
// CUSTOM TOOLBAR
// =====================================================

function CustomToolbar({ total }) {
  return (
    <GridToolbarContainer
      sx={{
        px: 2,
        py: 1.5,
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1}>
        <People fontSize="small" />

        <Typography variant="body2" fontWeight={600}>
          {total} Users
        </Typography>
      </Stack>
    </GridToolbarContainer>
  );
}

// =====================================================
// PAGE
// =====================================================

export default function UsersPage() {
  const [search, setSearch] = useState("");

  // ===================================================
  // EDIT USER
  // ===================================================

  const [editUser, setEditUser] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });

  // ===================================================
  // USERS
  // ===================================================

  const {
    data: users = [],
    refetch,
    isLoading,
  } = useUsers({
    search,
  });

  // ===================================================
  // UPDATE USER
  // ===================================================

  const updateUser = useUpdateUserCoreInfo();

  // ===================================================
  // EDIT
  // ===================================================

  const handleEdit = (user) => {
    setEditUser(user);

    setForm({
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
    });
  };

  // ===================================================
  // CLOSE EDIT
  // ===================================================

  const handleCloseEdit = () => {
    if (updateUser.isPending) return;

    setEditUser(null);

    setForm({
      name: "",
      email: "",
      phone: "",
      password: "",
    });
  };

  // ===================================================
  // FORM CHANGE
  // ===================================================

  const handleFormChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // ===================================================
  // UPDATE
  // ===================================================

  const handleUpdate = () => {
    if (!editUser) return;

    if (!form.name.trim()) {
      toast.error("Name is required");
      return;
    }

    if (!form.email.trim()) {
      toast.error("Email is required");
      return;
    }

    const data = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };

    if (form.password.trim()) {
      data.password = form.password.trim();
    }

    updateUser.mutate(
      {
        id: editUser._id,
        data,
      },
      {
        onSuccess: () => {
          handleCloseEdit();
        },
      },
    );
  };

  // ===================================================
  // ROLE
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

  // ===================================================
  // STATUS
  // ===================================================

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
  // DELETE
  // ===================================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this user?",
    );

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
  // ROLE LABEL
  // ===================================================

  const roleLabel = (role) => {
    const labels = {
      SUPER_ADMIN: "Super Admin",
      ADMIN: "Admin",
      PRINCIPAL: "Principal",
      TEACHER: "Teacher",
      ACCOUNTANT: "Accountant",
      STUDENT: "Student",
      PARENT: "Parent",
    };

    return labels[role] || role;
  };

  // ===================================================
  // COLUMNS
  // ===================================================

  const columns = [
    {
      field: "name",
      headerName: "User",
      flex: 1.2,
      minWidth: 200,

      renderCell: (params) => (
        <Stack
          justifyContent="center"
          sx={{
            height: "100%",
            minWidth: 0,
            width: "100%",
          }}
        >
          <Typography
            fontWeight={600}
            fontSize={14}
            noWrap
            sx={{
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {params.row.name || "—"}
          </Typography>

          <Typography
            variant="caption"
            color="text.secondary"
            noWrap
            sx={{
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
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
      minWidth: 230,

      renderCell: (params) => (
        <Typography
          fontSize={14}
          color="text.secondary"
          sx={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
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
            sx={{
              minWidth: 125,
              "& .MuiSelect-select": {
                py: 0.7,
              },
            }}
          >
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
        <Stack
          direction="row"
          alignItems="center"
          spacing={0.5}
          sx={{
            height: "100%",
          }}
        >
          <Switch
            size="small"
            checked={Boolean(params.row.isActive)}
            disabled={params.row.role === "SUPER_ADMIN"}
            onChange={(e) => handleStatus(params.row._id, e.target.checked)}
          />

          <Chip
            size="small"
            label={params.row.isActive ? "Active" : "Inactive"}
            variant="outlined"
          />
        </Stack>
      ),
    },

    {
      field: "actions",
      headerName: "Actions",
      flex: 1,
      minWidth: 170,
      sortable: false,
      filterable: false,

      renderCell: (params) => {
        const disabled = params.row.role === "SUPER_ADMIN";

        return (
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{
              height: "100%",
            }}
          >
            <Button
              variant="outlined"
              size="small"
              startIcon={<Edit />}
              disabled={disabled}
              onClick={() => handleEdit(params.row)}
              sx={{
                textTransform: "none",
              }}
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
              sx={{
                minWidth: 40,
                textTransform: "none",
              }}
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
    <Box
      sx={{
        p: {
          xs: 2,
          md: 3,
        },
      }}
    >
      {/* =================================================
          HEADER
      ================================================= */}

      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: {
            xs: "flex-start",
            md: "center",
          },
          flexDirection: {
            xs: "column",
            md: "row",
          },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            User Management
          </Typography>

          <Typography variant="body2" color="text.secondary" mt={0.5}>
            Manage users, roles, access and credentials
          </Typography>
        </Box>

        <Chip
          icon={<People />}
          label={`${users.length} Users`}
          variant="outlined"
        />
      </Box>

      {/* =================================================
          SEARCH CARD
      ================================================= */}

      <Paper
        elevation={0}
        sx={{
          p: 2,
          mb: 2,
          border: "1px solid",
          borderColor: "divider",
          borderRadius: 2,
        }}
      >
        <TextField
          fullWidth
          size="small"
          placeholder="Search by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search fontSize="small" />
              </InputAdornment>
            ),

            endAdornment: search ? (
              <InputAdornment position="end">
                <Button
                  size="small"
                  onClick={() => setSearch("")}
                  sx={{
                    minWidth: 0,
                    p: 0.5,
                  }}
                >
                  <Close fontSize="small" />
                </Button>
              </InputAdornment>
            ) : null,
          }}
        />
      </Paper>

      {/* =================================================
          TABLE
      ================================================= */}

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
        <Box
          sx={{
            width: "100%",
            overflowX: "auto",
          }}
        >
          <Box
            sx={{
              minWidth: 950,
            }}
          >
            <DataGrid
              rows={users}
              columns={columns}
              getRowId={(row) => row._id}
              loading={isLoading}
              disableRowSelectionOnClick
              autoHeight
              initialState={{
                pagination: {
                  paginationModel: {
                    page: 0,
                    pageSize: 10,
                  },
                },
              }}
              pageSizeOptions={[10, 25, 50]}
              pagination
              slots={{
                toolbar: CustomToolbar,
              }}
              slotProps={{
                toolbar: {
                  total: users.length,
                },
              }}
              sx={{
                border: 0,

                "& .MuiDataGrid-columnHeaders": {
                  backgroundColor: "action.hover",
                  fontWeight: 700,
                },

                "& .MuiDataGrid-cell": {
                  borderColor: "divider",
                },

                "& .MuiDataGrid-row:hover": {
                  backgroundColor: "action.hover",
                },

                "& .MuiDataGrid-footerContainer": {
                  borderTop: "1px solid",
                  borderColor: "divider",
                },
              }}
            />
          </Box>
        </Box>
      </Paper>

      {/* =================================================
          EDIT USER DIALOG
      ================================================= */}

      <Dialog
        open={Boolean(editUser)}
        onClose={handleCloseEdit}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle
          sx={{
            pb: 1,
          }}
        >
          <Typography
            component="span"
            variant="h6"
            fontWeight={700}
            display="block"
          >
            Edit User
          </Typography>

          <Typography
            component="span"
            variant="body2"
            color="text.secondary"
            display="block"
          >
            Update user information and login credentials
          </Typography>
        </DialogTitle>

        <Divider />

        <DialogContent
          sx={{
            pt: 3,
          }}
        >
          <Stack spacing={2.2}>
            {/* NAME */}

            <TextField
              label="Full Name"
              value={form.name}
              onChange={(e) => handleFormChange("name", e.target.value)}
              fullWidth
              required
            />

            {/* EMAIL */}

            <TextField
              label="Email Address"
              type="email"
              value={form.email}
              onChange={(e) => handleFormChange("email", e.target.value)}
              fullWidth
              required
            />

            {/* PHONE */}

            <TextField
              label="Phone Number"
              value={form.phone}
              onChange={(e) => handleFormChange("phone", e.target.value)}
              fullWidth
            />

            {/* PASSWORD */}

            <TextField
              label="New Password"
              type="password"
              value={form.password}
              onChange={(e) => handleFormChange("password", e.target.value)}
              fullWidth
              helperText="Leave blank if you don't want to change the password"
            />
          </Stack>
        </DialogContent>

        <Divider />

        <DialogActions
          sx={{
            px: 3,
            py: 2,
          }}
        >
          <Button
            onClick={handleCloseEdit}
            disabled={updateUser.isPending}
            sx={{
              textTransform: "none",
            }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleUpdate}
            disabled={updateUser.isPending}
            sx={{
              minWidth: 130,
              textTransform: "none",
            }}
          >
            {updateUser.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
