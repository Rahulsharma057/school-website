
"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  MenuItem,
  Stack,
  Avatar,
  CircularProgress,
  Chip,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
  Divider,
  Grid,
} from "@mui/material";
import { alpha } from "@mui/material/styles";

import {
  School as SchoolIcon,
  Business as BusinessIcon,
  LocationOn as LocationIcon,
  CalendarMonth as CalendarIcon,
  Settings as SettingsIcon,
  CheckCircleOutline as CheckIcon,
  Save as SaveIcon,
  MailOutline as MailIcon,
  PhoneOutlined as PhoneIcon,
} from "@mui/icons-material";

import {
  useSchool,
  useUpdateSchool,
  useCreateSchool,
} from "@/hooks/useSchool";
import { useAdminLayout } from "@/context/AdminLayoutContext";

const WEEKEND_DAYS = [
  "MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN",
];

const INSTITUTION_TYPES = [
  { value: "SCHOOL", label: "School" },
  { value: "COLLEGE", label: "College" },
];

const MONTHS = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const defaultForm = {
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
  address: {
    street: "",
    city: "",
    state: "",
    zipcode: "",
    country: "India",
  },
};

/* ---------------- SECTION COMPONENT ---------------- */

function SettingsSection({
  number,
  icon,
  title,
  description,
  children,
}) {
  return (
    <Paper
      elevation={0}
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 3,
        overflow: "hidden",
        bgcolor: "background.paper",
      }}
    >
      <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar
            variant="rounded"
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2,
              bgcolor: "action.selected",
              color: "primary.main",
            }}
          >
            {icon}
          </Avatar>

          <Box flex={1}>
            <Typography
              variant="subtitle1"
              fontWeight={700}
            >
              {title}
            </Typography>

            <Typography
              variant="caption"
              color="text.secondary"
            >
              {description}
            </Typography>
          </Box>

          <Chip
            label={`0${number}`}
            size="small"
            variant="outlined"
            sx={{
              borderRadius: 1.5,
              fontWeight: 700,
            }}
          />
        </Stack>
      </Box>

      <Divider />

      <Box sx={{ p: { xs: 2, sm: 3 } }}>
        {children}
      </Box>
    </Paper>
  );
}

/* ---------------- FIELD COMPONENT ---------------- */

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: 2,
    bgcolor: "background.paper",
  },
  "& .MuiInputLabel-root": {
    fontWeight: 500,
  },
};

/* ---------------- MAIN PAGE ---------------- */

