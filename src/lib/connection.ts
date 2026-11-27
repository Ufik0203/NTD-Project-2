import mysql from "mysql2/promise";
import env from "./env";

export const pool = mysql.createPool({
  host: env.HOST,
  port: env.PORT,
  user: env.USER,
  password: env.PASSWORD,
  database: env.DATABASE,
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0,
  namedPlaceholders: true,
});
