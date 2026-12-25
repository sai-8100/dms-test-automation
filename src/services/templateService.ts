import type { Page } from "@playwright/test";
import { EFilterOptions } from "../components/filterComponent.js";
import { API_URL_PARTS } from "../pages/apiUrlParts.js";
import { SharedPage } from "../pages/sharedPages/sharedPages.js";
import { TemplateApprovalPage } from "../pages/templatePages/approvalPage.js";
import { TemplateCreationPage } from "../pages/templatePages/creationPage.js";
import type { Employee, IWorkflowStep } from "../utils/userManager.js";
import { getPasswordFromEnv } from "../utils/password.js";
import {
  ETemplateActions,
  type ITemplateMetaData,
} from "../workflows/templateWorkflow/templateWorkflow.js";
import type { TWorkflowAction } from "../workflows/workflowActionTypes.js";

const templateData = {
  templateName: "",
  aliasName: "",
  department: "",
  ccnNumber: "",
  documentType: "",
  sharedBuSelection: "No",
  sharedBus: "",
};

export class TemplateService {
  private readonly page: Page;

  private readonly creationPage: TemplateCreationPage;
  private readonly approvalPage: TemplateApprovalPage;
  private readonly sharedPages: SharedPage;

  constructor(page: Page) {
    this.page = page;
    this.creationPage = new TemplateCreationPage(page);
    this.approvalPage = new TemplateApprovalPage(page);
    this.sharedPages = new SharedPage(page);
  }

  get creationpage() {
    return this.creationPage;
  }

  get approvalpage() {
    return this.approvalPage;
  }

  async edit(name: string) {
    await this.sharedPages.filter.filterBy([
      {
        option: EFilterOptions.TemplateName,
        value: name,
      },
    ]);
    this.sharedPages.mainList.clickEdit(
      [API_URL_PARTS.template.GetFormJsonForWorkflow],
      name,
    );
  }

  async navigateToTemplateList_() {
    await this.creationPage.navigate();
  }

  async navigateToTemplateList() {
    await this.sharedPages.leftNavigation.navigateToMasters(
      "Template",
      API_URL_PARTS.template.GetTemplateMaster,
    );
  }

  async fillTemplateForm(data: ITemplateMetaData, workflowStep: IWorkflowStep) {
    await this.creationPage.openTemplateCreation();
    await this.creationPage.completeTemplateDetails(data);
    await this.creationPage.createAndContinue(
      workflowStep.action as ETemplateActions,
    );
  }

  async navigateToEditor(workflowStep: IWorkflowStep) {
    await this.creationPage.createAndContinue(
      workflowStep.action as ETemplateActions,
    );
  }

  async uploadAndSave(data: ITemplateMetaData) {
    await this.creationPage.uploadDocument(data.documentPath);
    await this.page.pause();
    await this.creationPage.saveAsDraft();
  }

  async assignUsersAndSubmit(usersData: Employee[], comment: string) {
    await this.creationPage.proceedToUserAssignment();
    await this.sharedPages.deleteComponent.performDelete([]);
    await this.creationPage.assignUsers(usersData);
    await this.submitTemplate(comment);
  }

  async submitTemplate(comment: string) {
    await this.creationPage.submitAssignments(comment);
  }

  async eSign(userDetails: Employee, action?: TWorkflowAction) {
    if (action === ETemplateActions.REVISION) {
      this.sharedPages.eSignPage.completeESignature({
        password: getPasswordFromEnv(),
        submissionUrl: [
          API_URL_PARTS.template.ReviseTemplate,
          API_URL_PARTS.template.GetFormJsonForWorkflow,
        ],
      });
    } else {
      await this.sharedPages.eSignPage.completeESignature({
        password: getPasswordFromEnv(),
        submissionUrl: API_URL_PARTS.template.DocumentTemplateSubmitWithFile,
        successConfirmationUrl: API_URL_PARTS.template.GetTemplateMaster,
      });
    }
  }

  async createTemplate(data: {
    metaData: ITemplateMetaData;
    usersData: Employee[];
    comment: string;
    userDetails: Employee;
    workflowStep: IWorkflowStep;
  }) {
    const { metaData, userDetails, comment, usersData, workflowStep } = data;

    await this.fillTemplateForm(metaData, workflowStep);

    await this.assignUsersAndSubmit(usersData, comment);

    await this.eSign(userDetails);
  }

  //Approval methods

  async verifyAndReview(
    data: ITemplateMetaData,
    workflowStep: IWorkflowStep,
    comment: string,
  ) {
    // await this.approvalPage.verifyFormDetails(data);
    await this.approvalPage.navigateToEditor();

    await this.approvalPage.submitReviewerResponse(
      workflowStep.action as ETemplateActions,
      comment,
    );
  }
}
