import type { Locator, Page, Response } from "@playwright/test";
import { BasePage } from "../pages/basePage/basePage.js";

export type TNavigationSection =
  | "Masters"
  | "Transaction List"
  | "Dashboard"
  | "Report";

export type TMastersMenuItem =
  | "Template"
  | "Template Withdraw Request List"
  | "Template Withdraw List"
  | "Superseded Template List"
  | "Qms Document Superseded List"
  | "Document Type";

export type TPrintMenuItem =
  | "Print Request List"
  | "Printed Documents List"
  | "Additional Copy Print List";

export type TTransactionMenuItem = "Document Initiation" | "DocumentCR";

export type TReportMenuItem = "Exports List";

export class LeftNavigationPage extends BasePage {
  private readonly showMenuButton: Locator;

  private readonly mastersSection: Locator;
  private readonly transactionSection: Locator;
  private readonly dashboardSection: Locator;
  private readonly reportSection: Locator;
  private readonly printSection: Locator;

  private readonly noDataContainer: Locator;
  private readonly rows: Locator;

  constructor(page: Page) {
    super(page);

    this.showMenuButton = this.page.getByRole("button", {
      name: "Show menu",
      exact: true,
    });

    this.mastersSection = this.page.getByTitle("Masters").locator("img");

    this.transactionSection = this.page.getByTitle("Transaction List");

    this.dashboardSection = this.page
      .locator("div")
      .filter({ hasText: /^Dashboard$/ });

    this.reportSection = this.page.getByTitle("Report");

    this.printSection = this.page.getByTitle("Print", { exact: true });

    this.noDataContainer = this.page.getByRole("row", {
      name: " No data available",
    });
    this.rows = this.page.getByRole("row").nth(1);
  }

  async waitForTableContent(timeout = 30_000): Promise<void> {
    const content = this.noDataContainer.or(this.rows);

    await content.waitFor({
      state: "visible",
      timeout,
    });
  }

  async navigateToMasters(
    menuItem: TMastersMenuItem,
    urlPart?: string,
  ): Promise<void | Response[]> {
    await this.openMastersSection();
    const responses = await this.openMenuItem(menuItem, urlPart);
    return responses;
  }

  async navigateToTransaction(
    menuItem: TTransactionMenuItem,
    urlPart?: string,
  ): Promise<void | Response[]> {
    await this.openTransactionSection();
    const responses = await this.openMenuItem(menuItem, urlPart);
    return responses;
  }

  async navigateToPrint(menuItem: TPrintMenuItem, urlPart?: string) {
    await this.openPrintSection();
    await this.openMenuItem(menuItem, urlPart);
  }

  async navigateToReport(
    menuItem: TReportMenuItem,
    urlPart?: string,
  ): Promise<void> {
    await this.openReportSection();
    await this.openMenuItem(menuItem, urlPart);
  }

  async navigateToDashboard(): Promise<void> {
    await this.click(this.dashboardSection);
  }

  private async openMastersSection(): Promise<void> {
    await this.click(this.mastersSection);
  }

  private async openTransactionSection(): Promise<void> {
    await this.click(this.transactionSection);
  }

  private async openReportSection(): Promise<void> {
    await this.click(this.reportSection);
  }

  private async openPrintSection() {
    await this.click(this.printSection);
  }

  private async openMenuItem(
    menuItem:
      | TMastersMenuItem
      | TTransactionMenuItem
      | TReportMenuItem
      | TPrintMenuItem,
    urlPart?: string,
  ): Promise<void | Response[]> {
    await this.click(this.showMenuButton);

    const linkBtn = this.page.getByRole("button", {
      name: menuItem,
      exact: true,
    });

    if (urlPart) {
      console.log("Url part for page wait: ", urlPart);
      const responses = await this.performAndWaitForResponses({
        action: () => this.click(linkBtn),
        matchers: [urlPart],
        callerMethod: `Accessing the ${menuItem}`,
      });

      return responses;
    } else {
      await this.click(linkBtn);
      await this.waitForTableContent();
    }

    return;
  }
}
