"use client";

import {
  Box,
  Chip,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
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

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "-";

export default function StudentEnrollmentTable({
  enrollments = [],
  onEdit,
  onDelete,
  onTransfer,
  onStatusChange,
  isUpdatingStatus,
}) {
  if (enrollments.length === 0) {
    return (
      <Paper sx={{ p: 4, textAlign: "center" }}>
        <Typography color="text.secondary">
          No enrollments found for the selected filters.
        </Typography>
      </Paper>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Student</TableCell>
            <TableCell>Roll No</TableCell>
            <TableCell>Class</TableCell>
            <TableCell>Section</TableCell>
            <TableCell>Academic Session</TableCell>
            <TableCell>Status</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {enrollments.map((enrollment) => (
            <TableRow key={enrollment._id}>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>
                  {enrollment.student?.name || "-"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {enrollment.student?.email || ""}
                </Typography>
              </TableCell>
              <TableCell>{enrollment.rollNumber || "-"}</TableCell>
              <TableCell>{enrollment.class?.className || enrollment.program?.name || "-"}</TableCell>
              <TableCell>{enrollment.section?.name || "-"}</TableCell>
              <TableCell>{getSessionLabel(enrollment.academicSession)}</TableCell>
              <TableCell>
                <Select
                  size="small"
                  value={enrollment.status}
                  onChange={(e) => onStatusChange(enrollment, e.target.value)}
                  disabled={isUpdatingStatus}
                  renderValue={(value) => <Chip size="small" color={STATUS_COLOR[value]} label={value} />}
                >
                  {STATUS_OPTIONS.map((status) => (
                    <MenuItem key={status} value={status}>
                      {status}
                    </MenuItem>
                  ))}
                </Select>
              </TableCell>
              <TableCell align="right">
                <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                  <Tooltip title="Edit admission details">
                    <IconButton size="small" onClick={() => onEdit(enrollment)}>
                      <EditOutlined fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Transfer class/section, or assign a section this student never had">
                    <IconButton size="small" onClick={() => onTransfer(enrollment)} disabled={enrollment.status !== "ACTIVE"}>
                      <SyncAlt fontSize="small" />
                    </IconButton>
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
    </TableContainer>
  );
}
