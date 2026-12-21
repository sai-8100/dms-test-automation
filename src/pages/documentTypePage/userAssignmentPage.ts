import type { Locator, Page } from "@playwright/test";
import { DeleteComponent } from "../../components/deleteComponent.js";
import type { Employee } from "../../utils/userManager.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";

export interface UserAssignmentData {
  approvers?: Employee[];
  comments: string;
  approvalRequired: "Yes" | "No";
  password: string;
}

export class UserAssignmentPage extends BasePage {
  readonly approverRequiredDropdown: Locator;

  readonly roleDropdown: Locator;
  readonly departmentDropdown: Locator;
  readonly usersDropdown: Locator;

  readonly dropdownFilter: Locator;

  readonly addButton: Locator;

  readonly commentsTextbox: Locator;

  readonly submitButton: Locator;

  readonly eSignDialog: Locator;
  readonly passwordTextbox: Locator;
  readonly confirmationSubmitButton: Locator;

  readonly successDialog: Locator;
  readonly okBtn: Locator;

  private readonly deleteComponent: DeleteComponent;

  constructor(page: Page) {
    super(page);

    this.deleteComponent = new DeleteComponent(page);

    this.approverRequiredDropdown = page.getByRole("button", {
      name: "Select Approver Required",
    });

    this.roleDropdown = page.getByRole("button", {
      name: "Enter role",
    });

    this.departmentDropdown = page.getByRole("button", {
      name: "Select Department",
    });

    this.usersDropdown = page.getByRole("button", {
      name: "Enter users",
    });

    this.dropdownFilter = page.locator(".p-dropdown-filter");

    this.addButton = page.getByRole("button", {
      name: "Add",
    });

    this.commentsTextbox = page.getByRole("textbox", {
      name: "Enter comments",
    });

    this.submitButton = page.getByRole("button", {
      name: "Submit",
    });

    this.eSignDialog = page.getByRole("dialog", { name: "E-Signature" });

    this.passwordTextbox = this.eSignDialog.getByRole("textbox", {
      name: "Password",
    });

    this.confirmationSubmitButton = this.eSignDialog.getByRole("button", {
      name: "Submit",
    });

    this.successDialog = this.page.getByRole("dialog", { name: "Success" });

    this.okBtn = this.successDialog.getByRole("button", { name: "OK" });
  }

  async selectApproverRequired(value: "Yes" | "No"): Promise<void> {
    await this.selectDropdownOption(this.approverRequiredDropdown, [value]);
  }

  async selectRole(role: string): Promise<void> {
    await this.selectDropdownOption(this.roleDropdown, [role]);
  }

  async selectDepartment(department: string): Promise<void> {
    await this.selectDropdownOption(this.departmentDropdown, [department]);
  }

  async selectUser(user: string): Promise<void> {
    await this.selectDropdownOption(this.usersDropdown, [user]);
  }

  async userAssignment(assignment: Employee): Promise<void> {
    await this.selectRole(assignment.role);

    await this.performAndWaitForResponses({
      action: () => this.selectDepartment(assignment.deptName),
      matchers: [
        {
          request: API_URL_PARTS.documentTypes.getEmployeesByRoleAndDepartment,
          response: (res) =>
            res
              .url()
              .includes(
                API_URL_PARTS.documentTypes.getEmployeesByRoleAndDepartment,
              ) && res.status() === 200,
        },
      ],
      callerMethod: "addAssignment",
    });

    await this.selectUser(assignment.userName);

    await this.click(this.addButton);
  }

  async enterComments(comments: string): Promise<void> {
    await this.fill(this.commentsTextbox, comments);
  }

  async submit(): Promise<void> {
    await this.click(this.submitButton);
  }

  async acceptSuccess(): Promise<void> {
    await this.waitForVisible(this.successDialog);
    await this.click(this.okBtn);
  }

  async confirmSubmission(password: string): Promise<void> {
    await this.fill(this.passwordTextbox, password);

    const responses = await this.performAndWaitForResponses({
      action: () => this.click(this.confirmationSubmitButton),
      matchers: [
        API_URL_PARTS.shared.validateEsign,
        API_URL_PARTS.documentTypes.submit,
      ],
      callerMethod: "confirmSubmission",
    });

    await this.acceptSuccess();
  }

  async configureUserAssignments(data: UserAssignmentData): Promise<void> {
    await this.performAndWaitForResponses({
      action: () => this.selectApproverRequired("Yes"),
      matchers: [
        API_URL_PARTS.shared.getDepartmentsForDropdown,
        API_URL_PARTS.shared.getRolesForDropdown,
      ],
      callerMethod: "configureUserAssignments",
    });

    if (!data.approvers || data.approvers.length === 0)
      throw new Error(
        `Received empty approvers data, required users to fill out the users assignment form`,
      );

    for (const approver of data.approvers) {
      await this.userAssignment(approver);
    }

    await this.enterComments(data.comments);
    await this.submit();
  }

  async submitWithoutApproval(data: { comment: string; password: string }) {
    await this.selectDropdownOption(this.approverRequiredDropdown, ["No"]);
    await this.enterComments(data.comment);
    await this.submit();
  }

  async deleteUsers() {
    await this.deleteComponent.performDelete([
      API_URL_PARTS.documentTypes.deleteApprovalRow,
    ]);
  }

  async modifyUsers(approvers: Employee[], comments: string) {
    await this.deleteUsers();

    for (const approver of approvers) {
      await this.userAssignment(approver);
    }

    await this.enterComments(comments);

    await this.submit();
  }
}
