import type { Locator, Page } from "@playwright/test";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export class DocumentTypeNavigation extends BasePage {
  readonly mastersMenu: Locator;
  readonly documentTypeButton: Locator;

  constructor(page: Page) {
    super(page);

    this.mastersMenu = page.getByTitle("Masters").locator("img");

    this.documentTypeButton = page.getByRole("button", {
      name: "Document Type",
      exact: true,
    });

    //     getByRole('button', { name: 'Show menu' })

    // locator('.module-page-icon-rail__body')

    // getByRole('button', { name: 'Document Type', exact: true })
  }

  async openMastersMenu(): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () => this.click(this.mastersMenu),
      matchers: [API_URL_PARTS.documentTypes.getTemplateMaster],
      callerMethod: "openMastersMenu",
    });
  }

  async openDocumentType(): Promise<void> {
    const responses = await this.performAndWaitForResponses({
      action: () => this.click(this.documentTypeButton),
      matchers: [API_URL_PARTS.documentTypes.getDmsListCommon],
      callerMethod: "openDocumentType",
    });
  }

  async navigateToDocumentType(): Promise<void> {
    await this.openMastersMenu();
    await this.openDocumentType();
  }
}
