"use client";

import { useMemo, useState } from "react";

import {
  Autocomplete,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  MenuItem,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Add,
  Delete,
  GroupsOutlined,
  Search as SearchIcon,
  Close,
} from "@mui/icons-material";

import { useClasses } from "@/hooks/useClasses";
import {
  useAllGroups,
  useCreateGroup,
  useDeleteGroup,
  useToggleMediaUpload,
  useMemberOptions,
} from "@/hooks/useChat";
import { useAuth } from "@/context/AuthContext";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  errorHover: "#e63e39",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  muted: "#6b7280",
  success: "#1d9e75",
  successSoft: "#e1f5ee",
  warning: "#854f0b",
  warningSoft: "#faeeda",
  danger: "#a32d2d",
  dangerSoft: "#fcebeb",
  info: "#185fa5",
  infoSoft: "#e6f1fb",
};

const CONTROL_H = 32;

const ICON_SX = { fontSize: "16px", mr: 0.5 };

const STRIP_SX = {
  px: 2,
  py: 1.25,
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  bgcolor: "#fcfcfd",
};

const TH_SX = {
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.4px",
  textTransform: "uppercase",
  color: THEME.headerText,
  bgcolor: THEME.primary,
  borderBottom: "none",
  py: 1,
  px: 1.25,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  color: "#111",
  py: 0.75,
  px: 1.25,
  borderBottom: "1px solid",
  borderColor: THEME.divider,
};

const PRIMARY_BTN_SX = {
  height: `${CONTROL_H}px`,
  px: 1.5,
  fontSize: "12px",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "6px",
  boxShadow: "none",
  bgcolor: THEME.primary,
  color: "#fff",
  "&:hover": { bgcolor: "#5a0f9c", boxShadow: "none" },
  "&.Mui-disabled": { bgcolor: "#b0b3b8", color: "#e0e0e0" },
};

const GHOST_BTN_SX = {
  height: `${CONTROL_H}px`,
  px: 1.5,
  fontSize: "12px",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "6px",
  boxShadow: "none",
  color: THEME.muted,
  borderColor: THEME.divider,
  bgcolor: "#fff",
  "&:hover": { borderColor: THEME.primary, color: THEME.primary, bgcolor: THEME.primarySoft },
};

const DANGER_BTN_SX = {
  height: `${CONTROL_H}px`,
  px: 1.5,
  fontSize: "12px",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "6px",
  boxShadow: "none",
  bgcolor: THEME.danger,
  color: "#fff",
  "&:hover": { bgcolor: THEME.errorHover, boxShadow: "none" },
};

const selectSx = {
  height: `${CONTROL_H}px`,
  fontSize: "12.5px",
  borderRadius: "6px",
  bgcolor: "#fff",
  "& .MuiSelect-select": { py: 0, display: "flex", alignItems: "center" },
  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
    borderWidth: "1px",
  },
};

const inputSx = {
  "& .MuiOutlinedInput-root": {
    minHeight: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
    "& input": { fontSize: "12.5px", padding: "6px 10px" },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: THEME.primary,
      borderWidth: "1px",
    },
  },
};

const FIELD_LABEL_SX = {
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.3px",
  textTransform: "uppercase",
  color: THEME.muted,
  mb: 0.5,
};

const MENU_PROPS = {
  PaperProps: {
    sx: {
      borderRadius: "6px",
      border: "1px solid",
      borderColor: THEME.divider,
      boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
      "& .MuiMenuItem-root": { fontSize: "12.5px", minHeight: 30 },
      "& .Mui-selected": { bgcolor: `${THEME.primarySoft} !important` },
    },
  },
};

/* =========================================================
   PIECES
========================================================= */

function Tag({ label, bg, color }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        px: 0.75,
        py: "2px",
        borderRadius: "4px",
        fontSize: "10.5px",
        fontWeight: 600,
        letterSpacing: "0.3px",
        lineHeight: 1.5,
        whiteSpace: "nowrap",
        bgcolor: bg,
        color,
      }}
    >
      {label}
    </Box>
  );
}

const typeLabel = { CLASS: "Class", TEACHERS: "Teachers", SCHOOL: "School", CUSTOM: "Custom" };
const typeStyle = {
  CLASS: { bg: THEME.infoSoft, color: THEME.info },
  TEACHERS: { bg: THEME.primarySoft, color: THEME.primary },
  SCHOOL: { bg: THEME.successSoft, color: THEME.success },
  CUSTOM: { bg: THEME.warningSoft, color: THEME.warning },
};

