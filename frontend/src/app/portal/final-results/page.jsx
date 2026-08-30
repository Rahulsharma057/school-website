"use client";

import Link from "next/link";
import PortalGuard from "@/components/PortalGuard";

import {
  Avatar,
  Box,
  Button,
  Chip,
  Divider,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";

import {
  Download,
  EmojiEvents,
  WorkspacePremium,
  School,
  Person,
  CalendarMonth,
  Numbers,
  CheckCircle,
  Cancel,
  TrendingUp,
} from "@mui/icons-material";

import { useMyResults } from "@/hooks/useResult";
import { useMyFinalResults } from "@/hooks/useFinalResult";

/* =====================================================
   COLORS
===================================================== */

const COLORS = {
  primary: "#5B21B6",
  primaryDark: "#4C1D95",
  primaryDeep: "#2E1065",
  accent: "#7C3AED",

  bgPage: "#F6F7FB",
  surface: "#FFFFFF",
  surfaceSoft: "#FAF5FF",
  surfaceBlue: "#EFF6FF",

  border: "#E5E7EB",
  purpleBorder: "#E9D5FF",

  textDark: "#18181B",
  textSecondary: "#6B7280",
  textLight: "#9CA3AF",

  success: "#15803D",
  successBg: "#DCFCE7",

  danger: "#B91C1C",
  dangerBg: "#FEE2E2",

  warning: "#B45309",
  warningBg: "#FEF3C7",

  blue: "#1D4ED8",
  blueBg: "#DBEAFE",
};

/* =====================================================
   HELPERS
===================================================== */

function getExamResult(results, category) {
  return (
    results.find(
      (item) => item?.exam?.examCategory === category
    ) || null
  );
}

function getSubjectMark(examResult, subjectId) {
  if (!examResult?.marks) return null;

  return (
    examResult.marks.find(
      (item) =>
        String(item?.subject?._id || item?.subject) ===
        String(subjectId)
    ) || null
  );
}

function formatMarks(obtained, max) {
  return `${obtained ?? 0} / ${max ?? 0}`;
}

function getGradeColor(grade) {
  if (!grade) {
    return {
      color: COLORS.textSecondary,
      backgroundColor: "#F3F4F6",
    };
  }

  const normalized = String(grade).toUpperCase();

  if (["A+", "A", "A1"].includes(normalized)) {
    return {
      color: COLORS.success,
      backgroundColor: COLORS.successBg,
    };
  }

  if (["B+", "B"].includes(normalized)) {
    return {
      color: COLORS.blue,
      backgroundColor: COLORS.blueBg,
    };
  }

  if (["C+", "C"].includes(normalized)) {
    return {
      color: COLORS.warning,
      backgroundColor: COLORS.warningBg,
    };
  }

  return {
    color: COLORS.danger,
    backgroundColor: COLORS.dangerBg,
  };
}

/* =====================================================
   INFO ITEM
===================================================== */

function InfoItem({ icon, label, value }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        p: 1.5,
        minHeight: 70,
        borderRadius: 2.5,
        border: `1px solid ${COLORS.border}`,
        backgroundColor: "#fff",
        transition: "all .2s ease",

        "&:hover": {
          borderColor: COLORS.purpleBorder,
          backgroundColor: COLORS.surfaceSoft,
        },
      }}
    >
      <Box
        sx={{
          width: 38,
          height: 38,
          minWidth: 38,
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: COLORS.surfaceSoft,
          color: COLORS.primary,
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: 10.5,
            fontWeight: 800,
            color: COLORS.textSecondary,
            textTransform: "uppercase",
            letterSpacing: ".04em",
          }}
        >
          {label}
        </Typography>

        <Typography
          sx={{
            mt: 0.25,
            fontSize: 14,
            fontWeight: 800,
            color: COLORS.textDark,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {value || "—"}
        </Typography>
      </Box>
    </Box>
  );
}

/* =====================================================
   SUMMARY CARD
===================================================== */

