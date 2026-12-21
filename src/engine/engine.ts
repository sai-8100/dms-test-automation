import { type TFeature } from "../bootstrap/bootstrap.js";
import type { IWorkflowStep } from "../utils/userManager.js";
import { StepExecutor, type IStepExecutor } from "../utils/workflowSteps.js";
import type { TWorkflowMap } from "../workflows/workflowMaps.js";
import { EngineStrategy } from "./engineStrategy.js";

export class Engine {
  private readonly stepExecuter: IStepExecutor;

  private readonly workflow: TWorkflowMap[TFeature];

  private readonly feature: TFeature;

  private readonly strategy: EngineStrategy;

  constructor(feature: TFeature, workflow: TWorkflowMap[TFeature]) {
    this.feature = feature;
    this.workflow = workflow;
    this.strategy = new EngineStrategy();
    this.stepExecuter = new StepExecutor();
  }

  async execute(data: IWorkflowStep) {
    const workflows = this.strategy.getWorkflowObjs({
      feature: this.feature,
      workflowStep: data,
      workFlow: this.workflow,
    });

    if (!workflows[data.action])
      throw new Error(
        `Please check the action, no workflow found in the feature: "${this.feature}" for the action Received: "${data.action}"`,
      );

    await this.stepExecuter.execute(data.action, () =>
      workflows[data.action](),
    );
  }
}
