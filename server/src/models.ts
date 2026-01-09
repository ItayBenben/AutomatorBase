import mongoose, { type InferSchemaType } from "mongoose";

const LocationSchema = new mongoose.Schema(
  {
    // iOS payload fields (see AutomatorLocationCompanion README)
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    horizontalAccuracy: { type: Number, required: false },
    altitude: { type: Number, required: false },
    speed: { type: Number, required: false },
    course: { type: Number, required: false },
    timestampISO8601: { type: String, required: true },
    timestamp: { type: Date, required: true }, // parsed from timestampISO8601
    deviceId: { type: String, required: true },

    // auth-derived enrichment (optional)
    auth: {
      sub: { type: String, required: false },
      email: { type: String, required: false },
      emailVerified: { type: Boolean, required: false },
      issuer: { type: String, required: false },
      audience: { type: String, required: false }
    }
  },
  { timestamps: true }
);

LocationSchema.index({ deviceId: 1, timestamp: -1 });
LocationSchema.index({ timestamp: -1 });

export type LocationDocument = InferSchemaType<typeof LocationSchema> & {
  _id: mongoose.Types.ObjectId;
};

export const LocationModel =
  (mongoose.models.Location as mongoose.Model<LocationDocument>) ||
  mongoose.model<LocationDocument>("Location", LocationSchema);

