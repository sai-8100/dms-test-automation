// components/filterComponent.ts

import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../pages/basePage/basePage.js";

export enum EFilterOptions {
  DocumentType = "Document Type",
  DocumentName = "Document Name",
  TemplateName = "Template Name",
  RequestNumber = "Request Number",
}

export class FilterComponent extends BasePage {
  private readonly filtersButton: Locator;
  private readonly addFilterButton: Locator;
  private readonly filterOptionDropdown: Locator;
  private readonly dropdownClear: Locator;
  private readonly filterValueInput: Locator;
  private readonly applyButton: Locator;
  private readonly cancelButton: Locator;
  private readonly removeFilterButton: Locator;
  private readonly clearAllButton: Locator;

  constructor(protected readonly page: Page) {
    super(page);
    this.filtersButton = page.getByRole("button", {
      name: /Filter?/,
      exact: true,
    });

    this.addFilterButton = page.getByRole("button", {
      name: "+ Add filter",
      exact: true,
    });

    this.filterOptionDropdown = page.locator(".p-dropdown-trigger");

    this.filterValueInput = page.getByRole("textbox", {
      name: "Enter value",
      exact: true,
    });

    this.applyButton = page.getByRole("button", {
      name: "Apply",
      exact: true,
    });

    this.cancelButton = page.getByRole("button", {
      name: "Cancel",
      exact: true,
    });

    this.removeFilterButton = page.getByRole("button", {
      name: "Remove filter",
      exact: true,
    });

    this.clearAllButton = page.getByRole("button", {
      name: "Clear all",
      exact: true,
    });

    this.dropdownClear = page.getByRole("img", { name: "Clear" });
  }

  async openFilter(): Promise<void> {
    await this.click(this.filtersButton);
  }

  async addFilter(): Promise<void> {
    await this.click(this.addFilterButton);
  }

  async selectFilterOption(
    option: EFilterOptions,
    index: number,
  ): Promise<void> {
    await this.click(this.dropdownClear.nth(index));
    await this.click(this.filterOptionDropdown.nth(index));
    await this.click(
      this.page.getByRole("option", {
        name: option,
        exact: true,
      }),
    );
  }

  async enterFilterValue(value: string, index: number): Promise<void> {
    await this.fill(this.filterValueInput.nth(index), value);
  }

  async applyFilter(): Promise<void> {
    await this.click(this.applyButton);
  }

  async cancelFilter(): Promise<void> {
    await this.click(this.cancelButton);
  }

  async removeFilter(): Promise<void> {
    await this.click(this.removeFilterButton);
  }

  async clearAllFilters(): Promise<void> {
    await this.click(this.clearAllButton);
  }

  async filterBy(
    filterOptions: { option: EFilterOptions; value: string }[],
  ): Promise<void> {
    await this.openFilter();
    for (let index = 0; index < filterOptions.length; index++) {
      await this.addFilter();
      await this.selectFilterOption(filterOptions[index].option, index);
      await this.enterFilterValue(filterOptions[index].value, index);
    }
    await this.applyFilter();
  }
}
