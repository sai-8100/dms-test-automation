import type { Locator, Page, Response } from "@playwright/test";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export class DocumentNavigationPage extends BasePage {
  protected readonly page: Page;
  private readonly transactionList: Locator;

  constructor(page: Page) {
    super(page);
    this.page = page;

    this.transactionList = page.getByTitle("Transaction List");
  }

  async navigateToTransactionList(): Promise<Response[]> {
    const listResponses = await this.performAndWaitForResponses({
      action: () => this.click(this.transactionList),
      matchers: [API_URL_PARTS.documents.getDmsListCommon],
      callerMethod: "navigateToTransactionList",
    });
    return listResponses;
  }
}