function SummaryCard({
  icon,
  label,
  value,
  success = false,
  danger = false,
}) {
  let iconColor = COLORS.primary;
  let iconBg = COLORS.surfaceSoft;
  let valueColor = COLORS.primaryDeep;

  if (success) {
    iconColor = COLORS.success;
    iconBg = COLORS.successBg;
    valueColor = COLORS.success;
  }

  if (danger) {
    iconColor = COLORS.danger;
    iconBg = COLORS.dangerBg;
    valueColor = COLORS.danger;
  }

  return (
    <Box
      sx={{
        p: 2,
        borderRadius: 2.5,
        border: `1px solid ${COLORS.border}`,
        backgroundColor: "#fff",
        minHeight: 105,
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1.25}
      >
        <Box
          sx={{
            width: 38,
            height: 38,
            minWidth: 38,
            borderRadius: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: iconBg,
            color: iconColor,
          }}
        >
          {icon}
        </Box>

        <Box>
          <Typography
            sx={{
              fontSize: 11,
              fontWeight: 700,
              color: COLORS.textSecondary,
            }}
          >
            {label}
          </Typography>

          <Typography
            sx={{
              mt: 0.25,
              fontSize: 19,
              fontWeight: 900,
              color: valueColor,
              lineHeight: 1.2,
            }}
          >
            {value}
          </Typography>
        </Box>
      </Stack>
    </Box>
  );
}

/* =====================================================
   EXAM MARK CELL
===================================================== */

function ExamMarkCell({ mark }) {
  if (!mark) {
    return (
      <Typography
        sx={{
          fontSize: 13,
          color: COLORS.textLight,
          fontWeight: 600,
        }}
      >
        —
      </Typography>
    );
  }

  return (
    <Stack
      spacing={0.25}
      alignItems="center"
    >
      <Typography
        sx={{
          fontSize: 13,
          fontWeight: 800,
          color: COLORS.textDark,
        }}
      >
        {mark.marksObtained ?? 0}
      </Typography>

      <Typography
        sx={{
          fontSize: 10,
          color: COLORS.textSecondary,
        }}
      >
        Max {mark.maxMarks ?? 0}
      </Typography>
    </Stack>
  );
}

/* =====================================================
   WEIGHTAGE ITEM
===================================================== */

function WeightageItem({ label, value }) {
  return (
    <Box
      sx={{
        flex: 1,
        p: 1.5,
        borderRadius: 2,
        border: `1px solid ${COLORS.border}`,
        backgroundColor: "#fff",
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2}
      >
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 700,
            color: COLORS.textSecondary,
          }}
        >
          {label}
        </Typography>

        <Typography
          sx={{
            fontSize: 15,
            fontWeight: 900,
            color: COLORS.primary,
          }}
        >
          {value}
        </Typography>
      </Stack>
    </Box>
  );
}

/* =====================================================
   REPORT CARD
===================================================== */

