import type { Locator, Page } from "@playwright/test";
import { DeleteComponent } from "../../components/deleteComponent.js";
import { Spinner, SpinnerType } from "../../components/spinnerComponent.js";
import type { Employee } from "../../utils/userManager.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export interface IDocumentUsersAssignmentData {
  businessUnit: string;
  approvers: Employee[];
  comment: string;
}

export interface IApproversData {
  role: string;
  department: string;
  user: string;
}

export class UserAssignmentPage extends BasePage {
  readonly usersMenu: Locator;

  readonly businessUnitDropdown: Locator;
  readonly roleDropdown: Locator;
  readonly departmentDropdown: Locator;
  readonly usersDropdown: Locator;

  readonly searchableInput: Locator;

  readonly addButton: Locator;
  readonly commentsInput: Locator;
  readonly submitButton: Locator;

  private readonly deleteComponent: DeleteComponent;

  constructor(page: Page) {
    super(page);

    this.usersMenu = page.getByRole("menuitem", {
      name: "Users",
    });

    this.businessUnitDropdown = page.getByRole("button", {
      name: "Select Business Unit",
    });

    this.roleDropdown = page.getByRole("button", {
      name: "Select Role",
    });

    this.departmentDropdown = page.getByRole("button", {
      name: "Select Department",
    });

    this.usersDropdown = page.getByRole("button", {
      name: "Select Users",
    });

    this.searchableInput = page.getByRole("textbox").nth(5);

    this.addButton = page.getByRole("button", {
      name: "Add",
    });

    this.commentsInput = page.getByRole("textbox", {
      name: "Enter Comments",
    });

    this.submitButton = page.getByRole("button", {
      name: "Submit",
    });

    this.deleteComponent = new DeleteComponent(this.page);
  }

  async openUsersSection(authorLevel?: number): Promise<void> {
    if (authorLevel === 2) {
      await this.click(this.usersMenu);
      return;
    }

    await this.performAndWaitForResponses({
      action: () => this.click(this.usersMenu),
      matchers: [
        API_URL_PARTS.documents.getBusinessUnitsByOrganizationId,
        API_URL_PARTS.shared.getDepartmentsForDropdown,
        API_URL_PARTS.shared.getRolesForDropdown,
      ],
      callerMethod: "openUsersSection",
    });
  }

  async selectBusinessUnit(businessUnit: string): Promise<void> {
    await this.selectDropdownOption(this.businessUnitDropdown, [businessUnit]);
  }

  async selectRole(role: string): Promise<void> {
    await this.selectDropdownOption(this.roleDropdown, [role]);
  }

  async selectDepartment(department: string): Promise<void> {
    const BuAPI =
      API_URL_PARTS.documents.getEmployeesByBusinessUnitRoleAndDepartment;
    // const responses = await this.performAndWaitForResponses({
    //   action: () =>
    //     this.selectDropdownOption(this.departmentDropdown, [department]),
    //   matchers: [
    //     {
    //       request: (req) => req.url().includes(BuAPI),
    //       response: (response) =>
    //         response.url().includes(BuAPI) && response.status() === 200,
    //       description:
    //         "GetEmployeesByBusinessUnitAndRoleAndDepartmentAsync API call",
    //     },
    //   ],
    //   callerMethod: "selectDepartment",
    // });

    // const jsonRes = await responses[0].json();

    // const responseObj = (jsonRes as { responseObject: unknown }).responseObject;

    // if (responseObj !== null && Array.isArray(responseObj)) {
    //   if (responseObj.length === 0) {
    //     throw new Error(
    //       `No users found for the selected business unit, role, and department combination.`,
    //     );
    //   }
    // }

    await this.selectDropdownOption(this.departmentDropdown, [department]);

    await Spinner.waitForSpinner(this.page);
  }

  async selectUser(userName: string): Promise<void> {
    await this.selectDropdownOption(this.usersDropdown, [userName]);
  }

  async addUser(): Promise<void> {
    await this.performAndWaitForRequests(
      () => this.click(this.addButton),
      [API_URL_PARTS.documents.addUser],
    );
  }

  async enterComments(comments: string): Promise<void> {
    await this.assertVisible(this.commentsInput);
    await this.fill(this.commentsInput, comments);
  }

  async submit(): Promise<void> {
    await this.click(this.submitButton);
  }

  async selectApprovers(approvers: Employee[]) {
    for (const approver of approvers) {
      await this.selectRole(approver.role);
      await this.selectDepartment(approver.deptName);
      await this.selectUser(approver.userName);
      await this.addUser();
    }
  }

  async assignUser(data: IDocumentUsersAssignmentData): Promise<void> {
    await this.selectBusinessUnit(data.businessUnit);
    await this.selectApprovers(data.approvers);
  }

  async enterCommentsAndSubmit(comment: string) {
    await this.enterComments(comment);
    await this.submit();
  }

  async deleteUser() {
    await this.deleteComponent.performDelete([
      API_URL_PARTS.documents.deleteUser,
    ]);
  }

  async verifySelectedUsers(users: Employee[]) {
    for (const user of users) {
      const row = this.page.getByRole("row", {
        name: `${user.role} ${user.deptName} ${user.userName}`,
      });

      await this.assertVisible(row);
    }
  }
}
