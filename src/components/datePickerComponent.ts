import type { Page } from "@playwright/test";
import { BasePage } from "../pages/basePage/basePage.js";

export class DatePicker extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  public async selectDate(date: Date): Promise<void> {
    const year = date.getFullYear().toString();

    const month = date.toLocaleString("en-US", {
      month: "short",
    });
    const day = date.getDate().toString();

    await this.click(this.page.getByRole("button", { name: "Choose Date" }));

    await this.click(this.page.getByRole("button", { name: "Choose Year" }));

    await this.click(this.page.getByText(year, { exact: true }));

    await this.click(this.page.getByText(month, { exact: true }));

    await this.click(this.page.getByText(day, { exact: true }));
  }
}