function ReportCard({
  finalResult,
  halfYearly,
  annual,
}) {
  const subjects = finalResult?.subjects || [];

  const halfYearlyWeightage =
    finalResult?.sourceExams?.find(
      (exam) =>
        exam.examCategory === "HALF_YEARLY"
    )?.weightage ?? 50;

  const annualWeightage =
    finalResult?.sourceExams?.find(
      (exam) =>
        exam.examCategory === "ANNUAL"
    )?.weightage ?? 50;

  /* ===================================================
     STUDENT DETAILS
  =================================================== */

  const studentName =
    finalResult?.studentName ||
    finalResult?.student?.name ||
    finalResult?.student?.user?.name ||
    "Student";

  const fatherName =
    finalResult?.fatherName ||
    finalResult?.student?.fatherName ||
    finalResult?.student?.user?.fatherName ||
    "—";

  const rollNo =
    finalResult?.rollNo ??
    finalResult?.rollNumber ??
    finalResult?.student?.rollNo ??
    finalResult?.student?.rollNumber ??
    "—";

  const className =
    finalResult?.class?.className ||
    finalResult?.class?.name ||
    finalResult?.student?.class?.className ||
    finalResult?.student?.class?.name ||
    "—";

  const section =
    finalResult?.class?.section ||
    finalResult?.student?.class?.section ||
    "—";

  const classDisplay =
    className !== "—"
      ? `${className}${section !== "—" ? ` - ${section}` : ""}`
      : "—";

  const isPassed =
    finalResult?.status === "PASS";

  const isFailed =
    finalResult?.status === "FAIL";

  return (
    <Paper
      elevation={0}
      sx={{
        borderRadius: 4,
        overflow: "hidden",
        border: `1px solid ${COLORS.border}`,
        backgroundColor: "#fff",
        boxShadow:
          "0 8px 30px rgba(24,24,27,0.05)",
      }}
    >
      {/* =================================================
          HEADER
      ================================================= */}

      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          background: `linear-gradient(
            135deg,
            ${COLORS.primaryDeep} 0%,
            ${COLORS.primaryDark} 55%,
            ${COLORS.primary} 100%
          )`,
          color: "#fff",
          px: { xs: 2, sm: 3, md: 4 },
          py: { xs: 2.5, md: 3.25 },
        }}
      >
        {/* Decorative circles */}

        <Box
          sx={{
            position: "absolute",
            width: 180,
            height: 180,
            borderRadius: "50%",
            backgroundColor:
              "rgba(255,255,255,.05)",
            right: -70,
            top: -80,
          }}
        />

        <Box
          sx={{
            position: "absolute",
            width: 100,
            height: 100,
            borderRadius: "50%",
            backgroundColor:
              "rgba(255,255,255,.04)",
            right: 100,
            bottom: -60,
          }}
        />

        <Stack
          direction={{
            xs: "column",
            sm: "row",
          }}
          spacing={2}
          alignItems={{
            xs: "flex-start",
            sm: "center",
          }}
          justifyContent="space-between"
          sx={{ position: "relative" }}
        >
          <Stack
            direction="row"
            spacing={1.75}
            alignItems="center"
          >
            <Avatar
              sx={{
                width: 58,
                height: 58,
                backgroundColor:
                  "rgba(255,255,255,.13)",
                border:
                  "1px solid rgba(255,255,255,.18)",
              }}
            >
              <School />
            </Avatar>

            <Box>
              <Typography
                sx={{
                  fontSize: {
                    xs: 17,
                    sm: 21,
                  },
                  fontWeight: 900,
                  letterSpacing: ".02em",
                }}
              >
                ANNUAL FINAL REPORT CARD
              </Typography>

              <Typography
                sx={{
                  mt: 0.4,
                  fontSize: 12.5,
                  color:
                    "rgba(255,255,255,.72)",
                }}
              >
                Academic Session{" "}
                <Box
                  component="span"
                  sx={{
                    color: "#fff",
                    fontWeight: 800,
                  }}
                >
                  {finalResult?.academicYear ||
                    "—"}
                </Box>
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
          >
          {/*   <Chip
              icon={
                isPassed ? (
                  <CheckCircle />
                ) : isFailed ? (
                  <Cancel />
                ) : (
                  <WorkspacePremium />
                )
              }
              label={
                finalResult?.status ||
                "PUBLISHED"
              }
              sx={{
                height: 34,
                fontWeight: 900,
                color: "#fff",
                backgroundColor: isPassed
                  ? "rgba(34,197,94,.18)"
                  : isFailed
                  ? "rgba(239,68,68,.18)"
                  : "rgba(255,255,255,.12)",
                border:
                  "1px solid rgba(255,255,255,.15)",
                "& .MuiChip-icon": {
                  color: "#fff",
                },
              }}
            /> */}

            <Button
              component={Link}
              href="/portal/final-results/pdf"
              variant="contained"
              startIcon={<Download />}
              sx={{
                minHeight: 34,
                borderRadius: 2,
                px: 1.75,
                backgroundColor: "#fff",
                color: COLORS.primaryDark,
                fontWeight: 800,
                boxShadow: "none",

                "&:hover": {
                  backgroundColor: "#F5F3FF",
                  boxShadow: "none",
                },
              }}
            >
             Download PDF
            </Button>
          </Stack>
        </Stack>
      </Box>

      {/* =================================================
          STUDENT INFORMATION
      ================================================= */}

      <Box
        sx={{
          px: { xs: 2, sm: 3, md: 4 },
          py: 2.5,
        }}
      >
        <Typography
          sx={{
            mb: 1.5,
            fontSize: 12,
            fontWeight: 900,
            color: COLORS.textSecondary,
            textTransform: "uppercase",
            letterSpacing: ".06em",
          }}
        >
          Student Information
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              lg: "repeat(4, 1fr)",
            },
            gap: 1.25,
          }}
        >
          <InfoItem
            icon={<Person fontSize="small" />}
            label="Student Name"
            value={studentName}
          />

          <InfoItem
            icon={<Person fontSize="small" />}
            label="Father Name"
            value={fatherName}
          />

          <InfoItem
            icon={<School fontSize="small" />}
            label="Class / Section"
            value={classDisplay}
          />

          <InfoItem
            icon={<Numbers fontSize="small" />}
            label="Roll Number"
            value={rollNo}
          />
        </Box>
      </Box>

      <Divider />

      {/* =================================================
          MARKS SECTION
      ================================================= */}

      <Box
        sx={{
          px: { xs: 2, sm: 3, md: 4 },
          pt: 2.5,
          pb: 1.5,
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
        >
          <Box>
            <Typography
              sx={{
                fontSize: 16,
                fontWeight: 900,
                color: COLORS.textDark,
              }}
            >
              Subject-wise Performance
            </Typography>

            <Typography
              sx={{
                mt: 0.25,
                fontSize: 12,
                color: COLORS.textSecondary,
              }}
            >
              Examination marks and final assessment
            </Typography>
          </Box>

          <Chip
            size="small"
            icon={<TrendingUp />}
            label={`${subjects.length} Subjects`}
            sx={{
              fontWeight: 800,
              color: COLORS.primary,
              backgroundColor:
                COLORS.surfaceSoft,
              "& .MuiChip-icon": {
                color: COLORS.primary,
              },
            }}
          />
        </Stack>
      </Box>

      <TableContainer
        sx={{
          overflowX: "auto",
          px: { xs: 1, sm: 2, md: 3 },
          pb: 1.5,
        }}
      >
        <Table
          sx={{
            minWidth: 760,
            borderCollapse: "separate",
            borderSpacing: 0,
          }}
        >
          <TableHead>
            <TableRow>
              <TableCell
                sx={{
                  ...headCellSx,
                  borderBottom:
                    `1px solid ${COLORS.border}`,
                  borderTop:
                    `1px solid ${COLORS.border}`,
                  borderLeft:
                    `1px solid ${COLORS.border}`,
                  borderTopLeftRadius: 10,
                  minWidth: 180,
                }}
              >
                SUBJECT
              </TableCell>

              <TableCell
                align="center"
                sx={{
                  ...headCellSx,
                  backgroundColor:
                    "#F8FAFC",
                  borderTop:
                    `1px solid ${COLORS.border}`,
                  borderBottom:
                    `1px solid ${COLORS.border}`,
                }}
              >
                HALF YEARLY

                <Typography
                  sx={{
                    display: "block",
                    mt: 0.25,
                    fontSize: 9.5,
                    color: COLORS.textMuted,
                    fontWeight: 600,
                  }}
                >
                  OBTAINED / MAX
                </Typography>
              </TableCell>

              <TableCell
                align="center"
                sx={{
                  ...headCellSx,
                  backgroundColor:
                    "#F8FAFC",
                  borderTop:
                    `1px solid ${COLORS.border}`,
                  borderBottom:
                    `1px solid ${COLORS.border}`,
                }}
              >
                ANNUAL

                <Typography
                  sx={{
                    display: "block",
                    mt: 0.25,
                    fontSize: 9.5,
                    color: COLORS.textMuted,
                    fontWeight: 600,
                  }}
                >
                  OBTAINED / MAX
                </Typography>
              </TableCell>

              <TableCell
                align="center"
                sx={{
                  ...headCellSx,
                  backgroundColor:
                    COLORS.surfaceSoft,
                  color: COLORS.primaryDark,
                  borderTop:
                    `1px solid ${COLORS.purpleBorder}`,
                  borderBottom:
                    `1px solid ${COLORS.purpleBorder}`,
                }}
              >
                FINAL TOTAL

                <Typography
                  sx={{
                    display: "block",
                    mt: 0.25,
                    fontSize: 9.5,
                    color: COLORS.textMuted,
                    fontWeight: 600,
                  }}
                >
                  OBTAINED / MAX
                </Typography>
              </TableCell>

              <TableCell
                align="center"
                sx={{
                  ...headCellSx,
                  borderTop:
                    `1px solid ${COLORS.border}`,
                  borderBottom:
                    `1px solid ${COLORS.border}`,
                  borderRight:
                    `1px solid ${COLORS.border}`,
                  borderTopRightRadius: 10,
                  minWidth: 90,
                }}
              >
                GRADE
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {subjects.map((subject, index) => {
              const subjectId =
                subject?.subject;

              const halfMark =
                getSubjectMark(
                  halfYearly,
                  subjectId
                );

              const annualMark =
                getSubjectMark(
                  annual,
                  subjectId
                );

              const gradeStyle =
                getGradeColor(
                  subject?.grade
                );

              return (
                <TableRow
                  key={
                    subjectId || index
                  }
                  sx={{
                    "&:hover": {
                      backgroundColor:
                        "#FAFAFA",
                    },
                  }}
                >
                  <TableCell
                    sx={{
                      py: 1.75,
                      borderBottom:
                        `1px solid ${COLORS.border}`,
                      fontWeight: 800,
                      color: COLORS.textDark,
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      alignItems="center"
                    >
                      <Box
                        sx={{
                          width: 30,
                          height: 30,
                          borderRadius: 1.5,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor:
                            COLORS.surfaceSoft,
                          color:
                            COLORS.primary,
                          fontSize: 12,
                          fontWeight: 900,
                        }}
                      >
                        {index + 1}
                      </Box>

                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 800,
                        }}
                      >
                        {subject?.subjectName ||
                          subject
                            ?.subjectDetails
                            ?.name ||
                          "—"}
                      </Typography>
                    </Stack>
                  </TableCell>

                  <TableCell
                    align="center"
                    sx={{
                      py: 1.75,
                      borderBottom:
                        `1px solid ${COLORS.border}`,
                    }}
                  >
                    <ExamMarkCell
                      mark={halfMark}
                    />
                  </TableCell>

                  <TableCell
                    align="center"
                    sx={{
                      py: 1.75,
                      borderBottom:
                        `1px solid ${COLORS.border}`,
                    }}
                  >
                    <ExamMarkCell
                      mark={annualMark}
                    />
                  </TableCell>

                  <TableCell
                    align="center"
                    sx={{
                      py: 1.75,
                      backgroundColor:
                        "#FCFAFF",
                      borderBottom:
                        `1px solid ${COLORS.purpleBorder}`,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: 14,
                        fontWeight: 900,
                        color:
                          COLORS.primaryDeep,
                      }}
                    >
                      {formatMarks(
                        subject?.marksObtained,
                        subject?.maxMarks
                      )}
                    </Typography>
                  </TableCell>

                  <TableCell
                    align="center"
                    sx={{
                      py: 1.75,
                      borderBottom:
                        `1px solid ${COLORS.border}`,
                    }}
                  >
                    <Chip
                      size="small"
                      label={
                        subject?.grade || "-"
                      }
                      sx={{
                        minWidth: 48,
                        fontWeight: 900,
                        color:
                          gradeStyle.color,
                        backgroundColor:
                          gradeStyle.backgroundColor,
                      }}
                    />
                  </TableCell>
                </TableRow>
              );
            })}

            {/* TOTAL */}

            <TableRow
              sx={{
                backgroundColor:
                  COLORS.surfaceSoft,
              }}
            >
              <TableCell
                sx={{
                  py: 1.75,
                  fontWeight: 900,
                  color: COLORS.textDark,
                  borderBottom: "none",
                }}
              >
                TOTAL
              </TableCell>

              <TableCell
                align="center"
                sx={{
                  fontWeight: 900,
                  borderBottom: "none",
                }}
              >
                {formatMarks(
                  halfYearly?.totalObtained,
                  halfYearly?.totalMax
                )}
              </TableCell>

              <TableCell
                align="center"
                sx={{
                  fontWeight: 900,
                  borderBottom: "none",
                }}
              >
                {formatMarks(
                  annual?.totalObtained,
                  annual?.totalMax
                )}
              </TableCell>

              <TableCell
                align="center"
                sx={{
                  fontWeight: 900,
                  color: COLORS.primary,
                  backgroundColor:
                    "#F3E8FF",
                  borderBottom: "none",
                }}
              >
                {formatMarks(
                  finalResult?.totalObtained,
                  finalResult?.totalMax
                )}
              </TableCell>

              <TableCell
                sx={{
                  borderBottom: "none",
                }}
              />
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>

      <Divider />

      {/* =================================================
          RESULT SUMMARY
      ================================================= */}

      <Box
        sx={{
          p: { xs: 2, sm: 3, md: 4 },
          backgroundColor:
            "#FCFBFE",
        }}
      >
        <Typography
          sx={{
            mb: 1.5,
            fontSize: 12,
            fontWeight: 900,
            color: COLORS.textSecondary,
            textTransform: "uppercase",
            letterSpacing: ".06em",
          }}
        >
          Final Result Summary
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              sm: "repeat(2, 1fr)",
              lg: "repeat(4, 1fr)",
            },
            gap: 1.25,
          }}
        >
          <SummaryCard
            icon={<TrendingUp fontSize="small" />}
            label="Final Percentage"
            value={`${finalResult?.percentage ?? 0}%`}
          />

          <SummaryCard
            icon={
              <WorkspacePremium fontSize="small" />
            }
            label="Overall Grade"
            value={
              finalResult?.overallGrade ||
              "-"
            }
          />

          <SummaryCard
            icon={
              isPassed ? (
                <CheckCircle fontSize="small" />
              ) : (
                <Cancel fontSize="small" />
              )
            }
            label="Result Status"
            value={
              finalResult?.status || "-"
            }
            success={isPassed}
            danger={isFailed}
          />

          <SummaryCard
            icon={<EmojiEvents fontSize="small" />}
            label="Final Marks"
            value={`${finalResult?.totalObtained ?? 0}/${finalResult?.totalMax ?? 0}`}
          />
        </Box>

        {/* =================================================
            WEIGHTAGE
        ================================================= */}

        <Box sx={{ mt: 2.5 }}>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ mb: 1.25 }}
          >
            <CalendarMonth
              sx={{
                fontSize: 18,
                color: COLORS.primary,
              }}
            />

            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 900,
                color: COLORS.textSecondary,
                textTransform: "uppercase",
                letterSpacing: ".05em",
              }}
            >
              Examination Weightage
            </Typography>
          </Stack>

          <Stack
            direction={{
              xs: "column",
              sm: "row",
            }}
            spacing={1.25}
          >
            <WeightageItem
              label="Half Yearly"
              value={`${halfYearlyWeightage}%`}
            />

            <WeightageItem
              label="Annual"
              value={`${annualWeightage}%`}
            />

            <WeightageItem
              label="Total Weightage"
              value={`${Number(
                halfYearlyWeightage
              ) + Number(annualWeightage)}%`}
            />
          </Stack>
        </Box>
      </Box>
    </Paper>
  );
}

