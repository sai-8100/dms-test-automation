export const environments = {
  QA: "",
  DEV: "https://zv2-dev.zenvector.com",
  SIT: "https://zv2-sit.zenvector.com",
};

export type Environments = keyof typeof environments;
