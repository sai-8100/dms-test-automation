export const environments = {
  qa: "",
  dev: "https://zv2-dev.zenvector.com",
  sit: "https://zv2-sit.zenvector.com",
};

export type Environments = keyof typeof environments;