/* =====================================================
   LOADING STATE
===================================================== */

function ResultsLoading() {
  return (
    <Stack spacing={2}>
      <Skeleton
        variant="rounded"
        height={120}
        animation="wave"
      />

      <Skeleton
        variant="rounded"
        height={75}
        animation="wave"
      />

      <Skeleton
        variant="rounded"
        height={500}
        animation="wave"
      />
    </Stack>
  );
}

/* =====================================================
   ERROR STATE
===================================================== */

function ResultsError() {
  return (
    <Paper
      elevation={0}
      sx={{
        border: `1px solid ${COLORS.border}`,
        borderRadius: 4,
        p: { xs: 4, sm: 6 },
        textAlign: "center",
        backgroundColor: "#fff",
      }}
    >
      <Avatar
        sx={{
          mx: "auto",
          mb: 1.5,
          width: 56,
          height: 56,
          bgcolor: COLORS.dangerBg,
          color: COLORS.danger,
        }}
      >
        <EmojiEvents />
      </Avatar>

      <Typography
        sx={{
          fontWeight: 900,
          fontSize: 18,
          color: COLORS.textDark,
        }}
      >
        Unable to load final results
      </Typography>

      <Typography
        sx={{
          mt: 0.75,
          fontSize: 13,
          color: COLORS.textSecondary,
        }}
      >
        Something went wrong while loading
        your results. Please try again later.
      </Typography>
    </Paper>
  );
}

