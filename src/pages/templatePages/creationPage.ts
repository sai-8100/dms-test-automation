import type { Locator, Page } from "@playwright/test";

import type { Employee, IWorkflowStep } from "../../utils/userManager.js";
import {
  ETemplateActions,
  type ITemplateMetaData,
} from "../../workflows/templateWorkflow/templateWorkflow.js";
import { API_URL_PARTS } from "../apiUrlParts.js";
import { BasePage } from "../basePage/basePage.js";
import { SharedPage } from "../sharedPages/sharedPages.js";
import type { TWorkflowAction } from "../../workflows/workflowActionTypes.js";

export type TTemplateDetails = {
  templateName: string;
  aliasName: string;
  department: string;
  ccnNumber: string;
  documentType: string;
  sharedBuSelection: "Yes" | "No";
  sharedBus: string;
};

export class TemplateCreationPage extends BasePage {
  private readonly sharedPages: SharedPage;

  private readonly mastersMenu: Locator;

  private readonly createTemplateButton: Locator;

  private readonly templateNameTextbox: Locator;
  private readonly aliasNameTextbox: Locator;
  private readonly departmentDropdown: Locator;
  private readonly ccnNumberTextbox: Locator;
  private readonly documentTypeDropdown: Locator;
  private readonly sharedBuSelectionDropdown: Locator;
  private readonly sharedBus: Locator;

  private readonly createAndNextButton: Locator;
  private readonly openDocumentButton: Locator;
  private readonly saveAsDraftButton: Locator;
  private readonly nextAndAssignUserButton: Locator;

  private readonly assignUsersDialog: Locator;
  private readonly roleDropdown: Locator;
  private readonly assignmentDepartmentDropdown: Locator;
  private readonly usersDropdown: Locator;
  private readonly addButton: Locator;
  private readonly commentsTextbox: Locator;
  private readonly submitButton: Locator;

  private readonly nextButton: Locator;

  constructor(page: Page) {
    super(page);

    this.sharedPages = new SharedPage(page);

    this.mastersMenu = page.getByTitle("Masters");

    this.createTemplateButton = page.getByRole("button", {
      name: "Create Template",
    });

    this.templateNameTextbox = page.getByRole("textbox", {
      name: "Enter Template Name",
    });

    this.aliasNameTextbox = page.getByRole("textbox", {
      name: "Enter Alias Name",
    });

    this.departmentDropdown = page.locator(".p-multiselect-trigger");

    this.ccnNumberTextbox = page.getByRole("textbox", {
      name: "Enter CCN No.",
    });

    this.documentTypeDropdown = page.getByRole("button", {
      name: "Select Document Type",
    });

    this.sharedBuSelectionDropdown = page
      .getByRole("button", {
        name: "Enter dropdown",
      })
      .nth(0);

    this.sharedBus = page
      .getByRole("button", {
        name: "Enter dropdown",
      })
      .nth(1);

    this.createAndNextButton = page.getByRole("button", {
      name: "Create & Next",
    });

    this.openDocumentButton = page.getByRole("button", {
      name: "Open",
    });

    this.saveAsDraftButton = page.getByRole("button", {
      name: "Save As Draft",
    });

    this.nextAndAssignUserButton = page.getByRole("button", {
      name: "Next & Assign User",
    });

    this.assignUsersDialog = page.getByRole("dialog", {
      name: "Assign Users",
    });

    this.roleDropdown = this.assignUsersDialog.getByRole("button", {
      name: "Enter role",
    });

    this.assignmentDepartmentDropdown = this.assignUsersDialog.getByRole(
      "button",
      {
        name: "Enter dropdown",
      },
    );

    this.usersDropdown = this.assignUsersDialog.getByRole("button", {
      name: "Enter users",
    });

    this.addButton = this.assignUsersDialog.getByRole("button", {
      name: "Add",
    });

    this.commentsTextbox = this.assignUsersDialog.getByRole("textbox", {
      name: "Enter comments",
    });

    this.submitButton = this.assignUsersDialog.getByRole("button", {
      name: "Submit",
    });

    this.nextButton = page.getByRole("button", {
      name: "Next",
    });
  }

  async navigate() {
    await this.performAndWaitForResponses({
      action: () => this.click(this.mastersMenu),
      matchers: [API_URL_PARTS.template.GetTemplateMaster],
      callerMethod: "Navigate to Template Master",
    });
  }

  public async openTemplateCreation(): Promise<void> {
    await this.performAndWaitForResponses({
      action: async () => {
        await this.click(this.createTemplateButton);
      },
      matchers: [
        API_URL_PARTS.template.GetFormJsonForWorkflow,
        API_URL_PARTS.template.GetDocumentTypesForDropDown,
        API_URL_PARTS.template.GetAllDepartments,
      ],
      callerMethod: this.openTemplateCreation.name,
    });

    await this.waitForVisible(this.templateNameTextbox);
  }

  public async enterTemplateName(templateName: string): Promise<void> {
    await this.fill(this.templateNameTextbox, templateName);
  }

  public async enterAliasName(aliasName: string): Promise<void> {
    await this.fill(this.aliasNameTextbox, aliasName);
  }