export default function SchoolSettingsPage() {
  const { sidebarWidth } = useAdminLayout();
  const { data: school, isLoading } = useSchool();

  const {
    mutate: updateSchool,
    isPending: updating,
  } = useUpdateSchool();

  const {
    mutate: createSchool,
    isPending: creating,
  } = useCreateSchool();

  const [form, setForm] = useState(defaultForm);
  const [nameTouched, setNameTouched] = useState(false);

  useEffect(() => {
    if (school) {
      setForm((prev) => ({
        ...prev,
        ...school,
        weekendDays: school.weekendDays?.length
          ? school.weekendDays
          : ["SUN", "SAT"],
        address: {
          ...prev.address,
          ...(school.address || {}),
        },
      }));
    }
  }, [school]);

  const handleChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleAddressChange = (field, value) => {
    setForm((prev) => ({
      ...prev,
      address: {
        ...prev.address,
        [field]: value,
      },
    }));
  };

  const handleSave = () => {
    if (!form.name.trim()) {
      setNameTouched(true);
      return;
    }

    if (school) {
      updateSchool(form);
    } else {
      createSchool(form);
    }
  };

  const saving = updating || creating;
  const nameError = nameTouched && !form.name.trim();

  if (isLoading) {
    return (
      <Box
        sx={{
          minHeight: "60vh",
          display: "grid",
          placeItems: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  const completedFields = [
    form.name,
    form.email,
    form.phone,
    form.principalName,
    form.address.city,
    form.address.state,
  ].filter(Boolean).length;

  return (
    <Box
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        handleSave();
      }}
      noValidate
      sx={{
        width: "100%",
        maxWidth: 1400,
        mx: "auto",
        px: { xs: 1.5, sm: 2.5, lg: 3 },
        pt: 3,
        pb: 12,
      }}
    >
      {/* PAGE HEADER */}

      <Box sx={{ mb: 3.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "flex-start", sm: "center" }}
          justifyContent="space-between"
          spacing={2}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar
              variant="rounded"
              sx={{
                width: 54,
                height: 54,
                borderRadius: 2.5,
                bgcolor: (theme) =>
                  alpha(theme.palette.primary.main, 0.1),
                color: "primary.main",
              }}
            >
              <SettingsIcon fontSize="large" />
            </Avatar>

            <Box>
              <Typography
                variant="h5"
                fontWeight={800}
                sx={{ letterSpacing: "-0.5px" }}
              >
                School Settings
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ mt: 0.4 }}
              >
                Manage your institution information and preferences.
              </Typography>
            </Box>
          </Stack>

          <Chip
            icon={
              school ? (
                <CheckIcon fontSize="small" />
              ) : (
                <SchoolIcon fontSize="small" />
              )
            }
            label={
              school
                ? "Configuration Active"
                : "Setup Required"
            }
            color={school ? "success" : "warning"}
            variant="outlined"
            sx={{
              fontWeight: 600,
              borderRadius: 2,
              px: 0.5,
            }}
          />
        </Stack>
      </Box>

      {/* INTRO BANNER */}

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2, sm: 2.5 },
          mb: 3,
          borderRadius: 3,
          border: "1px solid",
          borderColor: (theme) =>
            alpha(theme.palette.primary.main, 0.2),
          bgcolor: (theme) =>
            alpha(theme.palette.primary.main, 0.045),
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "flex-start", sm: "center" }}
          spacing={2}
        >
          <Box flex={1}>
            <Typography fontWeight={700} variant="subtitle1">
              Institution Configuration
            </Typography>

            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.5, lineHeight: 1.7 }}
            >
              Keep your school profile, contact details,
              address and academic calendar updated.
              These settings are used throughout your ERP.
            </Typography>
          </Box>

          <Box
            sx={{
              minWidth: { sm: 150 },
              p: 1.5,
              bgcolor: "background.paper",
              borderRadius: 2,
              border: "1px solid",
              borderColor: "divider",
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Profile details filled
            </Typography>

            <Typography
              variant="h5"
              fontWeight={800}
              color="primary.main"
            >
              {completedFields}/6
            </Typography>
          </Box>
        </Stack>
      </Paper>

      {/* MAIN CONTENT */}

      <Grid container spacing={2.5} alignItems="flex-start">

        {/* LEFT CONTENT */}

        <Grid size={{ xs: 12, lg: 8.5 }}>
          <Stack spacing={2.5}>

            {/* BASIC INFORMATION */}

            <SettingsSection
              number={1}
              icon={<BusinessIcon />}
              title="Basic Information"
              description="Institution identity and primary contact details"
            >
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 8 }}>
                  <TextField
                    fullWidth
                    required
                    size="small"
                    label="School Name"
                    placeholder="Enter institution name"
                    value={form.name}
                    onChange={(e) =>
                      handleChange("name", e.target.value)
                    }
                    onBlur={() => setNameTouched(true)}
                    error={nameError}
                    helperText={
                      nameError
                        ? "School name is required"
                        : " "
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Abbreviation"
                    placeholder="e.g. DPS"
                    value={form.abbreviation}
                    onChange={(e) =>
                      handleChange("abbreviation", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="email"
                    label="Email Address"
                    placeholder="school@example.com"
                    value={form.email}
                    onChange={(e) =>
                      handleChange("email", e.target.value)
                    }
                    sx={fieldSx}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <MailIcon
                            sx={{
                              mr: 1,
                              color: "text.secondary",
                              fontSize: 19,
                            }}
                          />
                        ),
                      },
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Phone Number"
                    placeholder="Enter contact number"
                    value={form.phone}
                    onChange={(e) =>
                      handleChange("phone", e.target.value)
                    }
                    sx={fieldSx}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <PhoneIcon
                            sx={{
                              mr: 1,
                              color: "text.secondary",
                              fontSize: 19,
                            }}
                          />
                        ),
                      },
                    }}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Principal Name"
                    placeholder="Enter principal name"
                    value={form.principalName}
                    onChange={(e) =>
                      handleChange("principalName", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Affiliation Number"
                    placeholder="Enter affiliation number"
                    value={form.affiliationNumber}
                    onChange={(e) =>
                      handleChange("affiliationNumber", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Established Year"
                    value={form.establishedYear}
                    onChange={(e) =>
                      handleChange("establishedYear", e.target.value)
                    }
                    slotProps={{
                      htmlInput: {
                        min: 1800,
                        max: new Date().getFullYear(),
                      },
                    }}
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    select
                    size="small"
                    label="Institution Type"
                    value={form.institutionType}
                    onChange={(e) =>
                      handleChange("institutionType", e.target.value)
                    }
                    sx={fieldSx}
                  >
                    {INSTITUTION_TYPES.map((type) => (
                      <MenuItem
                        key={type.value}
                        value={type.value}
                      >
                        {type.label}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>
            </SettingsSection>

            {/* ADDRESS */}

            <SettingsSection
              number={2}
              icon={<LocationIcon />}
              title="Address Information"
              description="Official institution address for documents and reports"
            >
              <Grid container spacing={2}>
                <Grid size={12}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Street Address"
                    placeholder="Building, street, area"
                    value={form.address.street}
                    onChange={(e) =>
                      handleAddressChange("street", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="City"
                    placeholder="Enter city"
                    value={form.address.city}
                    onChange={(e) =>
                      handleAddressChange("city", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="State"
                    placeholder="Enter state"
                    value={form.address.state}
                    onChange={(e) =>
                      handleAddressChange("state", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Postal Code"
                    placeholder="Enter postal code"
                    value={form.address.zipcode}
                    onChange={(e) =>
                      handleAddressChange("zipcode", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Country"
                    value={form.address.country}
                    onChange={(e) =>
                      handleAddressChange("country", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>
              </Grid>
            </SettingsSection>

            {/* ACADEMIC SETTINGS */}

            <SettingsSection
              number={3}
              icon={<CalendarIcon />}
              title="Academic Calendar"
              description="Configure academic sessions and weekly holidays"
            >
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    select
                    size="small"
                    label="Session Starts In"
                    value={form.academicCalendarStartMonth}
                    onChange={(e) =>
                      handleChange(
                        "academicCalendarStartMonth",
                        Number(e.target.value)
                      )
                    }
                    sx={fieldSx}
                  >
                    {MONTHS.map((month, index) => (
                      <MenuItem
                        key={month}
                        value={index + 1}
                      >
                        {month}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Currency"
                    value={form.defaultCurrency}
                    onChange={(e) =>
                      handleChange("defaultCurrency", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    label="Timezone"
                    value={form.timezone}
                    onChange={(e) =>
                      handleChange("timezone", e.target.value)
                    }
                    sx={fieldSx}
                  />
                </Grid>

                <Grid size={12}>
                  <Divider sx={{ my: 0.5 }} />

                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    sx={{ mt: 1.5, mb: 0.5 }}
                  >
                    Weekly Off Days
                  </Typography>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                  >
                    Select the days when your institution remains closed.
                  </Typography>

                  <ToggleButtonGroup
                    value={form.weekendDays}
                    onChange={(_, next) =>
                      handleChange("weekendDays", next || [])
                    }
                    aria-label="Weekly off days"
                    sx={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 1,
                      mt: 2,
                      "& .MuiToggleButtonGroup-grouped": {
                        border: "1px solid",
                        borderColor: "divider",
                        borderRadius: "8px !important",
                        ml: "0 !important",
                      },
                    }}
                  >
                    {WEEKEND_DAYS.map((day) => (
                      <ToggleButton
                        key={day}
                        value={day}
                        sx={{
                          px: 2,
                          py: 1,
                          textTransform: "none",
                          fontWeight: 600,
                          fontSize: 13,
                          minWidth: 65,
                          "&.Mui-selected": {
                            bgcolor: "primary.main",
                            color: "primary.contrastText",
                            "&:hover": {
                              bgcolor: "primary.dark",
                            },
                          },
                        }}
                      >
                        {day.charAt(0) +
                          day.slice(1).toLowerCase()}
                      </ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                </Grid>
              </Grid>

              <Alert
                severity="info"
                variant="outlined"
                sx={{
                  mt: 3,
                  borderRadius: 2,
                  alignItems: "center",
                }}
              >
                Selected weekly off days are used in attendance
                and salary calculations. Attendance marking on
                these days is blocked.
              </Alert>
            </SettingsSection>

          </Stack>
        </Grid>

        {/* RIGHT SIDEBAR */}

        <Grid size={{ xs: 12, lg: 3.5 }}>
          <Stack
            spacing={2.5}
            sx={{
              position: { lg: "sticky" },
              top: { lg: 85 },
            }}
          >
            {/* SCHOOL PREVIEW */}

            <Paper
              elevation={0}
              sx={{
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <Box
                sx={{
                  p: 2.5,
                  textAlign: "center",
                  bgcolor: (theme) =>
                    alpha(theme.palette.primary.main, 0.07),
                }}
              >
                <Avatar
                  sx={{
                    width: 65,
                    height: 65,
                    mx: "auto",
                    mb: 1.5,
                    bgcolor: "primary.main",
                    color: "primary.contrastText",
                  }}
                >
                  <SchoolIcon sx={{ fontSize: 34 }} />
                </Avatar>

                <Typography fontWeight={800} variant="subtitle1">
                  {form.name || "Your School Name"}
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  {form.abbreviation || "Institution Profile"}
                </Typography>
              </Box>

              <Box sx={{ p: 2.5 }}>
                <Typography
                  variant="overline"
                  color="text.secondary"
                  fontWeight={700}
                >
                  CONTACT DETAILS
                </Typography>

                <Stack spacing={2} sx={{ mt: 1.5 }}>
                  <Stack direction="row" spacing={1.5}>
                    <MailIcon
                      fontSize="small"
                      color="action"
                    />
                    <Typography
                      variant="body2"
                      sx={{ overflowWrap: "anywhere" }}
                    >
                      {form.email || "No email added"}
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1.5}>
                    <PhoneIcon
                      fontSize="small"
                      color="action"
                    />
                    <Typography variant="body2">
                      {form.phone || "No phone added"}
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1.5}>
                    <LocationIcon
                      fontSize="small"
                      color="action"
                    />
                    <Typography variant="body2">
                      {[form.address.city, form.address.state]
                        .filter(Boolean)
                        .join(", ") || "No address added"}
                    </Typography>
                  </Stack>
                </Stack>

                <Divider sx={{ my: 2 }} />

                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                >
                  <Typography variant="body2" color="text.secondary">
                    Institution Type
                  </Typography>

                  <Chip
                    size="small"
                    label={form.institutionType}
                    color="primary"
                    variant="outlined"
                  />
                </Stack>

                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mt: 1.5 }}
                >
                  <Typography variant="body2" color="text.secondary">
                    Session Starts
                  </Typography>

                  <Typography variant="body2" fontWeight={600}>
                    {MONTHS[(form.academicCalendarStartMonth || 1) - 1]}
                  </Typography>
                </Stack>
              </Box>
            </Paper>

            {/* SETTINGS INFORMATION */}

            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                border: "1px solid",
                borderColor: "divider",
                borderRadius: 3,
              }}
            >
              <Typography
                variant="subtitle2"
                fontWeight={700}
                sx={{ mb: 2 }}
              >
                Configuration Overview
              </Typography>

              <Stack spacing={2}>
                {[
                  {
                    label: "Basic Information",
                    done: Boolean(form.name),
                  },
                  {
                    label: "Contact Details",
                    done: Boolean(form.email || form.phone),
                  },
                  {
                    label: "Address Details",
                    done: Boolean(
                      form.address.city && form.address.state
                    ),
                  },
                  {
                    label: "Academic Calendar",
                    done: Boolean(form.academicCalendarStartMonth),
                  },
                ].map((item) => (
                  <Stack
                    key={item.label}
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                  >
                    <Typography
                      variant="body2"
                      color="text.secondary"
                    >
                      {item.label}
                    </Typography>

                    <CheckIcon
                      fontSize="small"
                      color={item.done ? "success" : "disabled"}
                    />
                  </Stack>
                ))}
              </Stack>
            </Paper>

            {/* HELPFUL NOTE */}

            <Paper
              elevation={0}
              sx={{
                p: 2.5,
                borderRadius: 3,
                bgcolor: "action.hover",
              }}
            >
              <Typography
                variant="subtitle2"
                fontWeight={700}
                sx={{ mb: 1 }}
              >
                <SettingsIcon
                  fontSize="small"
                  sx={{
                    verticalAlign: "middle",
                    mr: 0.8,
                  }}
                />
                Important Note
              </Typography>

              <Typography
                variant="caption"
                color="text.secondary"
                lineHeight={1.8}
              >
                Keep institution information accurate.
                These details may appear on school reports,
                certificates, receipts and other documents.
              </Typography>
            </Paper>
          </Stack>
        </Grid>
      </Grid>

      {/* STICKY SAVE BAR */}

      <Box
        sx={{
          position: "fixed",
          bottom: 0,
          // Was left:0, right:0 — rendered UNDER the admin sidebar
          // (Drawer's zIndex is higher) since this bar's left edge
          // started at the real viewport edge instead of after the
          // sidebar. `sidebarWidth` tracks the collapse toggle too.
          left: { xs: 0, md: `${sidebarWidth}px` },
          right: 0,
          zIndex: (theme) => theme.zIndex.appBar - 1,
          px: { xs: 2, sm: 3 },
          py: 1.5,
          bgcolor: (theme) =>
            alpha(theme.palette.background.paper, 0.96),
          backdropFilter: "blur(12px)",
          borderTop: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box
          sx={{
            maxWidth: 1400,
            mx: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          <Box sx={{ display: { xs: "none", sm: "block" } }}>
            <Typography variant="body2" fontWeight={700}>
              {school ? "School Settings" : "New School Configuration"}
            </Typography>

            <Typography variant="caption" color="text.secondary">
              Review your information before saving.
            </Typography>
          </Box>

          <Button
            type="submit"
            variant="contained"
            disabled={saving || !form.name.trim()}
            startIcon={
              saving ? (
                <CircularProgress size={17} color="inherit" />
              ) : (
                <SaveIcon />
              )
            }
            sx={{
              ml: "auto",
              minWidth: { xs: 160, sm: 210 },
              py: 1.2,
              borderRadius: 2,
              fontWeight: 700,
              textTransform: "none",
              boxShadow: 2,
            }}
          >
            {saving
              ? "Saving..."
              : school
                ? "Save Changes"
                : "Create School"}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
