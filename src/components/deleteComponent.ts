import type { Locator, Page } from "@playwright/test";

import { BasePage } from "../pages/basePage/basePage.js";

export class DeleteComponent extends BasePage {
  private readonly deleteDialog: Locator;
  private readonly deleteButton: Locator;
  private readonly cancelButton: Locator;
  private readonly deleteConfirmationMessage: Locator;

  constructor(protected readonly page: Page) {
    super(page);

    this.deleteDialog = page.getByRole("dialog", { name: "Confirm Delete" });

    this.deleteButton = this.deleteDialog.getByRole("button", {
      name: "Delete",
    });

    this.cancelButton = this.deleteDialog.getByRole("button", {
      name: "Cancel",
    });

    this.deleteConfirmationMessage = this.deleteDialog.getByText(
      "Are you sure you want to delete this document?",
    );
  }

  async performDelete(urlParts: string[]) {
    let container: Locator;

    for (const container_ of [
      this.page.getByRole("dialog", { name: "Assign Users" }),
    ]) {
      if (await container_.isVisible()) {
        container = container_;
      }
    }

    const toBeDeletedRow = container!
      .getByRole("row")
      .getByTitle("Delete")
      .first();

    if ((await toBeDeletedRow.count()) === 0) return;

    while ((await toBeDeletedRow.count()) > 0) {
      await this.click(toBeDeletedRow);

      await this.assertVisible(this.deleteDialog);

      if (urlParts.length > 0) {
        await this.performAndWaitForResponses({
          action: () => this.click(this.deleteButton),
          matchers: urlParts,
          callerMethod: "performDelete",
        });
      } else {
        await this.click(this.deleteButton);
      }
    }
  }
}