  public async selectDepartment(department: string[]): Promise<void> {
    await this.selectDropdownOption(
      this.departmentDropdown,
      department,
      true,
      false,
    );
  }

  public async enterCcnNumber(ccnNumber: string): Promise<void> {
    await this.fill(this.ccnNumberTextbox, ccnNumber);
  }

  public async selectDocumentType(documentType: string): Promise<void> {
    await this.selectDropdownOption(this.documentTypeDropdown, [documentType]);
  }

  public async selectSharedBus(
    isSharedBuRequired: "Yes" | "No",
  ): Promise<void> {
    await this.selectDropdownOption(this.sharedBuSelectionDropdown, [
      isSharedBuRequired,
    ]);
  }

  public async selectLocation(location: string): Promise<void> {
    await this.selectDropdownOption(this.sharedBus, [location]);
  }

  public async completeTemplateDetails(
    details: ITemplateMetaData,
  ): Promise<void> {
    await this.enterTemplateName(details.templateName);
    await this.enterAliasName(details.aliasName);
    await this.selectDepartment(details.department);
    await this.enterCcnNumber(details.ccnNumber);
    await this.selectDocumentType(details.documentType);
    await this.selectSharedBus(details.sharedBuSelection);

    if (details.sharedBuSelection === "Yes") {
      await this.selectLocation(details.sharedBus);
    }
  }

  public async createAndContinue(action: TWorkflowAction): Promise<void> {
    await this.performAndWaitForResponses({
      action: async () => {
        action === ETemplateActions.CREATION ||
        action === ETemplateActions.MODIFY
          ? await this.click(this.createAndNextButton)
          : await this.click(this.nextButton);
      },
      matchers: [
        API_URL_PARTS.template.DocumentConsolidated,
        API_URL_PARTS.template.DocumentEditorImport,
      ],
      callerMethod: this.createAndContinue.name,
    });

    await this.waitForVisible(this.openDocumentButton);
  }

  public async uploadDocument(filePath: string): Promise<void> {
    await this.performAndWaitForResponses({
      action: async () => {
        await this.attachDocument(async () => {
          await this.click(this.openDocumentButton);
        }, filePath);
      },
      matchers: [
        API_URL_PARTS.template.OpenAndMergeDocuments,
        API_URL_PARTS.template.DocumentEditorImport,
      ],
      callerMethod: this.uploadDocument.name,
    });
  }

  public async saveAsDraft(): Promise<void> {
    await this.performAndWaitForResponses({
      action: async () => {
        await this.click(this.saveAsDraftButton);
      },
      matchers: [
        API_URL_PARTS.template.DocumentTemplateSubmitWithFile,
        API_URL_PARTS.template.DocumentEditorImport,
      ],
      callerMethod: this.saveAsDraft.name,
    });
  }

  public async proceedToUserAssignment(): Promise<void> {
    await this.performAndWaitForResponses({
      action: async () => {
        await this.click(this.nextAndAssignUserButton);
      },
      matchers: [
        API_URL_PARTS.template.GetDepartmentsForDropdown,
        API_URL_PARTS.template.GetRolesForDropdown,
      ],
      callerMethod: this.proceedToUserAssignment.name,
    });

    await this.waitForVisible(this.assignUsersDialog);
  }

  public async assignUser(assignment: Employee): Promise<void> {
    await this.selectDropdownOption(
      this.roleDropdown,
      [assignment.role],
      false,
    );

    await this.performAndWaitForResponses({
      action: async () => {
        await this.selectDropdownOption(
          this.assignmentDepartmentDropdown,
          [assignment.deptName],
          false,
          false,
        );
      },
      matchers: [
        {
          request: API_URL_PARTS.template.GetEmployeesByRoleAndDepartment,

          response: (response) =>
            response
              .url()
              .includes(
                API_URL_PARTS.template.GetEmployeesByRoleAndDepartment,
              ) && response.status() === 200,
        },
      ],
      callerMethod: this.assignUser.name,
    });

    await this.selectDropdownOption(
      this.usersDropdown,
      [assignment.userName],
      false,
    );

    await this.click(this.addButton);
  }

  public async assignUsers(assignments: Employee[]): Promise<void> {
    for (const assignment of assignments) {
      await this.assignUser(assignment);
    }
  }

  public async deleteAssignment(): Promise<void> {
    const firstDeleteButton = this.assignUsersDialog
      .getByTitle("Delete")
      .first();

    await this.click(firstDeleteButton);
  }

  public async submitAssignments(comment: string): Promise<void> {
    await this.fill(this.commentsTextbox, comment);
    await this.click(this.submitButton);
  }

  public async createTemplate(
    details: ITemplateMetaData,
    workflowStep: IWorkflowStep,
  ): Promise<void> {
    await this.openTemplateCreation();
    await this.completeTemplateDetails(details);
    await this.createAndContinue(workflowStep.action as ETemplateActions);
    await this.uploadDocument(details.documentPath);
    await this.saveAsDraft();
  }

  public async completeESign(password: string): Promise<void> {
    await this.sharedPages.eSignPage.completeESignature({
      password,
      submissionUrl: API_URL_PARTS.template.DocumentTemplateSubmitWithFile,
      successConfirmationUrl: API_URL_PARTS.template.GetTemplateMaster,
    });
  }
}
