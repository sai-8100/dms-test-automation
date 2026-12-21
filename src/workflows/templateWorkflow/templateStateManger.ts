import type {
  Employee,
  EmployeeRole,
  IWorkflowStep,
} from "../../utils/userManager.js";
import type { TWorkflowAction } from "../workflowActionTypes.js";
import {
  ETemplateActions,
  ETemplateStates,
  type ITemplateConfig,
} from "./templateWorkflow.js";

export class TemplateStateManager {
  private readonly config: ITemplateConfig;

  private users: number = 0;

  constructor(config: ITemplateConfig) {
    this.config = config;
  }

  updateStatus(workflowStep: IWorkflowStep, userDetails: Employee) {
    const { action } = workflowStep;
    const { role } = userDetails;
    const metaData = this.config.metaData;

    switch (metaData.status) {
      case "" as ETemplateStates:
        metaData.status = ETemplateStates.Draft;
        break;
      case ETemplateStates.REVERT:
        metaData.status = ETemplateStates.AT_REVIEWER;

        break;
      case ETemplateStates.Draft:
        metaData.status = ETemplateStates.AT_REVIEWER;
        break;
      case ETemplateStates.AT_REVIEWER:
        this.updateWorkFlowStatus({
          role,
          action,
          expectedStatus: ETemplateStates.AT_APPROVER,
        });
        break;
      case ETemplateStates.AT_APPROVER:
        this.updateWorkFlowStatus({
          role,
          action,
          expectedStatus: ETemplateStates.APPROVED,
        });
        break;
      case ETemplateStates.APPROVED:
        this.config.metaData.status = ETemplateStates.Draft;
        break;
      default:
        throw new Error(`Unhandled case received, ${metaData.status}`);
    }
  }

  private updateWorkFlowStatus(data: {
    role: EmployeeRole;
    action: TWorkflowAction;
    expectedStatus: ETemplateStates;
  }) {
    const { role, action, expectedStatus } = data;

    const metaData = this.config.metaData;
    const usersData = this.config.usersData;

    if (action === ETemplateActions.REJECT) {
      metaData.status = ETemplateStates.REJECT;
      return;
    }

    if (action === ETemplateActions.REVERT) {
      metaData.status = ETemplateStates.REVERT;
      return;
    }

    this.users =
      this.users === 0
        ? Object.values(usersData).filter((user) => user.role === role).length
        : this.users;

    if (this.users === 1) {
      metaData.status = expectedStatus;
      this.users = 0;
    } else {
      this.users = this.users - 1;
    }
  }
}
