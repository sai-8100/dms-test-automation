import "dotenv/config";

export function getPasswordFromEnv(): string {
  const password = process.env.password;

  if (!password) {
    throw new Error("Required environment variable 'password' is not set.");
  }

  return password;
}
