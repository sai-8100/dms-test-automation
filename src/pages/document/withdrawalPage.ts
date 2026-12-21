import type { Locator, Page } from "@playwright/test";
import type { Employee } from "../../utils/userManager.js";
import { BasePage } from "../basePage/basePage.js";

export class DocumentWithdrawalPage extends BasePage {
  readonly page: Page;

  // Dialog
  readonly withdrawalDialog: Locator;

  // Document Details
  readonly requestNumber: Locator;
  readonly documentName: Locator;
  readonly documentNumber: Locator;
  readonly versionNumber: Locator;
  readonly documentType: Locator;
  readonly department: Locator;

  // Reviewer Selection
  readonly roleDropdown: Locator;
  readonly selectUserButton: Locator;
  readonly userSearchTextbox: Locator;

  readonly addButton: Locator;

  // Assigned User Actions
  readonly deleteIcon: Locator;

  // Comments
  readonly commentsTextbox: Locator;

  // Submit
  readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);
    this.page = page;

    this.withdrawalDialog = page.getByRole("dialog", {
      name: "withdraw Document",
    });

    this.requestNumber = page.locator("#request_number");
    this.documentName = page.locator("#document_name");
    this.documentNumber = page.locator("#document_no");
    this.versionNumber = page.locator("#version_no");
    this.documentType = page.locator("#document_type_publicid");
    this.department = page.locator("#document_department");

    this.roleDropdown = page.getByRole("button", {
      name: "Enter dropdown",
    });

    this.selectUserButton = page.getByRole("button", {
      name: "Select User",
    });

    this.userSearchTextbox = page.getByRole("textbox").nth(4);

    this.addButton = page.getByRole("button", {
      name: "Add",
    });

    this.deleteIcon = page.getByTitle("Delete");

    this.commentsTextbox = page.getByRole("textbox", {
      name: "Enter comments",
    });

    this.submitButton = page.getByRole("button", {
      name: "Submit",
    });
  }

  async selectUsers(users: Employee[]) {
    for (const user of users) {
      await this.selectDropdownOption(this.roleDropdown, [user.role]);
      await this.selectDropdownOption(this.roleDropdown, [user.userName]);
      await this.click(this.addButton);
    }
  }

  async enterComments(comments: string) {
    await this.fill(this.commentsTextbox, comments);
  }

  async submitWithdrawal() {
    await this.click(this.submitButton);
  }

  async initiateWithdrawal(users: Employee[], comments: string) {
    await this.assertVisible(this.withdrawalDialog);
    await this.selectUsers(users);
    await this.enterComments(comments);
    await this.submitWithdrawal();
  }
}
