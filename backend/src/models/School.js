const mongoose = require("mongoose");

const schoolSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    abbreviation: {
      type: String,
      trim: true,
      uppercase: true,
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      trim: true,
    },

    address: {
      street: {
        type: String,
        trim: true,
      },

      city: {
        type: String,
        trim: true,
      },

      state: {
        type: String,
        trim: true,
      },

      zipcode: {
        type: String,
        trim: true,
      },

      country: {
        type: String,
        trim: true,
        default: "India",
      },
    },

    logo: {
      type: String,
      default: null,
    },

    principalName: {
      type: String,
      trim: true,
    },

    affiliationNumber: {
      type: String,
      trim: true,
    },

    establishedYear: {
      type: Number,
    },

    institutionType: {
      type: String,
      enum: ["SCHOOL", "COLLEGE"],
      default: "SCHOOL",
    },

    academicCalendarStartMonth: {
      type: Number,
      min: 1,
      max: 12,
      default: 4,
    },

    weekendDays: {
      type: [String],
      enum: [
        "MON",
        "TUE",
        "WED",
        "THU",
        "FRI",
        "SAT",
        "SUN",
      ],
      default: ["SUN"],
    },

    defaultCurrency: {
      type: String,
      default: "INR",
      trim: true,
    },

    timezone: {
      type: String,
      default: "Asia/Kolkata",
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      default: "ACTIVE",
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("School", schoolSchema);