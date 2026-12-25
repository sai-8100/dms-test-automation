import "dotenv/config";

export function getPasswordFromEnv(): string {
  const password = process.env.PASSWORD;

  if (!password) {
    throw new Error("Required environment variable 'PASSWORD' is not set.");
  }

  return password;
}
