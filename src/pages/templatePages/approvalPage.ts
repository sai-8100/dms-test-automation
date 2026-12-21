import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../basePage/basePage.js";
import type { ETemplateActions, ITemplateMetaData } from "../../workflows/templateWorkflow/templateWorkflow.js";

export class TemplateApprovalPage extends BasePage {
  // Form Details

  readonly templateName: Locator;
  readonly templateNumber: Locator;
  readonly department: Locator;
  readonly aliasName: Locator;
  readonly ccnNumber: Locator;
  readonly documentType: Locator;
  readonly sharedBuSelection: Locator;

  readonly nextButton: Locator;

  // Reviewer Action

  readonly actionButton: Locator;
  readonly actionDialog: Locator;
  readonly actionTypeDropdown: Locator;
  readonly commentsTextbox: Locator;
  readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);

    this.templateName = page.locator("#template_name");
    this.templateNumber = page.locator("#template_no");
    this.department = page.locator("#department");
    this.aliasName = page.locator("#alias_name");
    this.ccnNumber = page.locator("#ccn_no");
    this.documentType = page.locator("#document_type");
    this.sharedBuSelection = page.getByText("No", {
      exact: true,
    });

    this.nextButton = page.getByRole("button", {
      name: "Next",
    });

    this.actionButton = page.getByRole("button", {
      name: "Action",
    });

    this.actionDialog = page.getByRole("dialog", {
      name: "Actions",
    });

    this.actionTypeDropdown = page.getByRole("button", {
      name: "Enter Action Type",
    });

    this.commentsTextbox = page.getByRole("textbox", {
      name: "Enter text area",
    });

    this.submitButton = page.getByRole("button", {
      name: "Submit",
    });
  }

  async verifyFormDetails(expected: ITemplateMetaData): Promise<void> {
    await this.assertInputValue(this.templateName, expected.templateName);

    await this.assertInputValue(
      this.department,
      expected.department.join(", "),
    );

    await this.assertInputValue(this.aliasName, expected.aliasName);

    await this.assertInputValue(this.ccnNumber, expected.ccnNumber);

    await this.assertInputValue(this.documentType, expected.documentType);

    await this.assertVisible(this.sharedBuSelection);
  }

  async navigateToEditor(): Promise<void> {
    await this.performAndWaitForResponses({
      callerMethod: "navigateToEditor",
      action: async () => {
        await this.click(this.nextButton);
      },
      matchers: ["documenteditor/Import"],
    });
  }

  async openActionDialog(): Promise<void> {
    await this.click(this.actionButton);
    await this.assertVisible(this.actionDialog);
  }

  async selectAction(action: string): Promise<void> {
    await this.selectDropdownOption(this.actionTypeDropdown, [action]);
  }

  async submitReviewerResponse(
    action: ETemplateActions,
    comments: string,
  ): Promise<void> {
    await this.openActionDialog();

    await this.selectAction(action);

    await this.fill(this.commentsTextbox, comments);

    await this.click(this.submitButton);
  }
}
