import { createTheme } from "@mui/material/styles";

// Base spacing unit: MUI default is 8px. Every `p`/`m`/`gap`-style sx value
// across the app is a multiple of this unit, so lowering it here is what
// brings the whole ERP's spacing down to the denser, "75%-zoom" look at
// real 100% zoom — without touching font sizes or readability.
const theme = createTheme({
  spacing: 6,

  palette: {
    primary: {
      main: "#1E40AF",
    },

    secondary: {
      main: "#F59E0B",
    },
  },

  typography: {
    fontFamily: "Inter, Arial, sans-serif",
  },

  components: {
    MuiButton: {
      defaultProps: { size: "small" },
      styleOverrides: {
        root: { textTransform: "none" },
      },
    },

    MuiIconButton: {
      defaultProps: { size: "small" },
    },

    MuiTextField: {
      defaultProps: { size: "small" },
    },

    MuiFormControl: {
      defaultProps: { size: "small" },
    },

    MuiSelect: {
      defaultProps: { size: "small" },
    },

    MuiChip: {
      defaultProps: { size: "small" },
    },

    MuiTable: {
      defaultProps: { size: "small" },
    },

    MuiTab: {
      styleOverrides: {
        root: { minHeight: 42, padding: "6px 14px" },
      },
    },

    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 42 },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: { padding: "16px 20px" },
      },
    },

    MuiDialogContent: {
      styleOverrides: {
        root: { padding: "12px 20px" },
      },
    },

    MuiDialogActions: {
      styleOverrides: {
        root: { padding: "10px 20px" },
      },
    },
  },
});

export default theme;
