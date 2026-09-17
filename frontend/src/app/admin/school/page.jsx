"use client";

import { useEffect, useState } from "react";
import {
  Box, Typography, Paper, TextField, Button, MenuItem, Select,
  Stack, Avatar, CircularProgress, Chip, Grid,
} from "@mui/material";
import { School as SchoolIcon } from "@mui/icons-material";
import { useSchool, useUpdateSchool, useCreateSchool } from "@/hooks/useSchool";

const WEEKEND_DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const INSTITUTION_TYPES = ["SCHOOL", "COLLEGE"];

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

  // school load hote hi form ko prefill karo
  useEffect(() => {
    if (school) {
      setForm((prev) => ({
        ...prev,
        ...school,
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
      <Box sx={{ py: 8, textAlign: "center" }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  const saving = updating || creating;

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, backgroundColor: "#f8fafc", minHeight: "100vh" }}>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
        <Avatar sx={{ bgcolor: "#ede9fe", color: "#6d28d9", width: 44, height: 44 }}>
          <SchoolIcon />
        </Avatar>
        <Box sx={{ flex: 1 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: "#1e293b" }}>
            School Settings
          </Typography>
          <Typography variant="body2" sx={{ color: "#64748b" }}>
            Central configuration used across login, admin, and reports
          </Typography>
        </Box>
        {!school && (
          <Chip label="Not configured yet" color="warning" size="small" />
        )}
      </Stack>

      <Paper elevation={0} sx={{ p: 3, mb: 3, border: "1px solid #e2e8f0", borderRadius: 3 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#334155", mb: 2 }}>
          Basic Information
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="School Name" size="small" required
              value={form.name} onChange={(e) => handleChange("name", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Abbreviation" size="small"
              value={form.abbreviation} onChange={(e) => handleChange("abbreviation", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Email" size="small" type="email"
              value={form.email} onChange={(e) => handleChange("email", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Phone" size="small"
              value={form.phone} onChange={(e) => handleChange("phone", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Principal Name" size="small"
              value={form.principalName} onChange={(e) => handleChange("principalName", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Affiliation Number" size="small"
              value={form.affiliationNumber} onChange={(e) => handleChange("affiliationNumber", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth label="Established Year" size="small" type="number"
              value={form.establishedYear} onChange={(e) => handleChange("establishedYear", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <Select
              fullWidth size="small" value={form.institutionType}
              onChange={(e) => handleChange("institutionType", e.target.value)}
            >
              {INSTITUTION_TYPES.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
            </Select>
          </Grid>
        </Grid>
      </Paper>

      <Paper elevation={0} sx={{ p: 3, mb: 3, border: "1px solid #e2e8f0", borderRadius: 3 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#334155", mb: 2 }}>
          Address
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              fullWidth label="Street" size="small"
              value={form.address.street} onChange={(e) => handleAddressChange("street", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth label="City" size="small"
              value={form.address.city} onChange={(e) => handleAddressChange("city", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth label="State" size="small"
              value={form.address.state} onChange={(e) => handleAddressChange("state", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth label="Zipcode" size="small"
              value={form.address.zipcode} onChange={(e) => handleAddressChange("zipcode", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth label="Country" size="small"
              value={form.address.country} onChange={(e) => handleAddressChange("country", e.target.value)}
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper elevation={0} sx={{ p: 3, mb: 3, border: "1px solid #e2e8f0", borderRadius: 3 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#334155", mb: 2 }}>
          Academic Calendar
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth label="Calendar Start Month (1-12)" size="small" type="number"
              inputProps={{ min: 1, max: 12 }}
              value={form.academicCalendarStartMonth}
              onChange={(e) => handleChange("academicCalendarStartMonth", Number(e.target.value))}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth label="Currency" size="small"
              value={form.defaultCurrency} onChange={(e) => handleChange("defaultCurrency", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth label="Timezone" size="small"
              value={form.timezone} onChange={(e) => handleChange("timezone", e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Select
              fullWidth multiple size="small" value={form.weekendDays}
              onChange={(e) => handleChange("weekendDays", typeof e.target.value === "string" ? e.target.value.split(",") : e.target.value)}
              renderValue={(selected) => selected.join(", ")}
            >
              {WEEKEND_DAYS.map((d) => <MenuItem key={d} value={d}>{d}</MenuItem>)}
            </Select>
          </Grid>
        </Grid>
        <Typography variant="caption" sx={{ color: "#94a3b8", mt: 1, display: "block" }}>
          Note: attendance/salary calculations currently treat only Sunday
          as a non-working day by default — this field is not yet wired
          into that logic.
        </Typography>
      </Paper>

      <Box>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saving || !form.name}
          sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2, px: 3 }}
        >
          {saving ? "Saving..." : school ? "Update Settings" : "Create School Configuration"}
        </Button>
      </Box>
    </Box>
  );
}