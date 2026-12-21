import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../basePage/basePage.js";
import type { TWorkflowAction } from "../../workflows/workflowActionTypes.js";

export type TActionType = "Approve" | "Reject" | "Revert";

export class ApprovePage extends BasePage {
  private readonly actionsButton: Locator;
  private readonly actionsDialog: Locator;
  private readonly actionSelector: Locator;
  private readonly commentsTextbox: Locator;
  private readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);

    this.actionsButton = this.page.getByRole("button", {
      name: "Actions",
    });

    this.actionsDialog = this.page.getByRole("dialog", {
      name: "Actions",
    });

    this.actionSelector = this.actionsDialog.getByRole("button", {
      name: "Enter Action Type",
    });

    this.commentsTextbox = this.actionsDialog.getByRole("textbox", {
      name: "Enter comments",
    });

    this.submitButton = this.actionsDialog.getByRole("button", {
      name: "Submit",
    });
  }

  async openActionsDialog(): Promise<void> {
    await this.actionsButton.click();
  }

  async selectAction(action: TWorkflowAction): Promise<void> {
    await this.selectDropdownOption(this.actionSelector, [action]);
  }

  async enterComments(comments: string): Promise<void> {
    await this.commentsTextbox.fill(comments);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  async performAction(options: {
    action: TWorkflowAction;
    comments: string;
  }): Promise<void> {
    await this.openActionsDialog();

    await this.selectAction(options.action);

    await this.enterComments(options.comments);

    await this.submit();
  }
}
