import { test } from "@playwright/test";

export interface IStepExecutor {
  execute(title: string, action: () => Promise<void>): Promise<void>;
}

export class StepExecutor implements IStepExecutor {
  execute(title: string, action: () => Promise<void>): Promise<void> {
    return test.step(title, async () => await action());
  }
}
