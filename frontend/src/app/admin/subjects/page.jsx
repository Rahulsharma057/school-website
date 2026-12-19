"use client";

import { useMemo, useState } from "react";

import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Pagination,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import {
  Add,
  AddOutlined,
  Close,
  DeleteOutline,
  EditOutlined,
  MenuBookOutlined,
  Science,
  Search,
} from "@mui/icons-material";

import {
  useSubjects,
  useCreateSubject,
  useUpdateSubject,
  useDeleteSubject,
} from "@/hooks/useSubject";

const PURPLE = "#7c3aed";
const PURPLE_DARK = "#6d28d9";
const PURPLE_SOFT = "#f5f3ff";
const BORDER = "#e8e6f0";
const INK = "#1e1b2e";
const MUTED = "#6b7280";

// AllLeads jaisa primary + table colors
const BRAND = "#6B12B7";
const TABLE_LINE = "#e0e0e0";

const LEVEL_OPTIONS = [
  { value: "BOTH", label: "Both (School & College)" },
  { value: "SCHOOL", label: "School" },
  { value: "COLLEGE", label: "College" },
];

// Level ke hisaab se alag chip color (sirf display ke liye)
const LEVEL_STYLE = {
  BOTH: { bg: "#ede9fe", color: "#6d28d9" },
  SCHOOL: { bg: "#e0f2fe", color: "#0369a1" },
  COLLEGE: { bg: "#fef3c7", color: "#b45309" },
};

const LevelChip = ({ level }) => {
  const s = LEVEL_STYLE[level] || LEVEL_STYLE.BOTH;
  return (
    <Chip
      size="small"
      label={level}
      sx={{
        height: 22,
        bgcolor: s.bg,
        color: s.color,
        fontWeight: 600,
        fontSize: 11,
        letterSpacing: 0.3,
        borderRadius: 1,
      }}
    />
  );
};

const PracticalChip = () => (
  <Chip
    size="small"
    icon={<Science sx={{ fontSize: "13px !important" }} />}
    label="Practical"
    sx={{
      height: 22,
      bgcolor: "#ecfdf5",
      color: "#047857",
      fontWeight: 600,
      fontSize: 11,
      borderRadius: 1,
      "& .MuiChip-icon": { color: "#047857" },
    }}
  />
);

