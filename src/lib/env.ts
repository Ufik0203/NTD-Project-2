import dotenv from "dotenv";

dotenv.config();

const env = {
  HOST: process.env.DB_HOST || "127.0.0.1",
  PORT: Number(process.env.DB_PORT) || 3306,
  USER: process.env.DB_USER || "root",
  PASSWORD: process.env.DB_PASSWORD,
  DATABASE: process.env.DB_NAME,
  JWT_SECRET: process.env.JWT_SECRET,
  API_PORT: Number(process.env.API_PORT) || 4000,
} as const;

export default env;
