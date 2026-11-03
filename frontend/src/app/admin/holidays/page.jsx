"use client";

import { useEffect, useState } from "react";
import {
  Box, Typography, Paper, TextField, Button, Select, MenuItem,
  Table, TableHead, TableBody, TableRow, TableCell, IconButton,
  Chip, Stack, Avatar, Switch, Tooltip, ToggleButton, ToggleButtonGroup, Alert,
} from "@mui/material";
import { Delete, EventAvailable, InfoOutlined, WeekendOutlined } from "@mui/icons-material";
import { useHolidaysByYear, useAddHoliday, useUpdateHoliday, useDeleteHoliday } from "@/hooks/useHoliday";
import { useSchool, useUpdateSchool } from "@/hooks/useSchool";
import { useAuth } from "@/context/AuthContext";

const currentYear = new Date().getFullYear();

const EMPTY_FORM = { title: "", date: "", endDate: "", type: "SCHOOL", description: "" };

const WEEKEND_DAY_OPTIONS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

export default function HolidaysPage() {
  const { user } = useAuth();
  // Deciding school holidays is an admin/principal call — accountant can
  // see this calendar (it drives payroll) but not add/edit/delete it; the
  // backend's write routes already reject ACCOUNTANT, this just keeps the
  // buttons from being shown only to 403 on click.
  const canManageHolidays = ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"].includes(user?.role);
  const [year, setYear] = useState(currentYear);
  const { data: holidays = [], isLoading } = useHolidaysByYear(year);
  const { mutate: addHoliday, isPending } = useAddHoliday();
  const { mutate: updateHoliday } = useUpdateHoliday();
  const { mutate: deleteHoliday } = useDeleteHoliday();

  // Weekly off days live on the SAME School.weekendDays field the
  // /admin/school settings page edits — this is just a second, more
  // convenient place to reach the exact same value (not a separate
  // copy), so saving here from Holidays and saving there from School
  // Settings always stay in sync automatically. attendanceHelpers.js's
  // getWeekendDayIndexes() is what actually reads this for every
  // attendance-marking block and salary working-day calculation.
  const { data: school } = useSchool();
  const { mutate: updateSchool, isPending: savingWeekend } = useUpdateSchool();
  const [weekendDays, setWeekendDays] = useState(["SUN", "SAT"]);
  const [weekendDirty, setWeekendDirty] = useState(false);

  useEffect(() => {
    if (school && !weekendDirty) {
      setWeekendDays(school.weekendDays?.length ? school.weekendDays : ["SUN", "SAT"]);
    }
  }, [school, weekendDirty]);

  const handleWeekendChange = (_, next) => {
    setWeekendDays(next || []);
    setWeekendDirty(true);
  };

  const saveWeekendDays = () => {
    updateSchool({ weekendDays }, { onSuccess: () => setWeekendDirty(false) });
  };

  const [form, setForm] = useState(EMPTY_FORM);

  const handleAdd = () => {
    if (!form.title || !form.date) return;
    addHoliday(
      { ...form, endDate: form.endDate || undefined },
      { onSuccess: () => setForm(EMPTY_FORM) },
    );
  };

  const handleToggleActive = (holiday) => {
    updateHoliday({ id: holiday._id, data: { isActive: !holiday.isActive } });
  };

  const handleDelete = (id) => {
    if (confirm("Delete this holiday?")) deleteHoliday(id);
  };

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1];

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, backgroundColor: "#f8fafc", minHeight: "100vh" }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
        <Avatar sx={{ bgcolor: "#fef3c7", color: "#d97706", width: 44, height: 44 }}>
          <EventAvailable />
        </Avatar>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: "#1e293b" }}>
            Holiday Calendar
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b" }}>
            Manage yearly holidays — a holiday here is automatically excluded from attendance
            (teachers and students cannot be marked present/absent on it) and from salary's
            working-day count, so nobody is penalized or paid for a day the school was closed.
          </Typography>
        </Box>
      </Stack>

      {canManageHolidays && (
        <Paper elevation={0} sx={{ p: 3, mb: 3, border: "1px solid #e2e8f0", borderRadius: 3 }}>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
            <WeekendOutlined sx={{ color: "#d97706", fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#334155" }}>
              Weekly Off Days
            </Typography>
          </Stack>

          <ToggleButtonGroup
            size="small"
            color="primary"
            value={weekendDays}
            onChange={handleWeekendChange}
            sx={{ flexWrap: "wrap", gap: 0.5, mb: 1.5 }}
          >
            {WEEKEND_DAY_OPTIONS.map((d) => (
              <ToggleButton key={d} value={d} sx={{ px: 1.75, fontWeight: 600, textTransform: "none" }}>
                {d.charAt(0) + d.slice(1).toLowerCase()}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
            <Button
              size="small"
              variant="contained"
              onClick={saveWeekendDays}
              disabled={savingWeekend || !weekendDirty}
              sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
            >
              {savingWeekend ? "Saving..." : "Save Weekly Off"}
            </Button>
            {weekendDirty && (
              <Typography variant="caption" sx={{ color: "#d97706" }}>
                Unsaved changes
              </Typography>
            )}
          </Stack>

          <Alert severity="info" variant="outlined" sx={{ mb: 3, borderRadius: 2, fontSize: 13 }}>
            These days apply everywhere — attendance cannot be marked on them, and salary's
            working-day count excludes them automatically. This is the same setting as
            School Settings → Weekend days; changing it here or there updates the same value.
          </Alert>

          <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#334155", mb: 2 }}>
            Add Holiday
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} flexWrap="wrap" useFlexGap>
            <TextField
              label="Title"
              size="small"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              sx={{ minWidth: 200 }}
            />
            <TextField
              type="date"
              size="small"
              label="Date"
              InputLabelProps={{ shrink: true }}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <TextField
              type="date"
              size="small"
              label="End Date (optional)"
              InputLabelProps={{ shrink: true }}
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              helperText="For a multi-day holiday"
            />
            <Select
              size="small"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="NATIONAL">National</MenuItem>
              <MenuItem value="SCHOOL">School</MenuItem>
              <MenuItem value="FESTIVAL">Festival</MenuItem>
              <MenuItem value="OTHER">Other</MenuItem>
            </Select>
            <TextField
              label="Description (optional)"
              size="small"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              sx={{ minWidth: 220 }}
            />
            <Button variant="contained" onClick={handleAdd} disabled={isPending} sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}>
              {isPending ? "Adding..." : "Add Holiday"}
            </Button>
          </Stack>
        </Paper>
      )}

      <Paper elevation={0} sx={{ p: 2, mb: 2, border: "1px solid #e2e8f0", borderRadius: 3, display: "flex", alignItems: "center", gap: 2 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, color: "#475569" }}>Year:</Typography>
        <Select size="small" value={year} onChange={(e) => setYear(e.target.value)}>
          {yearOptions.map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}
        </Select>
      </Paper>

      <Paper elevation={0} sx={{ border: "1px solid #e2e8f0", borderRadius: 3, overflow: "hidden" }}>
        <Table>
          <TableHead>
            <TableRow sx={{ backgroundColor: "#f8fafc" }}>
              <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Title</TableCell>
              <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Date</TableCell>
              <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Type</TableCell>
              <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Active</TableCell>
              {canManageHolidays && (
                <TableCell align="right" sx={{ fontWeight: 700, color: "#475569" }}>Action</TableCell>
              )}
            </TableRow>
          </TableHead>
          <TableBody>
            {holidays.map((h) => (
              <TableRow key={h._id} hover>
                <TableCell>
                  <Stack direction="row" alignItems="center" spacing={0.5}>
                    <span>{h.title}</span>
                    {h.description && (
                      <Tooltip title={h.description}>
                        <InfoOutlined sx={{ fontSize: 15, color: "#94a3b8" }} />
                      </Tooltip>
                    )}
                  </Stack>
                </TableCell>
                <TableCell>
                  {new Date(h.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                  {h.endDate && (
                    <>
                      {" – "}
                      {new Date(h.endDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </>
                  )}
                </TableCell>
                <TableCell>
                  <Chip
                    label={h.type}
                    size="small"
                    color={h.type === "NATIONAL" ? "primary" : "default"}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell>
                  <Switch size="small" checked={h.isActive !== false} onChange={() => handleToggleActive(h)} disabled={!canManageHolidays} />
                </TableCell>
                {canManageHolidays && (
                  <TableCell align="right">
                    <IconButton size="small" color="error" onClick={() => handleDelete(h._id)}>
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
            ))}
            {!isLoading && holidays.length === 0 && (
              <TableRow><TableCell colSpan={canManageHolidays ? 5 : 4} align="center" sx={{ py: 4, color: "#94a3b8" }}>No holidays added for {year}</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}