const TYPE_OPTIONS = [
  { value: "CLASS", label: "Class Group", hint: "Auto — ek class ke students + teachers" },
  { value: "TEACHERS", label: "All Teachers Group", hint: "Sabhi teachers" },
  { value: "SCHOOL", label: "Whole School Group", hint: "Poora school" },
  { value: "CUSTOM", label: "Custom Group", hint: "Specific logon ko chunein" },
];

const EMPTY_FORM = { name: "", type: "CLASS", classId: "", memberIds: [] };

export default function ManageGroupsTab() {
  const { user } = useAuth();
  const { data: classes = [] } = useClasses();
  const { data: groups = [] } = useAllGroups();
  const { data: memberOptions = [] } = useMemberOptions();

  const { mutate: createGroup, isPending: creating } = useCreateGroup();
  const { mutate: deleteGroup, isPending: deleting } = useDeleteGroup();
  const { mutate: toggleMedia } = useToggleMediaUpload();

  const [form, setForm] = useState(EMPTY_FORM);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) =>
        g.name?.toLowerCase().includes(q) ||
        g.class?.className?.toLowerCase().includes(q) ||
        typeLabel[g.type]?.toLowerCase().includes(q)
    );
  }, [groups, search]);

  const paged = useMemo(
    () => filtered.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage),
    [filtered, page, rowsPerPage]
  );

  // har type ke liye zaroori field — warna adhoora group ban jata tha
  const canCreate =
    Boolean(form.name.trim()) &&
    (form.type !== "CLASS" || Boolean(form.classId)) &&
    (form.type !== "CUSTOM" || form.memberIds.length > 0);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setCreateOpen(true);
  };

  const handleCreate = () => {
    if (!canCreate) return;

    const payload = { name: form.name.trim(), type: form.type };
    if (form.type === "CLASS") payload.classId = form.classId;
    if (form.type === "CUSTOM") payload.memberIds = form.memberIds.map((m) => m._id);

    createGroup(payload, {
      onSuccess: () => {
        setForm(EMPTY_FORM);
        setCreateOpen(false);
      },
    });
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    deleteGroup(deleteTarget._id, { onSuccess: () => setDeleteTarget(null) });
  };

  return (
    // koi apna Paper nahi — ye tab parent box ke andar render hota hai
    <Box sx={{ width: "100%" }}>
      {/* STRIP — title + search + create */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", md: "center" }}
        spacing={1}
        sx={STRIP_SX}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "#111" }}>
            Chat Groups
          </Typography>

          <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
            {filtered.length} group{filtered.length === 1 ? "" : "s"}
            {search.trim() ? ` · "${search.trim()}"` : ""}
          </Typography>
        </Box>

        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
          <TextField
            size="small"
            placeholder="Search group..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: "16px", color: THEME.muted }} />
                </InputAdornment>
              ),
            }}
            sx={{ ...inputSx, width: { xs: "100%", md: 200 } }}
          />

          <Button
            variant="contained"
            color="inherit"
            onClick={openCreate}
            sx={{ ...PRIMARY_BTN_SX, flexShrink: 0 }}
          >
            <Add sx={ICON_SX} />
            Create Group
          </Button>
        </Stack>
      </Stack>

      {/* TABLE */}
      <TableContainer
        sx={{
          width: "100%",
          overflowX: "auto",
          "&::-webkit-scrollbar": { height: 6 },
          "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
        }}
      >
        <Table size="small" sx={{ width: "100%", minWidth: 620, tableLayout: "auto" }}>
          <TableHead>
            <TableRow>
              <TableCell sx={{ ...TH_SX, width: 56 }}>S.NO</TableCell>
              <TableCell sx={{ ...TH_SX, minWidth: 200 }}>Name</TableCell>
              <TableCell sx={{ ...TH_SX, width: 110 }}>Type</TableCell>
              <TableCell sx={{ ...TH_SX, width: 140 }}>Media Allowed</TableCell>
              <TableCell align="right" sx={{ ...TH_SX, width: 90 }}>
                Action
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {paged.map((g, i) => {
              const ts = typeStyle[g.type] || typeStyle.CUSTOM;

              return (
                <TableRow
                  key={g._id}
                  sx={{
                    "&:nth-of-type(even)": { bgcolor: THEME.zebra },
                    "&:hover": { bgcolor: THEME.primarySoft },
                  }}
                >
                  <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                    {page * rowsPerPage + i + 1}
                  </TableCell>

                  <TableCell sx={TD_SX}>
                    <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
                      {g.name}
                    </Typography>

                    {g.class?.className && (
                      <Typography sx={{ fontSize: "11px", color: THEME.muted }}>
                        {g.class.className}
                      </Typography>
                    )}
                  </TableCell>

                  <TableCell sx={TD_SX}>
                    <Tag label={typeLabel[g.type] || g.type} bg={ts.bg} color={ts.color} />
                  </TableCell>

                  <TableCell sx={TD_SX}>
                    {isSuperAdmin ? (
                      <Switch
                        size="small"
                        checked={Boolean(g.allowMediaUpload)}
                        onChange={(e) =>
                          toggleMedia({ id: g._id, allowMediaUpload: e.target.checked })
                        }
                        sx={{
                          "& .MuiSwitch-switchBase.Mui-checked": {
                            color: THEME.primary,
                            "&:hover": { bgcolor: THEME.primarySoft },
                          },
                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                            backgroundColor: THEME.primary,
                          },
                        }}
                      />
                    ) : (
                      <Tag
                        label={g.allowMediaUpload ? "Yes" : "No"}
                        bg={g.allowMediaUpload ? THEME.successSoft : "#f1f2f4"}
                        color={g.allowMediaUpload ? THEME.success : "#4b5563"}
                      />
                    )}
                  </TableCell>

                  <TableCell align="right" sx={TD_SX}>
                    <Tooltip title="Delete group">
                      <Box
                        component="button"
                        onClick={() => setDeleteTarget(g)}
                        sx={{
                          width: 26,
                          height: 26,
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                          border: "1px solid",
                          borderColor: THEME.divider,
                          borderRadius: "5px",
                          bgcolor: "#fff",
                          color: THEME.danger,
                          "&:hover": {
                            bgcolor: THEME.dangerSoft,
                            borderColor: THEME.danger,
                          },
                        }}
                      >
                        <Delete sx={{ fontSize: "15px" }} />
                      </Box>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              );
            })}

            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} sx={{ ...TD_SX, borderBottom: "none" }}>
                  <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={{ py: 4 }}>
                    <GroupsOutlined sx={{ fontSize: 26, color: THEME.divider }} />

                    <Typography sx={{ fontSize: "12.5px", fontWeight: 500, color: "#111" }}>
                      {groups.length === 0 ? "No groups created yet" : "No match found"}
                    </Typography>

                    <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                      {groups.length === 0
                        ? "Create Group se naya group banayein"
                        : "Doosra naam try karein"}
                    </Typography>
                  </Stack>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* PAGINATION */}
      {filtered.length > 0 && (
        <TablePagination
          component="div"
          count={filtered.length}
          page={page}
          onPageChange={(e, p) => setPage(p)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
          rowsPerPageOptions={[10, 25, 50]}
          sx={{
            borderTop: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
            "& .MuiTablePagination-toolbar": { minHeight: 40, px: 1.5 },
            "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
              fontSize: "11.5px",
              color: THEME.muted,
            },
            "& .MuiTablePagination-select": { fontSize: "11.5px" },
          }}
        />
      )}

      {/* CREATE DIALOG */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle
          sx={{
            px: 2,
            py: 1.25,
            fontSize: "13.5px",
            fontWeight: 600,
            borderBottom: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          Create New Group
          <Box
            component="button"
            onClick={() => setCreateOpen(false)}
            sx={{
              width: 24,
              height: 24,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              border: "none",
              borderRadius: "5px",
              cursor: "pointer",
              bgcolor: "transparent",
              color: THEME.muted,
              "&:hover": { bgcolor: THEME.primarySoft, color: THEME.primary },
            }}
          >
            <Close sx={{ fontSize: "16px" }} />
          </Box>
        </DialogTitle>

        <DialogContent sx={{ px: 2, py: 2 }}>
          <Stack spacing={1.5} sx={{ mt: 0.5 }}>
            <Box>
              <Typography sx={FIELD_LABEL_SX}>Group Name</Typography>

              <TextField
                fullWidth
                size="small"
                placeholder="e.g. Class 10-A Parents"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                sx={inputSx}
              />
            </Box>

            <Box>
              <Typography sx={FIELD_LABEL_SX}>Group Type</Typography>

              <Select
                fullWidth
                size="small"
                value={form.type}
                onChange={(e) =>
                  setForm({ ...form, type: e.target.value, classId: "", memberIds: [] })
                }
                MenuProps={MENU_PROPS}
                sx={selectSx}
              >
                {TYPE_OPTIONS.map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </Select>

              <Typography sx={{ fontSize: "11px", color: THEME.muted, mt: 0.4 }}>
                {TYPE_OPTIONS.find((o) => o.value === form.type)?.hint}
              </Typography>
            </Box>

            {form.type === "CLASS" && (
              <Box>
                <Typography sx={FIELD_LABEL_SX}>Class</Typography>

                <Select
                  fullWidth
                  size="small"
                  displayEmpty
                  value={form.classId}
                  onChange={(e) => setForm({ ...form, classId: e.target.value })}
                  MenuProps={MENU_PROPS}
                  sx={selectSx}
                  renderValue={(v) =>
                    v ? (
                      classes.find((c) => c._id === v)?.className || "--"
                    ) : (
                      <Box component="span" sx={{ color: THEME.muted }}>
                        Select Class
                      </Box>
                    )
                  }
                >
                  {classes.map((c) => (
                    <MenuItem key={c._id} value={c._id}>
                      {c.className}
                    </MenuItem>
                  ))}
                </Select>
              </Box>
            )}

            {form.type === "CUSTOM" && (
              <Box>
                <Typography sx={FIELD_LABEL_SX}>Members</Typography>

                <Autocomplete
                  multiple
                  size="small"
                  options={memberOptions}
                  getOptionLabel={(o) => `${o.name} (${o.role})`}
                  getOptionKey={(o) => o._id}
                  isOptionEqualToValue={(option, value) => option._id === value._id}
                  value={form.memberIds}
                  onChange={(e, val) => setForm({ ...form, memberIds: val })}
                  ChipProps={{
                    size: "small",
                    sx: {
                      height: 20,
                      fontSize: "11px",
                      bgcolor: THEME.primarySoft,
                      color: THEME.primary,
                      "& .MuiChip-deleteIcon": { fontSize: "14px", color: THEME.primary },
                    },
                  }}
                  renderInput={(params) => (
                    <TextField {...params} placeholder="Select members" sx={inputSx} />
                  )}
                  slotProps={{
                    paper: {
                      sx: {
                        borderRadius: "6px",
                        border: "1px solid",
                        borderColor: THEME.divider,
                        "& .MuiAutocomplete-option": { fontSize: "12.5px", minHeight: 30 },
                      },
                    },
                  }}
                />

                <Typography sx={{ fontSize: "11px", color: THEME.muted, mt: 0.4 }}>
                  {form.memberIds.length} selected
                </Typography>
              </Box>
            )}
          </Stack>
        </DialogContent>

        <DialogActions
          sx={{
            px: 2,
            py: 1.25,
            borderTop: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
          }}
        >
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setCreateOpen(false)}
            sx={GHOST_BTN_SX}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleCreate}
            disabled={creating || !canCreate}
            sx={PRIMARY_BTN_SX}
          >
            {creating ? "Creating..." : "Create Group"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* DELETE DIALOG */}
      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle
          sx={{
            px: 2,
            py: 1.25,
            fontSize: "13.5px",
            fontWeight: 600,
            borderBottom: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
          }}
        >
          Delete Group
        </DialogTitle>

        <DialogContent sx={{ px: 2, py: 2 }}>
          <Typography sx={{ fontSize: "12.5px", color: "#111", mt: 0.5 }}>
            <Box component="span" sx={{ fontWeight: 600 }}>
              {deleteTarget?.name}
            </Box>{" "}
            delete karein?
          </Typography>

          <Typography sx={{ fontSize: "11.5px", color: THEME.danger, mt: 0.5 }}>
            Is group ke saare messages delete ho jayenge. Ye wapas nahi aayenge.
          </Typography>
        </DialogContent>

        <DialogActions
          sx={{
            px: 2,
            py: 1.25,
            borderTop: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
          }}
        >
          <Button
            variant="outlined"
            color="inherit"
            onClick={() => setDeleteTarget(null)}
            sx={GHOST_BTN_SX}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleDelete}
            disabled={deleting}
            sx={DANGER_BTN_SX}
          >
            <Delete sx={ICON_SX} />
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}