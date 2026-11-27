import bcrypt from "bcryptjs";
import env from "./env";
import { jwtVerify, SignJWT } from "jose";

const secretKey = new TextEncoder().encode(
  env.JWT_SECRET || "Fallback secret key minimum 96 chars!!",
);

export interface JwtUserPayload {
  userId: number;
  username: string;
  roleId: number;
  roleName: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(
  plain: string,
  hashed: string,
): Promise<Boolean> {
  return bcrypt.compare(plain, hashed);
}

export async function signAccessToken(
  payload: JwtUserPayload,
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secretKey);
}

export async function verifyAccessToken(
  token: string,
): Promise<JwtUserPayload> {
  const { payload } = await jwtVerify(token, secretKey);
  return payload as unknown as JwtUserPayload;
}
