"use client";

import { useState } from "react";

import { Box, Grid, MenuItem, Paper, Stack, TextField, Tooltip, Typography } from "@mui/material";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import PercentIcon from "@mui/icons-material/Percent";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import BarChartOutlinedIcon from "@mui/icons-material/BarChartOutlined";
import ShowChartOutlinedIcon from "@mui/icons-material/ShowChartOutlined";

import { useClasses } from "@/hooks/useClasses";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import { useFeeDashboard } from "@/hooks/fees/useStudentFee";

import LoadingSkeleton from "@/components/common/LoadingSkeleton";
import EmptyState from "@/components/common/EmptyState";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  divider: "#e5e7eb",
  zebra: "#fafafa",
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

const CARD_SX = {
  border: "1px solid",
  borderColor: THEME.divider,
  borderRadius: "8px",
  overflow: "hidden",
  bgcolor: "#fff",
};

const STRIP_SX = {
  px: 2,
  py: 1.25,
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  bgcolor: "#fcfcfd",
};

const FIELD_SX = {
  "& .MuiOutlinedInput-root": {
    height: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
    "& .MuiSelect-select": { py: 0, display: "flex", alignItems: "center", fontSize: "12.5px" },
    "& input": { fontSize: "12.5px", padding: "6px 8px" },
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
      maxHeight: 300,
      borderRadius: "6px",
      border: "1px solid",
      borderColor: THEME.divider,
      boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
      "& .MuiMenuItem-root": { fontSize: "12.5px", minHeight: 30 },
      "& .Mui-selected": { bgcolor: `${THEME.primarySoft} !important` },
    },
  },
};

const ICON_BTN_SX = {
  width: CONTROL_H,
  height: CONTROL_H,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  border: "1px solid",
  borderColor: THEME.divider,
  borderRadius: "6px",
  bgcolor: "#fff",
  color: THEME.muted,
  "&:hover": { color: THEME.primary, borderColor: THEME.primary, bgcolor: THEME.primarySoft },
  "&:disabled": {
    cursor: "default",
    color: "#c4c6ca",
    bgcolor: "#f7f7f9",
    "&:hover": { color: "#c4c6ca", borderColor: THEME.divider, bgcolor: "#f7f7f9" },
  },
};

const currency = (v) => `₹${Number(v || 0).toLocaleString("en-IN")}`;

// axis ke liye chhota label — 1.2L / 45k, "₹0.5k" jaisa kuch nahi
const compactMoney = (v) => {
  const n = Number(v || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
};

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "Untitled Session";

/* =========================================================
   PIECES
========================================================= */

function StatCard({ icon, label, value, color, bg, percent }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 170,
        px: 1.5,
        py: 1.25,
        border: "1px solid",
        borderColor: THEME.divider,
        borderRadius: "8px",
        bgcolor: "#fff",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1.25}>
        <Box
          sx={{
            width: 32,
            height: 32,
            flexShrink: 0,
            borderRadius: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: bg,
            color,
            "& svg": { fontSize: "18px" },
          }}
        >
          {icon}
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography
            noWrap
            sx={{
              fontSize: "10.5px",
              fontWeight: 600,
              letterSpacing: "0.3px",
              textTransform: "uppercase",
              color: THEME.muted,
            }}
          >
            {label}
          </Typography>

          <Typography
            noWrap
            sx={{ fontSize: "16px", fontWeight: 700, color: "#111", lineHeight: 1.2 }}
          >
            {value}
          </Typography>
        </Box>
      </Stack>

      {percent != null && (
        <Box sx={{ mt: 0.9, height: 4, borderRadius: 10, bgcolor: THEME.divider, overflow: "hidden" }}>
          <Box
            sx={{
              width: `${Math.min(100, Math.max(0, Number(percent) || 0))}%`,
              height: "100%",
              borderRadius: 10,
              bgcolor: color,
            }}
          />
        </Box>
      )}
    </Paper>
  );
}

