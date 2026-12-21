import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../basePage/basePage.js";

export interface IEffectiveDocumentData {
  effectiveYear?: string;
  effectiveMonth?: string;
  effectiveDay?: string;
  reviewYear?: string;
  reviewMonth?: string;
  reviewDay?: string;
  sourceFile?: string | string[];
  effectiveRemarks: string;
}

export class EffectiveDocumentPage extends BasePage {
  private readonly usersMenu: Locator;
  private readonly actionsButton: Locator;
  private readonly effectiveDialog: Locator;

  private readonly effectiveDatePicker: Locator;
  private readonly reviewDatePicker: Locator;
  private readonly chooseYearButton: Locator;

  private readonly remarksTextbox: Locator;
  private readonly chooseFileButton: Locator;
  private readonly submitButton: Locator;

  constructor(page: Page) {
    super(page);

    this.usersMenu = page.getByRole("menuitem", {
      name: "Users",
    });

    this.actionsButton = page.getByRole("button", {
      name: "Actions",
    });

    this.effectiveDialog = page.getByRole("dialog", {
      name: "Effective",
    });

    this.effectiveDatePicker = page.getByRole("combobox", {
      name: "Effective Date *",
    });

    this.reviewDatePicker = page.getByRole("combobox", {
      name: "Review Date *",
    });

    this.chooseYearButton = page.getByRole("button", {
      name: "Choose Year",
    });

    this.remarksTextbox = page.getByRole("textbox", {
      name: "Enter Remarks",
    });

    this.chooseFileButton = page.getByRole("button", {
      name: " Choose File",
      exact: true,
    });

    this.submitButton = page.getByRole("button", {
      name: "Submit",
    });
  }

  public async navigateToUsersMenu(): Promise<void> {
    await this.click(this.usersMenu);
  }

  public async openActions(): Promise<void> {
    await this.click(this.actionsButton);
  }

  public async waitForEffectiveDialog(): Promise<void> {
    await this.waitForVisible(this.effectiveDialog);
  }

  public async selectEffectiveDate(
    year?: string,
    month?: string,
    day?: string,
  ): Promise<void> {
    const currentDay = day ?? new Date().getDate().toString();
    const currentMonthInNumber = new Date().getMonth();
    const currentYear = year ?? new Date().getFullYear().toString();

    const date = new Date(2000, currentMonthInNumber);

    const currentMonthShort =
      month ??
      date.toLocaleString("default", {
        month: "short",
      });

    await this.click(this.effectiveDatePicker);
    await this.click(this.chooseYearButton);
    await this.click(this.page.getByText(currentYear, { exact: true }));
    await this.click(this.page.getByText(currentMonthShort, { exact: true }));
    await this.click(this.page.getByText(currentDay, { exact: true }).first());
  }

  public async selectReviewDate(
    year?: string,
    month?: string,
    day?: string,
  ): Promise<void> {
    const currentDay = day ?? new Date().getDate().toString();
    const currentMonthInNumber = new Date().getMonth();
    const currentYear = year ?? (new Date().getFullYear() + 2).toString();

    const date = new Date(2000, currentMonthInNumber);

    const currentMonthShort =
      month ??
      date.toLocaleString("default", {
        month: "short",
      });

    await this.click(this.reviewDatePicker);
    await this.click(this.chooseYearButton);
    await this.click(this.page.getByText(currentYear, { exact: true }));
    await this.click(this.page.getByText(currentMonthShort, { exact: true }));
    await this.click(this.page.getByText(currentDay, { exact: true }).first());
  }

  public async enterRemarks(remarks: string): Promise<void> {
    await this.fill(this.remarksTextbox, remarks);
  }

  public async uploadFile(filePath: string | string[]): Promise<void> {
    await this.attachDocument(
      () => this.click(this.chooseFileButton),
      filePath,
    );
  }
  public async submit(): Promise<void> {
    await this.click(this.submitButton);
  }

  public async makeDocumentEffective(
    data: IEffectiveDocumentData,
  ): Promise<void> {
    await this.click(this.usersMenu);
    await this.openActions();
    await this.waitForEffectiveDialog();

    await this.selectEffectiveDate(
      data.effectiveYear,
      data.effectiveMonth,
      data.effectiveDay,
    );

    await this.selectReviewDate(
      data.reviewYear,
      data.reviewMonth,
      data.reviewDay,
    );

    await this.enterRemarks(data.effectiveRemarks);

    if (data.sourceFile) await this.uploadFile(data.sourceFile);

    await this.submit();
  }
}
