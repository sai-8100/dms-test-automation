import type { Locator, Page } from "@playwright/test";
import type { TWorkflowAction } from "../../workflows/workflowActionTypes.js";
import { BasePage } from "../basePage/basePage.js";

export class ActivateDocumentPage extends BasePage {
  private readonly enterDropdown: Locator;
  private readonly trainingSetupMenu: Locator;
  private readonly usersMenu: Locator;
  private readonly actionsButton: Locator;
  private readonly controllerGroupDialog: Locator;
  private readonly selectActionButton: Locator;
  private readonly activeOption: Locator;
  private readonly commentsTextbox: Locator;
  private readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);

    this.enterDropdown = page.getByRole("button", {
      name: "Enter dropdown",
    });

    this.trainingSetupMenu = page.getByRole("menuitem", {
      name: "Training Setup",
    });

    this.usersMenu = page.getByRole("menuitem", {
      name: "Users",
    });

    this.actionsButton = page.getByRole("button", {
      name: "Actions",
    });

    this.controllerGroupDialog = page.getByRole("dialog", {
      name: "User Actions",
    });

    this.selectActionButton = page.getByRole("button", {
      name: "Select Action",
    });

    this.activeOption = page.getByLabel("Active");

    this.commentsTextbox = page.getByRole("textbox", {
      name: "Enter Comments",
    });

    this.submitButton = page.getByRole("button", {
      name: "Submit",
    });
  }

  public async navigateToTrainingMenu(): Promise<void> {
    await this.click(this.trainingSetupMenu);
  }

  public async navigateToUsersMenu(): Promise<void> {
    await this.click(this.usersMenu);
  }

  public async selectTrainingSetup(option: string): Promise<void> {
    await this.selectDropdownOption(this.enterDropdown, [option]);
  }

  public async openActions(): Promise<void> {
    await this.click(this.actionsButton);
  }

  public async waitForControllerGroupDialog(): Promise<void> {
    await this.waitForVisible(this.controllerGroupDialog);
  }

  public async selectAction(action: TWorkflowAction): Promise<void> {
    await this.selectDropdownOption(this.selectActionButton, [action]);
  }

  public async activate(
    action: TWorkflowAction,
    comment: string,
  ): Promise<void> {
    await this.openActions();
    await this.waitForControllerGroupDialog();
    await this.selectAction(action);
    await this.fill(this.commentsTextbox, comment);
    await this.click(this.submitButton);
  }

  public async activateDocument(
    option: TWorkflowAction,
    comment: string,
  ): Promise<void> {
    await this.openActions();
    await this.waitForControllerGroupDialog();
    await this.selectAction(option);
    await this.fill(this.commentsTextbox, comment);
    await this.click(this.submitButton);
  }
}
