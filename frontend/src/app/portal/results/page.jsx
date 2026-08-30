"use client";

import { useState } from "react";

import PortalGuard from "@/components/PortalGuard";

import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  Paper,
  Skeleton,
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

import { Download, EmojiEvents } from "@mui/icons-material";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

import { useMyResults } from "@/hooks/useResult";

/* =====================================================
   COLLEGE INFORMATION
===================================================== */

const COLLEGE_NAME = "Smt Sheela Gautam Inter College";

const COLLEGE_ADDRESS = "Aligarh, Uttar Pradesh";

/* =====================================================
   COLORS
===================================================== */

const COLORS = {
  primary: "#5B21B6",
  primaryDark: "#4C1D95",
  primaryDeep: "#3B0764",

  border: "#E5E7EB",
  borderLight: "#F1F5F9",

  pageBg: "#F8F9FC",
  light: "#F8FAFC",

  text: "#111827",
  muted: "#6B7280",

  success: "#166534",
  successBg: "#DCFCE7",

  danger: "#B91C1C",
  dangerBg: "#FEE2E2",

  warning: "#92400E",
  warningBg: "#FEF3C7",
};

/* =====================================================
   PDF HELPERS
===================================================== */

const getSubjectNameFor = (subject) => {
  if (!subject) return "Subject";

  if (typeof subject === "object") {
    return subject.name || subject.code || "Subject";
  }

  return String(subject);
};

const getComponentNameFor = (component) => {
  if (!component) return "Component";

  if (typeof component === "object") {
    return component.name || component.code || "Component";
  }

  return String(component);
};

/* =====================================================
   PDF SCHOOL HEADER
===================================================== */

const drawSchoolHeader = (pdf, pageWidth, y = 14) => {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(15);
  pdf.setTextColor(59, 7, 100);

  pdf.text(COLLEGE_NAME, pageWidth / 2, y, {
    align: "center",
  });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(107, 114, 128);

  pdf.text(COLLEGE_ADDRESS, pageWidth / 2, y + 5, {
    align: "center",
  });

  pdf.setDrawColor(91, 33, 182);
  pdf.setLineWidth(0.4);

  pdf.line(14, y + 8, pageWidth - 14, y + 8);

  return y + 13;
};

/* =====================================================
   PDF EXAM HEADER
===================================================== */

const drawExamHeader = (pdf, pageWidth, result, y) => {
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(13);
  pdf.setTextColor(17, 24, 39);

  pdf.text(result.exam?.examName || "Exam", 14, y);

  const status = String(result.status || "").toUpperCase();

  const [sr, sg, sb] =
    status === "PASS"
      ? [22, 101, 52]
      : [185, 28, 28];

  pdf.setFontSize(10.5);
  pdf.setTextColor(sr, sg, sb);

  pdf.text(status || "-", pageWidth - 14, y, {
    align: "right",
  });

  const classLine = result.class?.className
    ? `${result.class.className}${
        result.class.section
          ? ` - ${result.class.section}`
          : ""
      }`
    : "";

  if (classLine) {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(107, 114, 128);

    pdf.text(classLine, 14, y + 5.5);
  }

  return y + (classLine ? 11 : 8);
};

/* =====================================================
   PDF EXAM ROWS
===================================================== */

