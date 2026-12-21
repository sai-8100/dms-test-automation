import type { Locator, Page } from "@playwright/test";
import type { TWorkflowAction } from "../../workflows/workflowActionTypes.js";
import { BasePage } from "../basePage/basePage.js";

export class DocumentApproval extends BasePage {
  private readonly actionsBtn: Locator;
  private readonly selectActionTypeBtn: Locator;

  private readonly commentTextbox: Locator;
  private readonly submitBtn: Locator;

  constructor(page: Page) {
    super(page);

    this.actionsBtn = page.getByRole("button", { name: "Actions" });
    this.selectActionTypeBtn = page.getByRole("button", {
      name: "Select Action Type",
    });
    this.commentTextbox = page.getByRole("textbox", { name: "Enter Comments" });
    this.submitBtn = page.getByRole("button", { name: "Submit" });
  }

  async clickAction() {
    await this.click(this.actionsBtn);
  }

  async enterComment(comment: string) {
    await this.fill(this.commentTextbox, comment);
  }

  async submit() {
    await this.click(this.submitBtn);
  }

  async performAction(action: TWorkflowAction, comment: string) {
    await this.clickAction();
    await this.selectDropdownOption(this.selectActionTypeBtn, [action]);
    await this.enterComment(comment);
    await this.submit();
  }
}

//   await page.getByRole('button', { name: 'Actions' }).click();
//   await page.getByRole('button', { name: 'Select Action Type' }).click();
//   await page.getByRole('option', { name: 'Approve' }).click();
//   await page.getByRole('textbox', { name: 'Enter Comments' }).click();
//   await page.getByRole('textbox', { name: 'Enter Comments' }).fill('klsdjfljsdf sldjflksdjf lsdjflksjdlkfjklsdjflksjdlkfjlksdjflkjdsf');
//   await page.getByRole('button', { name: 'Submit' }).click();
