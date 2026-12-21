import type { Page } from "@playwright/test";
import { ApprovePage } from "../pages/documentTypePage/documentTypeApproval.js";
import { DocumentTypeDetailsPage } from "../pages/documentTypePage/documentTypeDetailsPage.js";
import { HeaderSelectionPage } from "../pages/documentTypePage/headerSelectionPage.js";
import { DocumentTypeNavigation } from "../pages/documentTypePage/navigation.js";
import { NumberFormatPage } from "../pages/documentTypePage/numberFormatPage.js";
import {
  UserAssignmentPage,
  type UserAssignmentData,
} from "../pages/documentTypePage/userAssignmentPage.js";
import type { Employee } from "../utils/userManager.js";
import type { IDocumentTypeMetaData } from "../workflows/documentTypeworkflow/documentTypeWorkflow.js";
import type { TWorkflowAction } from "../workflows/workflowActionTypes.js";

export class DocumentTypeService {
  readonly page: Page;

  private readonly navigationPage: DocumentTypeNavigation;
  private readonly documentTypeDetailsPage: DocumentTypeDetailsPage;
  private readonly documentTypeHeaderSelectionPage: HeaderSelectionPage;
  private readonly documentTypeNumberFormatPage: NumberFormatPage;
  private readonly documentTypeUserAssignmentPage: UserAssignmentPage;
  private readonly approvalPage: ApprovePage;

  constructor(page: Page) {
    this.page = page;
    this.navigationPage = new DocumentTypeNavigation(page);
    this.documentTypeDetailsPage = new DocumentTypeDetailsPage(page);
    this.documentTypeHeaderSelectionPage = new HeaderSelectionPage(page);
    this.documentTypeNumberFormatPage = new NumberFormatPage(page);
    this.documentTypeUserAssignmentPage = new UserAssignmentPage(page);
    this.approvalPage = new ApprovePage(page);
  }

  get navigation(): DocumentTypeNavigation {
    return this.navigationPage;
  }

  get detailsPage(): DocumentTypeDetailsPage {
    return this.documentTypeDetailsPage;
  }

  get headerSelectionPage(): HeaderSelectionPage {
    return this.documentTypeHeaderSelectionPage;
  }

  get numberFormatPage(): NumberFormatPage {
    return this.documentTypeNumberFormatPage;
  }

  get userAssignmentPage(): UserAssignmentPage {
    return this.documentTypeUserAssignmentPage;
  }

  get approval(): ApprovePage {
    return this.approvalPage;
  }

  async navigateToDocumentType(): Promise<void> {
    await this.navigation.navigateToDocumentType();
  }

  async fillMainDetailsForm(details: IDocumentTypeMetaData): Promise<void> {
    await this.detailsPage.clickCreateDocumentType();
    if (details.verification === "Yes")
      await this.detailsPage.verifyMandatoryFields();
    await this.detailsPage.fillMainDetails(details);
    await this.detailsPage.goToNextStep({
      numberFormatRequired: details.numberFormatRequired,
      headerRequired: details.headerRequired,
    });
  }

  async configureHeaderSelection(data: IDocumentTypeMetaData): Promise<void> {
    await this.headerSelectionPage.configureCoverPageHeaders(
      data.coverPageDesign,
    );

    await this.headerSelectionPage.configureSubseqentPageHeaders(
      data.subsequentPageDesign,
    );

    await this.headerSelectionPage.viewFinalPreview();

    await this.headerSelectionPage.goToNextStep(data.numberFormatRequired);
  }

  async configureNumberFormat(data: IDocumentTypeMetaData): Promise<void> {
    if (data.verification === "Yes")
      await this.numberFormatPage.verifyMadatoryFields();
    await this.numberFormatPage.configureNumberFormat(data);
    await this.numberFormatPage.verifySelectedFormat(data.formats);
    await this.numberFormatPage.goToAssignUsers();
  }

  async handleSubmission(data: UserAssignmentData): Promise<void> {
    if (data.approvalRequired === "Yes") {
      await this.userAssignmentPage.configureUserAssignments(data);
    } else {
      await this.userAssignmentPage.submitWithoutApproval({
        comment: data.comments,
        password: data.password,
      });
    }
  }

  async performAction(data: { action: TWorkflowAction; comments: string }) {
    const { action, comments } = data;
    await this.approvalPage.performAction({ action, comments });
  }

  async modifyUsers(approvers: Employee[], comments: string) {
    await this.userAssignmentPage.modifyUsers(approvers, comments);
  }
}
