import type { Locator, Page } from "@playwright/test";
import { BasePage } from "../pages/basePage/basePage.js";
import type { Employee } from "../utils/userManager.js";
import type { TWorkflowAction } from "../workflows/workflowActionTypes.js";
import { DeleteComponent } from "./deleteComponent.js";
import { Spinner } from "./spinnerComponent.js";

export class UserAssignmentComponent extends BasePage {
  private readonly userAssignmentDialog: Locator;

  private readonly roleDropdown: Locator;
  private readonly departmentDropdown: Locator;
  private readonly usersDropdown: Locator;
  private readonly addButton: Locator;

  private readonly nextButton = this.page.getByRole("button", {
    name: "Next",
  });

  private readonly selectActionTypeButton = this.page.getByRole("button", {
    name: "Select Action Type",
  });

  private readonly reviewOption = this.page.getByRole("option", {
    name: "Review",
  });

  private readonly commentsInput = this.page.getByRole("textbox", {
    name: "Enter Comments",
  });

  private readonly submitButton = this.page.getByRole("button", {
    name: "Submit",
  });

  private readonly deleteComp: DeleteComponent;

  constructor(page: Page) {
    super(page);

    this.userAssignmentDialog = page.getByRole("dialog");

    this.roleDropdown = page.getByRole("button", {
      name: "Select Role",
    });

    this.departmentDropdown = page.getByRole("button", {
      name: "Select Department",
    });

    this.usersDropdown = page.getByRole("button", {
      name: "Select Users",
    });

    this.addButton = page.getByRole("button", {
      name: "Add",
      exact: true,
    });

    this.deleteComp = new DeleteComponent(page);
  }

  public async assignUsers(users: Employee[]) {
    await this.assertVisible(this.userAssignmentDialog);

    await this.retry(
      "Deleting if any users already exists",
      () => this.deleteComp.performDelete([]),
      3,
    );

    for (const user of users) {
      await this.assignUser(user);
    }
  }

  public async assignUser(user: Employee): Promise<void> {
    await Spinner.waitForSpinner(this.page);

    for (const locator of [
      this.roleDropdown,
      this.page.getByRole("button", { name: "Enter dropdown" }).first(),
    ]) {
      if (await locator.isVisible()) {
        await this.selectDropdownOption(locator, [user.role]);
        break;
      }
    }

    await Spinner.waitForSpinner(this.page);

    for (const locator of [
      this.departmentDropdown,
      this.page.getByRole("button", { name: "Enter dropdown" }).nth(1),
    ]) {
      if (await locator.isVisible()) {
        await this.selectDropdownOption(locator, [user.deptName]);
        break;
      }
    }

    await Spinner.waitForSpinner(this.page);

    for (const locator of [
      this.usersDropdown,
      this.page.getByRole("button", { name: "Enter dropdown" }).nth(2),
    ]) {
      if (await locator.isVisible()) {
        await this.selectDropdownOption(locator, [user.userName]);
        break;
      }
    }

    // await this.selectDropdownOption(this.usersDropdown, [user.userName]);

    await this.click(this.addButton);
  }

  async approveDocument(
    comments: string,
    action: TWorkflowAction,
  ): Promise<void> {
    await this.click(this.nextButton);

    await this.assertVisible(this.page.getByRole("dialog"));

    for (const locator of [
      this.selectActionTypeButton,
      this.page.getByRole("button", { name: "Enter dropdown" }),
    ]) {
      if (await locator.isVisible()) {
        await this.selectDropdownOption(locator, [action]);
        break;
      }
    }

    for (const locator of [
      this.commentsInput,
      this.page.getByRole("textbox", { name: "Enter input" }),
    ]) {
      if (await locator.isVisible()) {
        await this.fill(locator, comments);
        break;
      }
    }

    await this.click(this.submitButton);
  }
}
