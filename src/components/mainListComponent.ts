import type { Locator, Page, Response } from "@playwright/test";
import { API_URL_PARTS } from "../pages/apiUrlParts.js";
import { BasePage } from "../pages/basePage/basePage.js";
import type { IDocumentTypeListValidationData } from "../workflows/documentTypeworkflow/documentTypeworkflowFactory.js";
import type { IDocumentListValidationData } from "../workflows/documentWorkflow/documentWorkflowFactory.js";
import type { IPrintMetaData } from "../workflows/printworkflow/printworkflow.js";
import type { IReturnAndDestructionListData } from "../workflows/printworkflow/printWorkflowFactory.js";

export enum EListActions {
  EDIT = "Edit",
  VIEW = "View",
  MORE_ACTIONS = "More actions",
  HISTORY = "History History",
  AUDIT = "Audit Audit",
}

interface IHistoryItem {
  Sno: number;
  ActionBy: string;
  AssignedTo: string;
  ActionDate: string;
  ActionName: string;
  Comment: string;
}

interface IHistoryApiResponse {
  responseObject: {
    totalItems: number;
    page: number;
    pageSize: number;
    items: IHistoryItem[];
  };
}

export interface IHistoryVerification {
  actionName?: string;
  actionBy?: string;
  assignedTo?: string;
}

export type TListValidation =
  | IDocumentListValidationData
  | IDocumentTypeListValidationData
  | IReturnAndDestructionListData
  | Partial<IPrintMetaData>;

export class MainList extends BasePage {
  private readonly editButton: Locator;
  private readonly viewButton: Locator;
  private readonly moreActionsButton: Locator;
  private readonly historyButton: Locator;
  private readonly auditButton: Locator;

  private readonly moreActionsContainer: Locator;

  constructor(page: Page) {
    super(page);

    this.editButton = page.getByRole("button", { name: "Edit" });
    this.viewButton = page.getByRole("button", { name: "View" });
    this.moreActionsButton = page.getByRole("button", { name: "More actions" });
    this.historyButton = page.getByRole("button", { name: "History History" });
    this.auditButton = page.getByRole("button", { name: "Audit Audit" });

    this.moreActionsContainer = page.locator(
      "xpath=//div[@class='p-overlaypanel-content']",
    );
  }

  private async action(actionName: EListActions, name?: string) {
    const row = name
      ? this.page.getByRole("row", { name }).first()
      : this.page.getByRole("row").nth(1);
    await this.assertVisible(row);
    await this.click(row.getByRole("button", { name: actionName }));
  }

  async clickEdit(data: { urlParts?: string[]; name?: string }): Promise<void> {
    if (!data.urlParts) {
      await this.action(EListActions.EDIT, data.name);
    } else {
      await this.performAndWaitForResponses({
        action: () => this.action(EListActions.EDIT, data.name),
        matchers: data.urlParts,
        callerMethod: "clickEdit",
      });
    }
  }

  async clickView(): Promise<void> {
    await this.action(EListActions.VIEW);
  }

  async clickMoreActions(name?: string): Promise<void> {
    await this.action(EListActions.MORE_ACTIONS, name);
  }

  async clickAudit(): Promise<void> {
    await this.action(EListActions.AUDIT);
  }

  async listValidation(data: TListValidation) {
    const value = Object.values(data).join(" ");
    await this.assertVisible(this.page.getByRole("row", { name: value }));
  }

  async verifyEditButtonVisibility(name: string): Promise<boolean> {
    const row = this.page
      .getByRole("row", { name })
      .first()
      .getByRole("button", { name: EListActions.EDIT });
    return await row.isVisible();
  }

  async revise(documentName: string, timeout = 5_000): Promise<void> {
    await this.action(EListActions.MORE_ACTIONS, documentName);
    await this.assertVisible(this.moreActionsContainer);
    await this.click(
      this.moreActionsContainer.getByRole("button", { name: "Revise" }),
      timeout,
    );
  }

  async withdraw(documentName: string, timeout = 5_000) {
    await this.action(EListActions.MORE_ACTIONS, documentName);
    await this.click(
      this.page.getByRole("button", { name: "withdraw" }),
      timeout,
    );
  }

  async history(
    name: string,
    verify: IHistoryVerification,
  ): Promise<Response[]> {
    await this.clickMoreActions(name);

    const responses = await this.performAndWaitForResponses({
      action: () =>
        this.click(this.page.locator("button").filter({ hasText: "History" })),
      matchers: [API_URL_PARTS.shared.getHistory],
      callerMethod: "Viewing History",
    });

    const response = responses[0];

    const body = (await response.json()) as IHistoryApiResponse;
    const historyItems = body.responseObject.items;

    const matchingRecord = historyItems.findIndex((item) => {
      return (
        (!verify.actionName ||
          item.ActionName.toLowerCase() === verify.actionName.toLowerCase()) &&
        (!verify.actionBy || item.ActionBy === verify.actionBy) &&
        (!verify.assignedTo || item.AssignedTo === verify.assignedTo)
      );
    });

    if (matchingRecord === -1) {
      throw new Error(`History Validation Failed: ${JSON.stringify(verify)}`);
    }

    await this.click(this.page.getByRole("button", { name: "Close" }));

    return responses;
  }
}
