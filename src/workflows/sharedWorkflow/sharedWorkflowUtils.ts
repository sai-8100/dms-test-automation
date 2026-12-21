import type { Page } from "@playwright/test";
import { EFilterOptions } from "../../components/filterComponent.js";
import type { ISessionDetails } from "../../pages/authPage/loginPage.js";
import { SharedPage } from "../../pages/sharedPages/sharedPages.js";
import type { Employee, IWorkflowStep } from "../../utils/userManager.js";
import type { TWorkflowAction } from "../workflowActionTypes.js";

export enum WorkflowActionResult {
  Executed = "executed",
  AlreadyPerformed = "already-performed",
}

export type TWorkflowActions = {
  Creation: "Creation";
  Revision: "Revision";
  Update: "Update";
  Review: "Review";
  Approve: "Approve";
};

export interface IHistoryItem {
  Sno: number;
  ActionBy: string;
  AssignedTo: string;
  ActionDate: string;
  ActionName: string;
  Comment: string;
}

interface IWorkflowConfig {
  metaData: {
    lastAction: {
      actor: string;
      action: string;
    };
  };
}

interface IEnsureWorkflowActionData {
  userDetails: Employee;
  workflowStep: IWorkflowStep;
  action: () => Promise<void>;
}

interface IHistoryApiResponse {
  responseObject: {
    items: IHistoryItem[];
  };
}

export interface IWorkflowEditData {
  filterOption: EFilterOptions;
  value: string;
  editUrls: string[];
}

export class SharedWorkflowUtils {
  private readonly page: Page;
  private readonly lastActionDetails: { action: string; actor: string };
  private readonly sharedPage: SharedPage;
  private readonly workflowItemName: () => string;

  constructor(data: {
    page: Page;
    lastActionDetails: { action: string; actor: string };
    workflowItemName: () => string;
  }) {
    this.page = data.page;
    this.sharedPage = new SharedPage(this.page);
    this.lastActionDetails = data.lastActionDetails;
    this.workflowItemName = data.workflowItemName;
  }

  async loginAndNavigateToTransactionList(
    userDetails: Employee,
    navigateToTransactionList: () => Promise<void>,
  ): Promise<ISessionDetails | string> {
    const session =
      await this.sharedPage.loginPage.loginAndNavigateToDashboard(userDetails);

    await navigateToTransactionList();

    return session;
  }

  async editAfterFilter(data: IWorkflowEditData): Promise<void> {
    await this.sharedPage.filter.filterBy([
      {
        option: data.filterOption,
        value: data.value,
      },
    ]);

    await this.sharedPage.mainList.clickEdit(data.editUrls, data.value);
  }

  async ensureWorkflowActionCompleted(
    data: IEnsureWorkflowActionData & {},
  ): Promise<WorkflowActionResult> {
    const { userDetails, workflowStep, action } = data;

    const actionAvailable =
      await this.sharedPage.mainList.verifyEditButtonVisibility(
        this.workflowItemName(),
      );

    if (actionAvailable) {
      await action();
      return WorkflowActionResult.Executed;
    }

    let historyItems: IHistoryItem[];

    try {
      historyItems = await this.getHistoryItems();
    } finally {
      await this.closeVisibleDialogs();
    }

    if (historyItems.length === 0) {
      throw new Error(
        "Unable to retrieve workflow history or the history contains no entries.",
      );
    }

    const userName = userDetails.userName;

    if (historyItems.some((item) => item.ActionBy === userName)) {
      return WorkflowActionResult.AlreadyPerformed;
    }

    const latestHistoryItem = historyItems[0];
    const isLastActionByExpectedActor =
      latestHistoryItem?.ActionBy === this.lastActionDetails.actor;

    if (isLastActionByExpectedActor && latestHistoryItem?.AssignedTo === "") {
      await action();
      return WorkflowActionResult.Executed;
    }

    const isAssignedToExpectedUser =
      isLastActionByExpectedActor && latestHistoryItem?.AssignedTo === userName;

    if (!isAssignedToExpectedUser) {
      throw new Error(
        `The workflow item is not currently assigned to ${userName} ` +
          `to perform the "${workflowStep.action}" action.` +
          `\nThe item was assigned to ${latestHistoryItem?.AssignedTo}`,
      );
    }

    await action();
    return WorkflowActionResult.Executed;
  }

  private async getHistoryItems(): Promise<IHistoryItem[]> {
    const responses = await this.sharedPage.mainList.clickHistory();
    const historyResponse = responses[0];

    if (!historyResponse) {
      throw new Error("History request did not return a response.");
    }

    let responseBody: unknown;

    try {
      responseBody = await historyResponse.json();
    } catch {
      throw new Error("History response could not be parsed as JSON.");
    }

    if (!this.isHistoryApiResponse(responseBody)) {
      throw new Error(
        "History response does not contain a valid responseObject.items array.",
      );
    }

    return responseBody.responseObject.items;
  }

  private isHistoryApiResponse(
    responseBody: unknown,
  ): responseBody is IHistoryApiResponse {
    if (typeof responseBody !== "object" || responseBody === null) {
      return false;
    }

    const responseObject = (responseBody as { responseObject?: unknown })
      .responseObject;

    if (typeof responseObject !== "object" || responseObject === null) {
      return false;
    }

    return Array.isArray((responseObject as { items?: unknown }).items);
  }

  private async closeVisibleDialogs(): Promise<void> {
    const closeButton = this.page
      .getByRole("button", { name: "Close" })
      .first();

    while (await closeButton.isVisible({ timeout: 5000 })) {
      await closeButton.click();
    }
  }
}

export function getWorkflowUser(
  usersData: Record<string, Employee>,
  userKey: string,
): Employee {
  const user = usersData[userKey];
  if (!user) {
    throw new Error(`No user found with the user key: ${userKey}`);
  }

  return user;
}

export function createWorkflowComment(
  userName: string,
  action: TWorkflowAction,
  templates: Record<string, string>,
): string {
  const template = templates[action];
  if (!template) {
    throw new Error(`No workflow comment template found for action: ${action}`);
  }

  return template.replace("{userName}", userName);
}