/* =====================================================
   EMPTY STATE
===================================================== */

function ResultsEmpty() {
  return (
    <Paper
      elevation={0}
      sx={{
        border: `1px solid ${COLORS.border}`,
        borderRadius: 4,
        textAlign: "center",
        py: { xs: 6, sm: 8 },
        px: 2,
        backgroundColor: "#fff",
      }}
    >
      <Avatar
        sx={{
          mx: "auto",
          mb: 1.75,
          width: 62,
          height: 62,
          bgcolor: COLORS.surfaceSoft,
          color: COLORS.primary,
        }}
      >
        <EmojiEvents />
      </Avatar>

      <Typography
        sx={{
          fontWeight: 900,
          fontSize: 18,
          color: COLORS.textDark,
        }}
      >
        No Final Results Published
      </Typography>

      <Typography
        sx={{
          mt: 0.75,
          maxWidth: 450,
          mx: "auto",
          fontSize: 13,
          lineHeight: 1.6,
          color: COLORS.textSecondary,
        }}
      >
        Your annual final report card will
        appear here once your result has
        been published by the school.
      </Typography>
    </Paper>
  );
}

/* =====================================================
   MAIN CONTENT
===================================================== */

function ResultsContent() {
  const {
    data: examResults = [],
    isLoading: examLoading,
    isError: examError,
  } = useMyResults();

  const {
    data: finalResults = [],
    isLoading: finalLoading,
    isError: finalError,
  } = useMyFinalResults();

  const isLoading =
    examLoading || finalLoading;

  if (isLoading) {
    return <ResultsLoading />;
  }

  if (examError || finalError) {
    return <ResultsError />;
  }

  if (
    !Array.isArray(finalResults) ||
    finalResults.length === 0
  ) {
    return <ResultsEmpty />;
  }

  return (
    <Stack spacing={3}>
      {finalResults.map(
        (finalResult, index) => {
          const halfYearly =
            getExamResult(
              examResults,
              "HALF_YEARLY"
            );

          const annual =
            getExamResult(
              examResults,
              "ANNUAL"
            );

          return (
            <ReportCard
              key={
                finalResult?._id ||
                `final-result-${index}`
              }
              finalResult={finalResult}
              halfYearly={halfYearly}
              annual={annual}
            />
          );
        }
      )}
    </Stack>
  );
}