const buildExamRows = (result) => {
  const rows = [];

  (result.marks || []).forEach((subjectMark) => {
    const subjStatus = String(
      subjectMark.status || ""
    ).toUpperCase();

    const [sr, sg, sb] =
      subjStatus === "PASS"
        ? [22, 101, 52]
        : [185, 28, 28];

    const subjFill =
      subjStatus === "PASS"
        ? [220, 252, 231]
        : [254, 226, 226];

    rows.push([
      {
        content: getSubjectNameFor(subjectMark.subject),
        styles: {
          fontStyle: "bold",
          fillColor: [237, 233, 254],
        },
      },
      {
        content: subjectMark.marksObtained,
        styles: {
          fillColor: [237, 233, 254],
          fontStyle: "bold",
        },
      },
      {
        content: subjectMark.maxMarks,
        styles: {
          fillColor: [237, 233, 254],
          fontStyle: "bold",
        },
      },
      {
        content: `${subjectMark.percentage}%`,
        styles: {
          fillColor: [237, 233, 254],
          fontStyle: "bold",
        },
      },
      {
        content: subjStatus || "-",
        styles: {
          fillColor: subjFill,
          fontStyle: "bold",
          textColor: [sr, sg, sb],
        },
      },
    ]);

    (subjectMark.components || []).forEach((comp) => {
      rows.push([
        {
          content: `      ${getComponentNameFor(
            comp.component
          )}`,
          styles: {
            textColor: [110, 110, 110],
            fontSize: 8.5,
          },
        },
        {
          content: comp.marksObtained,
          styles: {
            textColor: [110, 110, 110],
            fontSize: 8.5,
          },
        },
        {
          content: comp.maxMarks,
          styles: {
            textColor: [110, 110, 110],
            fontSize: 8.5,
          },
        },
        {
          content: "",
        },
        {
          content: "",
        },
      ]);
    });
  });

  return rows;
};

/* =====================================================
   PDF FOOTER
===================================================== */

const buildExamFoot = (result) => {
  const status = String(result.status || "").toUpperCase();

  const [sr, sg, sb] =
    status === "PASS"
      ? [22, 101, 52]
      : [185, 28, 28];

  const fill =
    status === "PASS"
      ? [220, 252, 231]
      : [254, 226, 226];

  return [
    [
      {
        content: "Total",
        styles: {
          fontStyle: "bold",
          fillColor: [243, 244, 246],
        },
      },
      {
        content: result.totalObtained,
        styles: {
          fontStyle: "bold",
          fillColor: [243, 244, 246],
        },
      },
      {
        content: result.totalMax,
        styles: {
          fontStyle: "bold",
          fillColor: [243, 244, 246],
        },
      },
      {
        content: `${result.percentage}%`,
        styles: {
          fontStyle: "bold",
          fillColor: [243, 244, 246],
        },
      },
      {
        content: status || "-",
        styles: {
          fontStyle: "bold",
          fillColor: fill,
          textColor: [sr, sg, sb],
        },
      },
    ],
  ];
};

/* =====================================================
   PDF EXAM SECTION
===================================================== */

const drawExamSection = (pdf, pageWidth, result, y) => {
  const titleEndY = drawExamHeader(
    pdf,
    pageWidth,
    result,
    y
  );

  autoTable(pdf, {
    startY: titleEndY,

    margin: {
      left: 14,
      right: 14,
    },

    head: [
      [
        "Subject / Component",
        "Marks Obtained",
        "Max Marks",
        "%",
        "Status",
      ],
    ],

    body: buildExamRows(result),

    foot: buildExamFoot(result),

    theme: "grid",

    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: 2,
      lineColor: [209, 213, 219],
      lineWidth: 0.15,
      valign: "middle",
      textColor: [17, 24, 39],
    },

    headStyles: {
      fillColor: [91, 33, 182],
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },

    footStyles: {
      fontStyle: "bold",
    },

    columnStyles: {
      0: {
        halign: "left",
        cellWidth: "auto",
      },

      1: {
        halign: "center",
        cellWidth: 30,
      },

      2: {
        halign: "center",
        cellWidth: 26,
      },

      3: {
        halign: "center",
        cellWidth: 22,
      },

      4: {
        halign: "center",
        cellWidth: 26,
      },
    },
  });

  return pdf.lastAutoTable.finalY + 4;
};

/* =====================================================
   PDF FILE NAME
===================================================== */