function ChartBox({ icon, title, subtitle, children }) {
  return (
    <Box
      sx={{
        height: "100%",
        border: "1px solid",
        borderColor: THEME.divider,
        borderRadius: "8px",
        overflow: "hidden",
        bgcolor: "#fff",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={0.75}
        sx={{
          px: 1.5,
          py: 1,
          borderBottom: "1px solid",
          borderColor: THEME.divider,
          bgcolor: THEME.zebra,
        }}
      >
        <Box sx={{ color: THEME.primary, display: "flex", "& svg": { fontSize: "16px" } }}>
          {icon}
        </Box>

        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
            {title}
          </Typography>

          {subtitle && (
            <Typography noWrap sx={{ fontSize: "11px", color: THEME.muted }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Stack>

      <Box sx={{ p: 1.5 }}>{children}</Box>
    </Box>
  );
}

const TOOLTIP_STYLE = {
  contentStyle: {
    borderRadius: "6px",
    border: `1px solid ${THEME.divider}`,
    boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
    fontSize: "12px",
  },
  labelStyle: { fontSize: "11.5px", fontWeight: 600, color: "#111" },
};

export default function FeeDashboard() {
  const [academicSessionId, setAcademicSessionId] = useState("");
  const [classId, setClassId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data: classesData } = useClasses();
  const classes = classesData || [];
  const { data: academicSessions = [] } = useAcademicSessions();

  const { data, isLoading, isError } = useFeeDashboard({
    academicSession: academicSessionId || undefined,
    classId: classId || undefined,
    from: from || undefined,
    to: to || undefined,
  });

  const classLabel = (id) => {
    const c = classes.find((cl) => cl._id === id);
    return c ? c.className : "—";
  };

  const classWiseChartData = (data?.classWise || []).map((c) => ({
    name: classLabel(c.classId),
    Paid: c.totalPaid,
    Due: c.totalDue,
  }));

  const monthWiseChartData = (data?.monthWise || []).map((m) => ({
    name: m.label,
    Collected: m.totalCollected,
  }));

  const hasFilters = Boolean(academicSessionId || classId || from || to);

  const resetFilters = () => {
    setAcademicSessionId("");
    setClassId("");
    setFrom("");
    setTo("");
  };

  const percent = Number(data?.overall?.collectionPercent ?? 0);

  return (
    <Box sx={{ width: "100%" }}>
      {/* STAT CARDS */}
      <Stack
        direction="row"
        flexWrap="wrap"
        gap={1}
        sx={{ mb: 1.5 }}
      >
        <StatCard
          icon={<CurrencyRupeeIcon />}
          label="Total Fee"
          value={isLoading ? "--" : currency(data?.overall?.totalAmount)}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <StatCard
          icon={<DoneAllIcon />}
          label="Collected"
          value={isLoading ? "--" : currency(data?.overall?.totalPaid)}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <StatCard
          icon={<ErrorOutlineIcon />}
          label="Total Due"
          value={isLoading ? "--" : currency(data?.overall?.totalDue)}
          color={THEME.danger}
          bg={THEME.dangerSoft}
        />

        <StatCard
          icon={<PercentIcon />}
          label="Collection"
          value={isLoading ? "--" : `${percent}%`}
          color={THEME.primary}
          bg={THEME.primarySoft}
          percent={isLoading ? 0 : percent}
        />

        <StatCard
          icon={<GroupsOutlinedIcon />}
          label="Students"
          value={isLoading ? "--" : (data?.overall?.totalStudents ?? 0)}
          color={THEME.warning}
          bg={THEME.warningSoft}
        />
      </Stack>

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + filters ek strip me */}
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", lg: "flex-end" }}
          spacing={1.25}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0, pb: { lg: 0.25 } }}>
            <Typography sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
              Fee Dashboard
            </Typography>

            <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              Collection overview — class-wise aur month-wise.
            </Typography>
          </Box>

          <Stack
            direction="row"
            spacing={0.75}
            alignItems="flex-end"
            flexWrap="wrap"
            rowGap={1}
            sx={{ flexShrink: 0 }}
          >
            <Box>
              <Typography sx={FIELD_LABEL_SX}>Session</Typography>

              <TextField
                select
                size="small"
                value={academicSessionId}
                onChange={(e) => setAcademicSessionId(e.target.value)}
                SelectProps={{
                  MenuProps: MENU_PROPS,
                  displayEmpty: true,
                  renderValue: (value) => {
                    if (!value) return "All sessions";
                    const session = academicSessions.find((s) => s._id === value);
                    return session ? getSessionLabel(session) : "--";
                  },
                }}
                sx={{ ...FIELD_SX, width: 165 }}
              >
                <MenuItem value="">All sessions</MenuItem>
                {academicSessions.map((session) => (
                  <MenuItem key={session._id} value={session._id}>
                    {getSessionLabel(session)}
                    {session.isActive ? " (Active)" : ""}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box>
              <Typography sx={FIELD_LABEL_SX}>Class</Typography>

              <TextField
                select
                size="small"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                SelectProps={{
                  MenuProps: MENU_PROPS,
                  displayEmpty: true,
                  renderValue: (value) =>
                    value ? classes.find((c) => c._id === value)?.className || "--" : "All classes",
                }}
                sx={{ ...FIELD_SX, width: 145 }}
              >
                <MenuItem value="">All classes</MenuItem>
                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id}>
                    {c.className}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box>
              <Typography sx={FIELD_LABEL_SX}>From</Typography>

              <TextField
                size="small"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                sx={{ ...FIELD_SX, width: 145 }}
              />
            </Box>

            <Box>
              <Typography sx={FIELD_LABEL_SX}>To</Typography>

              <TextField
                size="small"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={to}
                onChange={(e) => setTo(e.target.value)}
                sx={{ ...FIELD_SX, width: 145 }}
              />
            </Box>

            <Tooltip title={hasFilters ? "Reset filters" : "Koi filter laga nahi hai"}>
              <Box component="span">
                <Box
                  component="button"
                  disabled={!hasFilters}
                  onClick={resetFilters}
                  sx={ICON_BTN_SX}
                >
                  <RestartAltIcon sx={{ fontSize: "17px" }} />
                </Box>
              </Box>
            </Tooltip>
          </Stack>
        </Stack>

        {/* CHARTS */}
        {isLoading ? (
          <Box sx={{ p: 2 }}>
            <LoadingSkeleton />
          </Box>
        ) : isError ? (
          <Box sx={{ py: 3 }}>
            <EmptyState title="Unable to load dashboard" />
          </Box>
        ) : (
          <Box sx={{ p: 1.5 }}>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, lg: 6 }}>
                <ChartBox
                  icon={<BarChartOutlinedIcon />}
                  title="Class-wise Collection"
                  subtitle={
                    classWiseChartData.length > 0 ? `${classWiseChartData.length} classes` : null
                  }
                >
                  {classWiseChartData.length === 0 ? (
                    <Box sx={{ py: 2 }}>
                      <EmptyState title="No data" description="Is filter se koi fee record match nahi hua." />
                    </Box>
                  ) : (
                    <Box sx={{ width: "100%", height: { xs: 240, md: 280 } }}>
                      <ResponsiveContainer>
                        <BarChart
                          data={classWiseChartData}
                          margin={{ top: 5, right: 5, left: 0, bottom: 0 }}
                          barGap={2}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={THEME.divider} vertical={false} />
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 11, fill: THEME.muted }}
                            axisLine={{ stroke: THEME.divider }}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: THEME.muted }}
                            tickFormatter={compactMoney}
                            axisLine={false}
                            tickLine={false}
                            width={58}
                          />
                          <RechartsTooltip
                            formatter={(v) => currency(v)}
                            cursor={{ fill: THEME.primarySoft }}
                            {...TOOLTIP_STYLE}
                          />
                          <Legend wrapperStyle={{ fontSize: 11 }} iconSize={9} />
                          <Bar dataKey="Paid" fill={THEME.success} radius={[3, 3, 0, 0]} maxBarSize={26} />
                          <Bar dataKey="Due" fill={THEME.danger} radius={[3, 3, 0, 0]} maxBarSize={26} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  )}
                </ChartBox>
              </Grid>

              <Grid size={{ xs: 12, lg: 6 }}>
                <ChartBox
                  icon={<ShowChartOutlinedIcon />}
                  title="Month-wise Collection"
                  subtitle={
                    monthWiseChartData.length > 0 ? `${monthWiseChartData.length} months` : null
                  }
                >
                  {monthWiseChartData.length === 0 ? (
                    <Box sx={{ py: 2 }}>
                      <EmptyState title="No payments" description="Is range me koi payment record nahi hui." />
                    </Box>
                  ) : (
                    <Box sx={{ width: "100%", height: { xs: 240, md: 280 } }}>
                      <ResponsiveContainer>
                        <LineChart
                          data={monthWiseChartData}
                          margin={{ top: 5, right: 5, left: 0, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={THEME.divider} vertical={false} />
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 11, fill: THEME.muted }}
                            axisLine={{ stroke: THEME.divider }}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: THEME.muted }}
                            tickFormatter={compactMoney}
                            axisLine={false}
                            tickLine={false}
                            width={58}
                          />
                          <RechartsTooltip
                            formatter={(v) => currency(v)}
                            cursor={{ stroke: THEME.primary, strokeWidth: 1 }}
                            {...TOOLTIP_STYLE}
                          />
                          <Line
                            type="monotone"
                            dataKey="Collected"
                            stroke={THEME.primary}
                            strokeWidth={2}
                            dot={{ r: 3, fill: THEME.primary, strokeWidth: 0 }}
                            activeDot={{ r: 5 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </Box>
                  )}
                </ChartBox>
              </Grid>
            </Grid>
          </Box>
        )}
      </Paper>
    </Box>
  );
}