/* =====================================================
   PAGE
===================================================== */

export default function FinalResultsPage() {
  return (
    <PortalGuard
      allowedRoles={["STUDENT"]}
    >
      <Box
        sx={{
          minHeight: "100vh",
          backgroundColor: COLORS.bgPage,
          px: {
            xs: 1,
            sm: 2,
            md: 3,
          },
          py: {
            xs: 2,
            md: 3,
          },
        }}
      >
        <Box
          sx={{
            maxWidth: 1180,
            mx: "auto",
          }}
        >
          {/* =================================================
              PAGE HEADER
          ================================================= */}

          {/* <Paper
            elevation={0}
            sx={{
              mb: 2.5,
              p: {
                xs: 2,
                sm: 2.5,
              },
              borderRadius: 3,
              border: `1px solid ${COLORS.border}`,
              backgroundColor: "#fff",
            }}
          >
            <Stack
              direction={{
                xs: "column",
                sm: "row",
              }}
              spacing={1.5}
              alignItems={{
                xs: "flex-start",
                sm: "center",
              }}
              justifyContent="space-between"
            >
              <Stack
                direction="row"
                spacing={1.25}
                alignItems="center"
              >
                <Avatar
                  sx={{
                    width: 44,
                    height: 44,
                    borderRadius: 2.5,
                    backgroundColor:
                      COLORS.surfaceSoft,
                    color: COLORS.primary,
                  }}
                >
                  <WorkspacePremium />
                </Avatar>

                <Box>
                  <Typography
                    sx={{
                      fontSize: {
                        xs: 19,
                        sm: 22,
                      },
                      fontWeight: 900,
                      color: COLORS.textDark,
                      lineHeight: 1.2,
                    }}
                  >
                    My Final Results
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.35,
                      fontSize: 12.5,
                      color:
                        COLORS.textSecondary,
                    }}
                  >
                    View your published annual
                    final report card
                  </Typography>
                </Box>
              </Stack>

              <Button
                component={Link}
                href="/portal/final-results/pdf"
                variant="contained"
                startIcon={<Download />}
                sx={{
                  borderRadius: 2,
                  px: 2,
                  minHeight: 38,
                  backgroundColor:
                    COLORS.primary,
                  fontWeight: 800,
                  boxShadow: "none",

                  "&:hover": {
                    backgroundColor:
                      COLORS.primaryDark,
                    boxShadow: "none",
                  },
                }}
              >
                Download PDF
              </Button>
            </Stack>
          </Paper>
 */}
          <ResultsContent />
        </Box>
      </Box>
    </PortalGuard>
  );
}

/* =====================================================
   TABLE STYLES
===================================================== */

const headCellSx = {
  fontWeight: 900,
  fontSize: 11,
  color: COLORS.textDark,
  whiteSpace: "nowrap",
  py: 1.5,
};