const buildFileNameFor = (result, suffix = "") =>
  `my-result-${(
    result?.exam?.examName || "exam"
  )
    .toLowerCase()
    .replace(/\s+/g, "-")}${suffix}.pdf`;

/* =====================================================
   RESULT STATUS HELPERS
===================================================== */

const getStatusStyles = (status) => {
  const normalized = String(status || "").toUpperCase();

  if (normalized === "PASS") {
    return {
      color: COLORS.success,
      backgroundColor: COLORS.successBg,
    };
  }

  if (normalized === "FAIL") {
    return {
      color: COLORS.danger,
      backgroundColor: COLORS.dangerBg,
    };
  }

  return {
    color: COLORS.warning,
    backgroundColor: COLORS.warningBg,
  };
};

/* =====================================================
   RESULTS CONTENT
===================================================== */

function ResultsContent() {
  const {
    data: results = [],
    isLoading,
  } = useMyResults();

  const [downloadingId, setDownloadingId] =
    useState(null);

  const [isDownloadingAll, setIsDownloadingAll] =
    useState(false);

  /* ===================================================
     DOWNLOAD ONE
  =================================================== */

  const handleDownloadOne = (result) => {
    setDownloadingId(result._id);

    try {
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth =
        pdf.internal.pageSize.getWidth();

      const y = drawSchoolHeader(
        pdf,
        pageWidth
      );

      drawExamSection(
        pdf,
        pageWidth,
        result,
        y
      );

      pdf.save(
        buildFileNameFor(result)
      );
    } catch (err) {
      console.error(
        "PDF generation failed:",
        err
      );

      alert(
        "PDF banane mein dikkat aa gayi."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  /* ===================================================
     DOWNLOAD ALL
  =================================================== */

  const handleDownloadAll = () => {
    if (!results.length) return;

    setIsDownloadingAll(true);

    try {
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const pageWidth =
        pdf.internal.pageSize.getWidth();

      const pageHeight =
        pdf.internal.pageSize.getHeight();

      let y = drawSchoolHeader(
        pdf,
        pageWidth
      );

      results.forEach((result, index) => {
        const rowCount =
          (result.marks || []).reduce(
            (sum, sm) =>
              sum +
              1 +
              (sm.components?.length || 0),
            0
          ) + 1;

        const estimatedHeight =
          11 +
          rowCount * 7 +
          10;

        if (
          index > 0 &&
          y + estimatedHeight >
            pageHeight - 14
        ) {
          pdf.addPage();

          y = drawSchoolHeader(
            pdf,
            pageWidth
          );
        }

        y = drawExamSection(
          pdf,
          pageWidth,
          result,
          y
        );
      });

      pdf.save(
        buildFileNameFor(
          results[0],
          "-all"
        )
      );
    } catch (err) {
      console.error(
        "PDF generation failed:",
        err
      );

      alert(
        "PDF banane mein dikkat aa gayi."
      );
    } finally {
      setIsDownloadingAll(false);
    }
  };

  /* ===================================================
     LOADING
  =================================================== */

  if (isLoading) {
    return (
      <Stack spacing={2}>
        <Skeleton
          variant="rounded"
          height={110}
        />

        <Skeleton
          variant="rounded"
          height={250}
        />

        <Skeleton
          variant="rounded"
          height={250}
        />
      </Stack>
    );
  }

  /* ===================================================
     EMPTY
  =================================================== */

  if (results.length === 0) {
    return (
      <Paper
        elevation={0}
        sx={{
          ...cardSx,
          textAlign: "center",
          py: 6,
          px: 2,
        }}
      >
        <Avatar
          sx={{
            mx: "auto",
            mb: 1.5,
            width: 48,
            height: 48,
            bgcolor: "#F3E8FF",
            color: COLORS.primary,
          }}
        >
          <EmojiEvents fontSize="small" />
        </Avatar>

        <Typography
          fontWeight={900}
          sx={{
            color: COLORS.text,
          }}
        >
          No results published yet
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: COLORS.muted,
            mt: 0.5,
          }}
        >
          Check back once your teacher
          publishes exam results.
        </Typography>
      </Paper>
    );
  }

  /* ===================================================
     RESULTS
  =================================================== */

  return (
    <Stack spacing={2}>
      {/* DOWNLOAD ALL */}

      {results.length > 1 && (
        <Box
          sx={{
            display: "flex",
            justifyContent: "flex-end",
          }}
        >
          <Button
            size="small"
            variant="outlined"
            startIcon={
              isDownloadingAll ? (
                <CircularProgress size={16} />
              ) : (
                <Download />
              )
            }
            onClick={handleDownloadAll}
            disabled={isDownloadingAll}
            sx={{
              color: COLORS.primary,
              borderColor: "#DDD6FE",
              backgroundColor: "#fff",
              textTransform: "none",
              fontWeight: 700,
              borderRadius: 1.5,
              px: 1.5,

              "&:hover": {
                borderColor: "#C4B5FD",
                backgroundColor: "#FAF5FF",
              },
            }}
          >
            {isDownloadingAll
              ? "Preparing..."
              : "Download All"}
          </Button>
        </Box>
      )}

      {results.map((result) => {
        const statusStyles =
          getStatusStyles(
            result.status
          );

        return (
          <Paper
            key={result._id}
            elevation={0}
            sx={cardSx}
          >
            {/* =========================================
                EXAM HEADER
            ========================================= */}

            <Box
              sx={{
                px: {
                  xs: 1.5,
                  sm: 2,
                },

                py: 1.5,

                backgroundColor: "#fff",

                borderBottom:
                  `1px solid ${COLORS.border}`,
              }}
            >
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                justifyContent="space-between"
              >
                <Box
                  sx={{
                    minWidth: 0,
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: {
                        xs: 15,
                        sm: 16,
                      },
                      fontWeight: 900,
                      color: COLORS.text,
                      lineHeight: 1.3,
                    }}
                  >
                    {result.exam?.examName ||
                      "Exam"}
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.35,
                      fontSize: 11.5,
                      color: COLORS.muted,
                    }}
                  >
                    {result.class?.className
                      ? `${result.class.className}${
                          result.class.section
                            ? ` - ${result.class.section}`
                            : ""
                        }`
                      : "Result"}
                  </Typography>
                </Box>

                <Stack
                  direction="row"
                  spacing={0.8}
                  alignItems="center"
                  flexShrink={0}
                >
                  <Chip
                    size="small"
                    label={
                      result.status || "-"
                    }
                    sx={{
                      height: 25,
                      fontSize: 11,
                      fontWeight: 800,
                      color:
                        statusStyles.color,
                      backgroundColor:
                        statusStyles.backgroundColor,
                    }}
                  />

                  <Tooltip title="Download result PDF">
                    <span>
                      <IconButton
                        size="small"
                        onClick={() =>
                          handleDownloadOne(
                            result
                          )
                        }
                        disabled={
                          downloadingId ===
                          result._id
                        }
                        sx={{
                          width: 30,
                          height: 30,
                          color:
                            COLORS.primary,
                          backgroundColor:
                            "#F3E8FF",

                          "&:hover": {
                            backgroundColor:
                              "#EDE9FE",
                          },
                        }}
                      >
                        {downloadingId ===
                        result._id ? (
                          <CircularProgress
                            size={15}
                            color="inherit"
                          />
                        ) : (
                          <Download
                            sx={{
                              fontSize: 17,
                            }}
                          />
                        )}
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              </Stack>
            </Box>

            {/* =========================================
                SUBJECTS
            ========================================= */}

            {result.marks.map(
              (subjectMark, index) => {
                const subjectStatusStyles =
                  getStatusStyles(
                    subjectMark.status
                  );

                return (
                  <Box
                    key={index}
                    sx={{
                      borderBottom:
                        `1px solid ${COLORS.borderLight}`,
                    }}
                  >
                    {/* SUBJECT */}

                    <Box
                      sx={{
                        px: {
                          xs: 1.5,
                          sm: 2,
                        },

                        py: 1.3,

                        display: "flex",

                        alignItems:
                          "center",

                        justifyContent:
                          "space-between",

                        gap: 1.5,

                        flexWrap: "wrap",

                        backgroundColor:
                          "#fff",
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 800,
                          color:
                            COLORS.text,
                        }}
                      >
                        {typeof subjectMark.subject ===
                        "object"
                          ? subjectMark
                              .subject
                              ?.name ||
                            "Subject"
                          : subjectMark.subject ||
                            "Subject"}
                      </Typography>

                      <Stack
                        direction="row"
                        spacing={1}
                        alignItems="center"
                      >
                        <Typography
                          sx={{
                            fontSize: 12,
                            color:
                              COLORS.text,
                            fontWeight: 700,
                            whiteSpace:
                              "nowrap",
                          }}
                        >
                          {subjectMark.marksObtained ??
                            0}
                          /
                          {subjectMark.maxMarks ??
                            0}
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: 11.5,
                            color:
                              COLORS.muted,
                            fontWeight: 600,
                          }}
                        >
                          (
                          {subjectMark.percentage ??
                            0}
                          %)
                        </Typography>

                        <Chip
                          size="small"
                          label={
                            subjectMark.status ||
                            "-"
                          }
                          sx={{
                            height: 23,
                            fontSize: 10.5,
                            fontWeight: 800,
                            color:
                              subjectStatusStyles.color,
                            backgroundColor:
                              subjectStatusStyles.backgroundColor,
                          }}
                        />
                      </Stack>
                    </Box>

                    {/* COMPONENTS */}

                    {subjectMark.components
                      ?.length > 0 && (
                      <TableContainer
                        sx={{
                          px: {
                            xs: 1,
                            sm: 1.5,
                          },
                          pb: 1.25,
                        }}
                      >
                        <Table
                          size="small"
                          sx={{
                            border:
                              `1px solid ${COLORS.border}`,
                            borderRadius:
                              1.5,
                            overflow:
                              "hidden",
                          }}
                        >
                          <TableHead>
                            <TableRow
                              sx={{
                                backgroundColor:
                                  "#F8FAFC",
                              }}
                            >
                              <TableCell
                                sx={
                                  headCell
                                }
                              >
                                Component
                              </TableCell>

                              <TableCell
                                align="center"
                                sx={
                                  headCell
                                }
                              >
                                Obtained
                              </TableCell>

                              <TableCell
                                align="center"
                                sx={
                                  headCell
                                }
                              >
                                Max
                              </TableCell>
                            </TableRow>
                          </TableHead>

                          <TableBody>
                            {subjectMark.components.map(
                              (
                                comp,
                                ci
                              ) => (
                                <TableRow
                                  key={ci}
                                  sx={{
                                    "&:last-child td":
                                      {
                                        borderBottom:
                                          0,
                                      },
                                  }}
                                >
                                  <TableCell
                                    sx={
                                      bodyCell
                                    }
                                  >
                                    {typeof comp.component ===
                                    "object"
                                      ? comp
                                          .component
                                          ?.name ||
                                        comp
                                          .component
                                          ?.code ||
                                        "Component"
                                      : comp.component ||
                                        "Component"}
                                  </TableCell>

                                  <TableCell
                                    align="center"
                                    sx={
                                      bodyCell
                                    }
                                  >
                                    {
                                      comp.marksObtained
                                    }
                                  </TableCell>

                                  <TableCell
                                    align="center"
                                    sx={
                                      bodyCell
                                    }
                                  >
                                    {
                                      comp.maxMarks
                                    }
                                  </TableCell>
                                </TableRow>
                              )
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}
                  </Box>
                );
              }
            )}

            {/* =========================================
                TOTAL
            ========================================= */}

            <Box
              sx={{
                px: {
                  xs: 1.5,
                  sm: 2,
                },

                py: 1.4,

                backgroundColor:
                  "#F8FAFC",
              }}
            >
              <Stack
                direction="row"
                spacing={2}
                alignItems="center"
                justifyContent="space-between"
              >
                <Box>
                  <Typography
                    sx={{
                      fontSize: 11,
                      color:
                        COLORS.muted,
                      fontWeight: 700,
                    }}
                  >
                    TOTAL MARKS
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.2,
                      fontSize: 14,
                      fontWeight: 900,
                      color:
                        COLORS.text,
                    }}
                  >
                    {result.totalObtained ??
                      0}
                    {" / "}
                    {result.totalMax ??
                      0}
                  </Typography>
                </Box>

                <Box
                  sx={{
                    textAlign:
                      "right",
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: 11,
                      color:
                        COLORS.muted,
                      fontWeight: 700,
                    }}
                  >
                    PERCENTAGE
                  </Typography>

                  <Typography
                    sx={{
                      mt: 0.2,
                      fontSize: 16,
                      fontWeight: 900,
                      color:
                        Number(
                          result.percentage
                        ) >= 40
                          ? COLORS.success
                          : COLORS.danger,
                    }}
                  >
                    {result.percentage ??
                      0}
                    %
                  </Typography>
                </Box>
              </Stack>
            </Box>
          </Paper>
        );
      })}
    </Stack>
  );
}