export default function SubjectsPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const { data: subjects = [], isLoading } = useSubjects({
    ...(levelFilter ? { level: levelFilter } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  });

  const { mutate: createSubject, isPending: isCreating } = useCreateSubject();
  const { mutate: updateSubject, isPending: isUpdating } = useUpdateSubject();
  const { mutate: deleteSubject, isPending: isDeleting } = useDeleteSubject();

  const emptyForm = { name: "", code: "", level: "BOTH", hasPractical: false };
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);

  const isSaving = isCreating || isUpdating;

  const openCreate = () => {
    setEditingSubject(null);
    setForm(emptyForm);
    setErrors({});
    setDialogOpen(true);
  };

  const openEdit = (subject) => {
    setEditingSubject(subject);
    setForm({
      name: subject.name || "",
      code: subject.code || "",
      level: subject.level || "BOTH",
      hasPractical: Boolean(subject.hasPractical),
    });
    setErrors({});
    setDialogOpen(true);
  };

  const closeDialog = () => {
    if (isSaving) return;
    setDialogOpen(false);
    setEditingSubject(null);
    setForm(emptyForm);
    setErrors({});
  };

  const handleChange = (field) => (e) => {
    const value = field === "hasPractical" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const validate = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = "Subject name is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const payload = {
      name: form.name.trim(),
      code: form.code.trim(),
      level: form.level,
      hasPractical: form.hasPractical,
    };

    if (editingSubject) {
      updateSubject({ id: editingSubject._id, data: payload }, { onSuccess: closeDialog });
      return;
    }

    createSubject(payload, { onSuccess: closeDialog });
  };

  const handleDelete = (subject) => {
    const confirmed = window.confirm(`Delete subject "${subject.name}"?`);
    if (!confirmed) return;
    deleteSubject(subject._id);
  };

  const filteredCount = subjects.length;

  // ---- client-side pagination ----
  const totalPages = Math.max(1, Math.ceil(filteredCount / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  const pagedSubjects = useMemo(
    () => subjects.slice(startIndex, startIndex + pageSize),
    [subjects, startIndex, pageSize]
  );

  /* ---------- styles ---------- */
  // dialog fields
  const fieldSx = {
    "& .MuiOutlinedInput-root": { borderRadius: 1.5, bgcolor: "#fff", fontSize: 14 },
    "& .MuiOutlinedInput-root.Mui-focused fieldset": { borderColor: PURPLE },
    "& .MuiInputLabel-root.Mui-focused": { color: PURPLE },
  };

  // toolbar fields: AllLeads jaisa 35px height, 13px font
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

  const iconBtnSx = (color, hoverBg) => ({
    width: 30,
    height: 30,
    color,
    border: `1px solid ${BORDER}`,
    bgcolor: "#fff",
    "&:hover": { bgcolor: hoverBg },
  });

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

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f7f6fb", px: { xs: 1.25, sm: 2, md: 0.5 } }}>
      <Card sx={{ mt: 0, borderRadius: 2, boxShadow: "0 1px 4px rgba(0,0,0,0.10)" }}>
        <CardContent>
          {/* TOOLBAR: title left, search + filter + button right */}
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
              Subjects
            </Typography>

            <Box
              sx={{
                display: { md: "flex", xs: "block" },
                gap: 0.5,
                alignItems: "center",
              }}
            >
              <TextField
                placeholder="Search subjects..."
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

              <TextField
                select
                size="small"
                value={levelFilter}
                onChange={(e) => {
                  setLevelFilter(e.target.value);
                  setPage(1);
                }}
                SelectProps={{
                  displayEmpty: true,
                  renderValue: (v) =>
                    v ? LEVEL_OPTIONS.find((o) => o.value === v)?.label : "All Levels",
                }}
                sx={{
                  ...toolbarFieldSx,
                  mb: { md: 0, xs: 1 },
                  minWidth: { md: "170px", xs: "100%" },
                  "& .MuiSelect-select": { fontSize: "13px", py: "8px !important" },
                }}
              >
                <MenuItem value="" sx={{ fontSize: 13 }}>
                  All Levels
                </MenuItem>
                {LEVEL_OPTIONS.map((item) => (
                  <MenuItem key={item.value} value={item.value} sx={{ fontSize: 13 }}>
                    {item.label}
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
                  background: `${BRAND} !important`,
                  color: "#fff",
                  boxShadow: "none",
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
            {isLoading ? (
              <Box sx={{ minHeight: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CircularProgress size={30} sx={{ color: BRAND }} />
              </Box>
            ) : subjects.length === 0 ? (
              <Box sx={{ py: 5, px: 2, textAlign: "center" }}>
                <Avatar sx={{ width: 48, height: 48, mx: "auto", mb: 1.25, bgcolor: "#f3e8ff", color: PURPLE }}>
                  <MenuBookOutlined />
                </Avatar>
                <Typography fontWeight={600} fontSize={15}>
                  No subjects found
                </Typography>
                <Typography variant="body2" color={MUTED} sx={{ mt: 0.25 }}>
                  Add your first subject to use it in exams.
                </Typography>
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<Add />}
                  onClick={openCreate}
                  sx={{
                    mt: 1.75,
                    textTransform: "none",
                    fontWeight: 600,
                    borderColor: BRAND,
                    color: BRAND,
                    borderRadius: 1.5,
                    "&:hover": { borderColor: BRAND, bgcolor: PURPLE_SOFT },
                  }}
                >
                  Add Subject
                </Button>
              </Box>
            ) : isMobile ? (
              <Stack
                divider={<Divider sx={{ borderColor: TABLE_LINE }} />}
                sx={{ border: `1px solid ${TABLE_LINE}`, borderRadius: 1 }}
              >
                {pagedSubjects.map((subject) => (
                  <Box key={subject._id} sx={{ px: 1.5, py: 1.25 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Box minWidth={0}>
                        <Typography fontSize={13} fontWeight={600} noWrap color="#222">
                          {subject.name}
                        </Typography>
                        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 0.5 }} flexWrap="wrap" useFlexGap>
                          <Typography variant="caption" color={MUTED}>
                            {subject.code || "--"}
                          </Typography>
                          <LevelChip level={subject.level} />
                          {subject.hasPractical && <PracticalChip />}
                        </Stack>
                      </Box>

                      <Stack direction="row" spacing={0.5} flexShrink={0}>
                        <IconButton size="small" onClick={() => openEdit(subject)} sx={iconBtnSx(BRAND, PURPLE_SOFT)}>
                          <EditOutlined sx={{ fontSize: 17 }} />
                        </IconButton>
                        <IconButton
                          size="small"
                          disabled={isDeleting}
                          onClick={() => handleDelete(subject)}
                          sx={iconBtnSx("#dc2626", "#fef2f2")}
                        >
                          <DeleteOutline sx={{ fontSize: 17 }} />
                        </IconButton>
                      </Stack>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            ) : (
              <Box
                sx={{
                  width: "100%",
                  overflowX: "auto",
                  border: `1px solid ${TABLE_LINE}`,
                  borderRadius: 1,
                }}
              >
                <Table size="small" sx={{ minWidth: 640, tableLayout: "fixed" }}>
                  <TableHead>
                    <TableRow>
                      <TableCell align="center" sx={{ ...headCellSx, width: 60 }}>
                        S.No.
                      </TableCell>
                      <TableCell sx={{ ...headCellSx, width: "34%" }}>Subject Name</TableCell>
                      <TableCell sx={{ ...headCellSx, width: 130 }}>Code</TableCell>
                      <TableCell sx={{ ...headCellSx, width: 120 }}>Level</TableCell>
                      <TableCell sx={{ ...headCellSx, width: 130 }}>Practical</TableCell>
                      <TableCell align="center" sx={{ ...headCellSx, width: 100 }}>
                        Action
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {pagedSubjects.map((subject, index) => (
                      <TableRow
                        key={subject._id}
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
                          <Typography noWrap sx={{ fontSize: 13 }}>
                            {subject.name}
                          </Typography>
                        </TableCell>

                        <TableCell sx={bodyCellSx}>{subject.code || "--"}</TableCell>

                        <TableCell sx={bodyCellSx}>
                          <LevelChip level={subject.level} />
                        </TableCell>

                        <TableCell sx={bodyCellSx}>
                          {subject.hasPractical ? <PracticalChip /> : "--"}
                        </TableCell>

                        <TableCell align="center" sx={bodyCellSx}>
                          <Stack direction="row" justifyContent="center">
                            <Tooltip title="Edit Subject">
                              <IconButton size="small" onClick={() => openEdit(subject)} sx={{ color: BRAND }}>
                                <EditOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Subject">
                              <span>
                                <IconButton
                                  size="small"
                                  color="error"
                                  disabled={isDeleting}
                                  onClick={() => handleDelete(subject)}
                                >
                                  <DeleteOutline fontSize="small" />
                                </IconButton>
                              </span>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Box>
            )}
          </Box>

          {/* PAGINATION */}
          {!isLoading && subjects.length > 0 && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              sx={{ p: 1, borderTop: `1px solid ${TABLE_LINE}`, mt: 2 }}
            >
              <Typography sx={{ fontSize: 12.5, color: MUTED }}>
                Showing {startIndex + 1}–{Math.min(startIndex + pageSize, filteredCount)} of {filteredCount}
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
                      ...fieldSx,
                      "& .MuiOutlinedInput-root": { ...fieldSx["& .MuiOutlinedInput-root"], fontSize: 13, height: 30 },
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

      {/* CREATE / EDIT DIALOG */}
      <Dialog
        open={dialogOpen}
        onClose={closeDialog}
        fullWidth
        maxWidth="xs"
        fullScreen={isMobile}
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : 2.5, overflow: "hidden" } }}
      >
        <DialogTitle sx={{ p: 0 }}>
          <Box sx={{ px: 2, py: 1.5, bgcolor: PURPLE_SOFT, borderBottom: `1px solid #ede9fe` }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack direction="row" spacing={1.25} alignItems="center">
                <Avatar variant="rounded" sx={{ width: 34, height: 34, bgcolor: PURPLE, borderRadius: 1.5 }}>
                  {editingSubject ? <EditOutlined sx={{ fontSize: 19 }} /> : <MenuBookOutlined sx={{ fontSize: 19 }} />}
                </Avatar>
                <Box>
                  <Typography fontWeight={800} fontSize={15} lineHeight={1.2} color={INK}>
                    {editingSubject ? "Edit Subject" : "Add Subject"}
                  </Typography>
                  <Typography variant="caption" color={MUTED}>
                    {editingSubject ? "Update subject details" : "Create a new master subject"}
                  </Typography>
                </Box>
              </Stack>
              <IconButton size="small" onClick={closeDialog} disabled={isSaving}>
                <Close fontSize="small" />
              </IconButton>
            </Stack>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: { xs: 2, sm: 2 } }}>
          <Stack spacing={1.75} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              size="small"
              label="Subject Name"
              placeholder="e.g. Mathematics"
              value={form.name}
              onChange={handleChange("name")}
              error={Boolean(errors.name)}
              helperText={errors.name}
              sx={fieldSx}
            />

            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}>
              <TextField
                fullWidth
                size="small"
                label="Subject Code"
                placeholder="e.g. MATH101"
                value={form.code}
                onChange={(e) => handleChange("code")({ target: { value: e.target.value.toUpperCase() } })}
                sx={fieldSx}
              />

              <TextField
                select
                fullWidth
                size="small"
                label="Applicable Level"
                value={form.level}
                onChange={handleChange("level")}
                sx={fieldSx}
              >
                {LEVEL_OPTIONS.map((item) => (
                  <MenuItem key={item.value} value={item.value}>
                    {item.label}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box
              sx={{
                border: `1px solid ${form.hasPractical ? "#ddd6fe" : BORDER}`,
                borderRadius: 1.5,
                px: 1.5,
                py: 0.5,
                bgcolor: form.hasPractical ? PURPLE_SOFT : "#fff",
                transition: "background-color .15s, border-color .15s",
              }}
            >
              <FormControlLabel
                sx={{ m: 0, width: "100%", justifyContent: "space-between", flexDirection: "row-reverse" }}
                control={
                  <Switch
                    size="small"
                    checked={form.hasPractical}
                    onChange={handleChange("hasPractical")}
                    sx={{
                      "& .MuiSwitch-switchBase.Mui-checked": { color: PURPLE },
                      "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { bgcolor: PURPLE },
                    }}
                  />
                }
                label={
                  <Box>
                    <Typography variant="body2" fontWeight={700} color={INK}>
                      Has Practical Component
                    </Typography>
                    <Typography variant="caption" color={MUTED}>
                      Enable if this subject has a practical/lab exam.
                    </Typography>
                  </Box>
                }
              />
            </Box>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 2, py: 1.25, borderTop: `1px solid ${BORDER}`, gap: 0.5 }}>
          <Button
            size="small"
            onClick={closeDialog}
            disabled={isSaving}
            sx={{ textTransform: "none", color: "#475569", fontWeight: 600 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            size="small"
            onClick={handleSubmit}
            disabled={isSaving}
            startIcon={isSaving ? <CircularProgress size={15} color="inherit" /> : <Add />}
            sx={{
              minWidth: 140,
              minHeight: 36,
              borderRadius: 1.5,
              bgcolor: PURPLE,
              textTransform: "none",
              fontWeight: 700,
              boxShadow: "none",
              "&:hover": { bgcolor: PURPLE_DARK, boxShadow: "none" },
            }}
          >
            {isSaving ? "Saving..." : editingSubject ? "Update Subject" : "Add Subject"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}