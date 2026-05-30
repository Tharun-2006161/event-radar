import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

export const config = {
  port: parseInt(process.env.PORT || "8000", 10),

  typesense: {
    host: process.env.TYPESENSE_HOST || "localhost",
    port: parseInt(process.env.TYPESENSE_PORT || "8108", 10),
    protocol: process.env.TYPESENSE_PROTOCOL || "http",
    apiKey: process.env.TYPESENSE_API_KEY || "evently_typesense_key",
  },

  databaseUrl: process.env.DATABASE_URL || "./data/evently.db",

  ticketmasterApiKey: process.env.TICKETMASTER_API_KEY || "",
};
