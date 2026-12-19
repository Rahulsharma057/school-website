"use client";

import {
  Box,
  Chip,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { DeleteOutline, EditOutlined, SyncAlt } from "@mui/icons-material";

const STATUS_OPTIONS = ["ACTIVE", "LEFT", "GRADUATED", "TRANSFERRED"];

const STATUS_COLOR = {
  ACTIVE: "success",
  LEFT: "default",
  GRADUATED: "info",
  TRANSFERRED: "warning",
};

// AllLeads jaisa table look
const BRAND = "#6B12B7";
const TABLE_LINE = "#e0e0e0";
const MUTED = "#6b7280";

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

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "--";

export default function StudentEnrollmentTable({
  enrollments = [],
  onEdit,
  onDelete,
  onTransfer,
  onStatusChange,
  isUpdatingStatus,
  startIndex = 0, // page ke hisaab se S.No. offset: (page - 1) * limit
}) {
  if (enrollments.length === 0) {
    return (
      <Box
        sx={{
          p: 4,
          textAlign: "center",
          border: `1px solid ${TABLE_LINE}`,
          borderRadius: 1,
        }}
      >
        <Typography sx={{ fontSize: 13, color: MUTED }}>
          No enrollments found for the selected filters.
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        width: "100%",
        overflowX: "auto",
        border: `1px solid ${TABLE_LINE}`,
        borderRadius: 1,
      }}
    >
      <Table size="small" sx={{ minWidth: 900, tableLayout: "fixed" }}>
        <TableHead>
          <TableRow>
            <TableCell align="center" sx={{ ...headCellSx, width: 60 }}>
              S.No.
            </TableCell>
            <TableCell sx={{ ...headCellSx, width: "24%" }}>Student</TableCell>
            <TableCell sx={{ ...headCellSx, width: 90 }}>Roll No</TableCell>
            <TableCell sx={{ ...headCellSx, width: "13%" }}>Class</TableCell>
            <TableCell sx={{ ...headCellSx, width: 90 }}>Section</TableCell>
            <TableCell sx={{ ...headCellSx, width: "15%" }}>Academic Session</TableCell>
            <TableCell sx={{ ...headCellSx, width: 150 }}>Status</TableCell>
            <TableCell align="center" sx={{ ...headCellSx, width: 120 }}>
              Action
            </TableCell>
          </TableRow>
        </TableHead>

        <TableBody>
          {enrollments.map((enrollment, index) => (
            <TableRow
              key={enrollment._id}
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
                <Typography noWrap sx={{ fontSize: 13, fontWeight: 600 }}>
                  {enrollment.student?.name || "--"}
                </Typography>
                <Typography noWrap sx={{ fontSize: 12, color: MUTED }}>
                  {enrollment.student?.email || ""}
                </Typography>
              </TableCell>

              <TableCell sx={bodyCellSx}>{enrollment.rollNumber || "--"}</TableCell>

              <TableCell sx={bodyCellSx}>
                <Typography noWrap sx={{ fontSize: 13 }}>
                  {enrollment.class?.className || enrollment.program?.name || "--"}
                </Typography>
              </TableCell>

              <TableCell sx={bodyCellSx}>{enrollment.section?.name || "--"}</TableCell>

              <TableCell sx={bodyCellSx}>
                <Typography noWrap sx={{ fontSize: 13 }}>
                  {getSessionLabel(enrollment.academicSession)}
                </Typography>
              </TableCell>

              <TableCell sx={bodyCellSx}>
                <Select
                  size="small"
                  value={enrollment.status}
                  onChange={(e) => onStatusChange(enrollment, e.target.value)}
                  disabled={isUpdatingStatus}
                  renderValue={(value) => (
                    <Chip
                      size="small"
                      color={STATUS_COLOR[value]}
                      label={value}
                      sx={{ height: 22, fontSize: 11, fontWeight: 600, borderRadius: 1 }}
                    />
                  )}
                  sx={{
                    height: 30,
                    fontSize: 13,
                    "& .MuiSelect-select": { py: "3px", pl: 1 },
                    "& .MuiOutlinedInput-notchedOutline": { borderColor: TABLE_LINE },
                    "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: BRAND },
                  }}
                >
                  {STATUS_OPTIONS.map((status) => (
                    <MenuItem key={status} value={status} sx={{ fontSize: 13 }}>
                      {status}
                    </MenuItem>
                  ))}
                </Select>
              </TableCell>

              <TableCell align="center" sx={bodyCellSx}>
                <Stack direction="row" justifyContent="center">
                  <Tooltip title="Edit admission details">
                    <IconButton size="small" sx={{ color: BRAND }} onClick={() => onEdit(enrollment)}>
                      <EditOutlined fontSize="small" />
                    </IconButton>
                  </Tooltip>

                  <Tooltip title="Transfer class/section, or assign a section this student never had">
                    <span>
                      <IconButton
                        size="small"
                        sx={{ color: "#0288d1" }}
                        onClick={() => onTransfer(enrollment)}
                        disabled={enrollment.status !== "ACTIVE"}
                      >
                        <SyncAlt fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>

                  <Tooltip
                    title={
                      enrollment.status === "ACTIVE"
                        ? "Active enrollments cannot be deleted — change the status first"
                        : "Delete enrollment"
                    }
                  >
                    <Box component="span">
                      <IconButton
                        size="small"
                        color="error"
                        disabled={enrollment.status === "ACTIVE"}
                        onClick={() => onDelete(enrollment._id)}
                      >
                        <DeleteOutline fontSize="small" />
                      </IconButton>
                    </Box>
                  </Tooltip>
                </Stack>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}