"use client";

import { useEffect, useState } from "react";
import {
  Box, Typography, Paper, TextField, Button, MenuItem, Stack, Avatar,
  CircularProgress, Chip, Alert, ToggleButton, ToggleButtonGroup, Divider,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { School as SchoolIcon } from "@mui/icons-material";
import { useSchool, useUpdateSchool, useCreateSchool } from "@/hooks/useSchool";

const WEEKEND_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const INSTITUTION_TYPES = [
  { value: "SCHOOL", label: "School" },
  { value: "COLLEGE", label: "College" },
];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/* ---------- UI-only helpers (no business logic) ---------- */

// Responsive 12-col grid that doesn't depend on the MUI Grid version.
const fieldGrid = {
  display: "grid",
  gap: 2,
  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(12, minmax(0, 1fr))" },
};
const span = (md) => ({ gridColumn: { md: `span ${md}` } });

function Section({ title, description, children }) {
  return (
    <Paper
      component="section"
      variant="outlined"
      sx={{
        borderRadius: 3,
        overflow: "hidden",
        bgcolor: "background.paper",
        borderColor: "divider",
      }}
    >
      <Box sx={{ px: { xs: 2, md: 3 }, py: 2 }}>
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        {description && (
          <Typography variant="body2" color="text.secondary">
            {description}
          </Typography>
        )}
      </Box>
      <Divider />
      <Box sx={{ p: { xs: 2, md: 3 } }}>{children}</Box>
    </Paper>
  );
}

export default function SchoolSettingsPage() {
  const { data: school, isLoading } = useSchool();
  const { mutate: updateSchool, isPending: updating } = useUpdateSchool();
  const { mutate: createSchool, isPending: creating } = useCreateSchool();

  const [form, setForm] = useState({
    name: "",
    abbreviation: "",
    email: "",
    phone: "",
    principalName: "",
    affiliationNumber: "",
    establishedYear: "",
    institutionType: "SCHOOL",
    academicCalendarStartMonth: 4,
    weekendDays: ["SUN"],
    defaultCurrency: "INR",
    timezone: "Asia/Kolkata",
    address: { street: "", city: "", state: "", zipcode: "", country: "India" },
  });
  const [nameTouched, setNameTouched] = useState(false); // UI only: show "required" after blur

  // school load hote hi form ko prefill karo
  // FIX: weekendDays was coming back as [] (no weekend ever explicitly
  // saved) and overwriting this form's own ["SUN"] default with an
  // empty array — the toggle group then showed NOTHING selected, even
  // though attendance/salary's own fallback (attendanceHelpers.js)
  // silently treats an empty value as Sunday-only. That mismatch is
  // confusing: the UI should show the day(s) actually in effect, not
  // a blank selector. Sunday+Saturday is pre-filled here as the common
  // default — saving turns it into a real, explicit value.
  useEffect(() => {
    if (school) {
      setForm((prev) => ({
        ...prev,
        ...school,
        weekendDays: school.weekendDays?.length ? school.weekendDays : ["SUN", "SAT"],
        address: { ...prev.address, ...(school.address || {}) },
      }));
    }
  }, [school]);

  const handleChange = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const handleAddressChange = (field, value) =>
    setForm((f) => ({ ...f, address: { ...f.address, [field]: value } }));

  const handleSave = () => {
    if (!form.name) return;

    if (school) {
      updateSchool(form);
    } else {
      createSchool(form);
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ py: 10, display: "grid", placeItems: "center" }} role="status" aria-label="Loading school settings">
        <CircularProgress size={28} />
      </Box>
    );
  }

  const saving = updating || creating;
  const nameError = nameTouched && !form.name;

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        handleSave();
      }}
      sx={{ maxWidth: 960, mx: "auto", px: { xs: 2, md: 3 }, pt: { xs: 2, md: 4 }, pb: 0 }}
    >
      {/* Page header */}
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
        <Avatar
          variant="rounded"
          sx={{
            width: 48, height: 48, borderRadius: 2,
            bgcolor: (t) => alpha(t.palette.primary.main, 0.12),
            color: "primary.main",
          }}
        >
          <SchoolIcon />
        </Avatar>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h5" component="h1" sx={{ fontWeight: 700, lineHeight: 1.25 }}>
            School settings
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Used across login, admin and reports.
          </Typography>
        </Box>
        {!school && <Chip label="Not configured yet" color="warning" size="small" variant="outlined" />}
      </Stack>

      <Stack spacing={3}>
        {/* Basic information */}
        <Section title="Basic information" description="Name and contact details shown on reports and the login page.">
          <Box sx={fieldGrid}>
            <TextField
              sx={span(6)} fullWidth size="small" required label="School name"
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
              onBlur={() => setNameTouched(true)}
              error={nameError}
              helperText={nameError ? "School name is required" : " "}
            />
            <TextField
              sx={span(6)} fullWidth size="small" label="Abbreviation"
              value={form.abbreviation}
              onChange={(e) => handleChange("abbreviation", e.target.value)}
              helperText=" "
            />
            <TextField
              sx={span(6)} fullWidth size="small" type="email" label="Email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
            <TextField
              sx={span(6)} fullWidth size="small" label="Phone"
              autoComplete="tel" inputProps={{ inputMode: "tel" }}
              value={form.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
            />
            <TextField
              sx={span(6)} fullWidth size="small" label="Principal name"
              value={form.principalName}
              onChange={(e) => handleChange("principalName", e.target.value)}
            />
            <TextField
              sx={span(6)} fullWidth size="small" label="Affiliation number"
              value={form.affiliationNumber}
              onChange={(e) => handleChange("affiliationNumber", e.target.value)}
            />
            <TextField
              sx={span(6)} fullWidth size="small" type="number" label="Established year"
              inputProps={{ min: 1800, max: new Date().getFullYear() }}
              value={form.establishedYear}
              onChange={(e) => handleChange("establishedYear", e.target.value)}
            />
            <TextField
              sx={span(6)} select fullWidth size="small" label="Institution type"
              value={form.institutionType}
              onChange={(e) => handleChange("institutionType", e.target.value)}
            >
              {INSTITUTION_TYPES.map((t) => (
                <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>
              ))}
            </TextField>
          </Box>
        </Section>

        {/* Address */}
        <Section title="Address" description="Printed on certificates, receipts and report cards.">
          <Box sx={fieldGrid}>
            <TextField
              sx={span(12)} fullWidth size="small" label="Street"
              autoComplete="street-address"
              value={form.address.street}
              onChange={(e) => handleAddressChange("street", e.target.value)}
            />
            <TextField
              sx={span(3)} fullWidth size="small" label="City"
              value={form.address.city}
              onChange={(e) => handleAddressChange("city", e.target.value)}
            />
            <TextField
              sx={span(3)} fullWidth size="small" label="State"
              value={form.address.state}
              onChange={(e) => handleAddressChange("state", e.target.value)}
            />
            <TextField
              sx={span(3)} fullWidth size="small" label="Zipcode"
              autoComplete="postal-code" inputProps={{ inputMode: "numeric" }}
              value={form.address.zipcode}
              onChange={(e) => handleAddressChange("zipcode", e.target.value)}
            />
            <TextField
              sx={span(3)} fullWidth size="small" label="Country"
              value={form.address.country}
              onChange={(e) => handleAddressChange("country", e.target.value)}
            />
          </Box>
        </Section>

        {/* Academic calendar */}
        <Section title="Academic calendar" description="Session start, regional defaults and weekly off days.">
          <Box sx={fieldGrid}>
            <TextField
              sx={span(4)} select fullWidth size="small" label="Session starts in"
              value={form.academicCalendarStartMonth}
              onChange={(e) => handleChange("academicCalendarStartMonth", Number(e.target.value))}
            >
              {MONTHS.map((m, i) => (
                <MenuItem key={m} value={i + 1}>{m}</MenuItem>
              ))}
            </TextField>
            <TextField
              sx={span(4)} fullWidth size="small" label="Currency"
              value={form.defaultCurrency}
              onChange={(e) => handleChange("defaultCurrency", e.target.value)}
            />
            <TextField
              sx={span(4)} fullWidth size="small" label="Timezone"
              value={form.timezone}
              onChange={(e) => handleChange("timezone", e.target.value)}
            />

            <Box sx={span(12)}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }} id="weekend-days-label">
                Weekend days
              </Typography>
              <ToggleButtonGroup
                size="small"
                color="primary"
                aria-labelledby="weekend-days-label"
                value={form.weekendDays}
                onChange={(_, next) => handleChange("weekendDays", next || [])}
                sx={{ flexWrap: "wrap", gap: 0.5, "& .MuiToggleButtonGroup-grouped": { borderRadius: 2, border: 1, borderColor: "divider", "&:not(:first-of-type)": { borderLeft: 1, borderColor: "divider", ml: 0 } } }}
              >
                {WEEKEND_DAYS.map((d) => (
                  <ToggleButton key={d} value={d} sx={{ px: 1.75, fontWeight: 600, textTransform: "none" }}>
                    {d.charAt(0) + d.slice(1).toLowerCase()}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
          </Box>

          <Alert severity="info" variant="outlined" sx={{ mt: 2.5, borderRadius: 2 }}>
            Attendance and salary calculations use whichever days are selected here as weekly
            off — marking attendance on one of these days is blocked, and salary's working-day
            count excludes them automatically.
          </Alert>
        </Section>
      </Stack>

      {/* Sticky action bar */}
      <Box
        sx={{
          position: "sticky",
          bottom: 0,
          mt: 3,
          mx: { xs: -2, md: -3 },
          px: { xs: 2, md: 3 },
          py: 1.5,
          bgcolor: (t) => alpha(t.palette.background.default, 0.92),
          backdropFilter: "blur(6px)",
          borderTop: 1,
          borderColor: "divider",
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: 1.5,
          zIndex: (t) => t.zIndex.appBar - 1,
        }}
      >
        <Button
          type="submit"
          variant="contained"
          disabled={saving || !form.name}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
          sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2, px: 3, minWidth: 180 }}
        >
          {saving ? "Saving..." : school ? "Update settings" : "Create school configuration"}
        </Button>
      </Box>
    </Box>
  );
}