/* =====================================================
   MAIN PAGE
===================================================== */

export default function MyResultsPage() {
  return (
    <PortalGuard
      allowedRoles={["STUDENT"]}
    >
      <Box
        sx={{
          minHeight: "100vh",

          backgroundColor:
            COLORS.pageBg,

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
            maxWidth: 900,
            mx: "auto",
          }}
        >
          {/* =========================================
              COLLEGE HEADER
          ========================================= */}

          <Box
            sx={{
              textAlign: "center",
              mb: 2.5,
            }}
          >
            <Typography
              sx={{
                fontSize: {
                  xs: 18,
                  sm: 21,
                },

                fontWeight: 900,

                color:
                  COLORS.primaryDeep,

                lineHeight: 1.3,
              }}
            >
              {COLLEGE_NAME}
            </Typography>

            {/* ADDRESS */}

            <Typography
              sx={{
                mt: 0.35,

                fontSize: {
                  xs: 11.5,
                  sm: 12.5,
                },

                color:
                  COLORS.muted,
              }}
            >
              {COLLEGE_ADDRESS}
            </Typography>

            <Divider
              sx={{
                mt: 1.25,
                mb: 1.25,

                maxWidth: 380,
                mx: "auto",

                borderColor:
                  "#DDD6FE",
              }}
            />

            <Typography
              sx={{
                fontSize: {
                  xs: 17,
                  sm: 19,
                },

                fontWeight: 900,

                color:
                  COLORS.text,
              }}
            >
              My Results
            </Typography>

            <Typography
              sx={{
                mt: 0.25,

                fontSize: 11.5,

                color:
                  COLORS.muted,
              }}
            >
              View your exam results
            </Typography>
          </Box>

          <ResultsContent />
        </Box>
      </Box>
    </PortalGuard>
  );
}

/* =====================================================
   TABLE STYLES
===================================================== */

const headCell = {
  border: `1px solid ${COLORS.border}`,
  fontWeight: 800,
  fontSize: 10.5,
  color: COLORS.text,
  padding: "6px 8px",
};

const bodyCell = {
  border: `1px solid ${COLORS.border}`,
  fontSize: 12,
  color: COLORS.text,
  padding: "6px 8px",
};

const cardSx = {
  border: `1px solid ${COLORS.border}`,
  borderRadius: 2,
  overflow: "hidden",
  backgroundColor: "#fff",
};