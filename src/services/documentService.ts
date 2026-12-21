import type { Page, Response } from "@playwright/test";
import { Spinner, SpinnerType } from "../components/spinnerComponent.js";
import { ActivateDocumentPage } from "../pages/document/activateDocument.js";
import { AdditionalDocumentPage } from "../pages/document/additionalDocumentPage.js";
import { DocumentApproval } from "../pages/document/documentApproval.js";
import { DocumentCreationPage } from "../pages/document/documentCreationPage.js";
import { EffectiveDocumentPage } from "../pages/document/effectiveDocumentPage.js";
import { MainDetailsPage } from "../pages/document/mainDetailsPage.js";
import { DocumentNavigationPage } from "../pages/document/navigation.js";
import { ReferenceDocumentPage } from "../pages/document/referenceDocumentPage.js";
import {
  UserAssignmentPage,
  type IDocumentUsersAssignmentData,
} from "../pages/document/userManagement.js";
import { DocumentWithdrawalPage } from "../pages/document/withdrawalPage.js";
import { SharedPage } from "../pages/sharedPages/sharedPages.js";
import { EmployeeRole, type Employee } from "../utils/userManager.js";
import type {
  IAdditionalDocumentMetaData,
  IDocumentMetaData,
  IReferenceDocumentMetaData,
} from "../workflows/documentWorkflow/documentWorkflow.js";
import type { TWorkflowAction } from "../workflows/workflowActionTypes.js";

export class DocumentService {
  private readonly navigation: DocumentNavigationPage;
  private readonly mainDetail: MainDetailsPage;
  private readonly docCreation: DocumentCreationPage;
  private readonly additionalDoc: AdditionalDocumentPage;
  private readonly reference: ReferenceDocumentPage;
  private readonly users: UserAssignmentPage;
  private readonly approval: DocumentApproval;
  private readonly activate: ActivateDocumentPage;
  private readonly effective: EffectiveDocumentPage;
  private readonly withdraw: DocumentWithdrawalPage;

  private readonly sharedPage: SharedPage;

  constructor(protected readonly page: Page) {
    this.navigation = new DocumentNavigationPage(page);
    this.mainDetail = new MainDetailsPage(page);
    this.docCreation = new DocumentCreationPage(page);
    this.additionalDoc = new AdditionalDocumentPage(page);
    this.reference = new ReferenceDocumentPage(page);
    this.users = new UserAssignmentPage(page);
    this.approval = new DocumentApproval(page);
    this.activate = new ActivateDocumentPage(page);
    this.effective = new EffectiveDocumentPage(page);
    this.withdraw = new DocumentWithdrawalPage(page);

    this.sharedPage = new SharedPage(page);
  }

  // Getters

  get usersAssignmentPage() {
    return this.users;
  }

  get mainDetailPage() {
    return this.mainDetail;
  }

  get documentCreationPage() {
    return this.docCreation;
  }

  get documentApprovalPage() {
    return this.approval;
  }

  get activateDocumentPage() {
    return this.activate;
  }

  get effectiveDocumentPage() {
    return this.effective;
  }

  get additionalDocumentPage() {
    return this.additionalDoc;
  }

  get referenceDocumentPage() {
    return this.reference;
  }

  async navigateToTransactionList(): Promise<Response[]> {
    return await this.navigation.navigateToTransactionList();
  }

  async populateMainDetails(data: IDocumentMetaData) {
    await this.mainDetail.navigateToDocumentInitiation();
    await this.mainDetail.fillMainDetails(data.mainDetailsData);
  }

  async createDocument(data: IDocumentMetaData) {
    await this.docCreation.uploadDocument(data.documentData.filePath);
    await this.docCreation.saveAsDraft();
  }

  async addAdditionalDoc(data: IDocumentMetaData) {
    await this.additionalDoc.navigate();
    await this.additionalDoc.deleteAddedAdditionalDocuments();
    await this.additionalDoc.createAdditionalDocument(
      data.additionalDocumentData,
    );
    await this.additionalDoc.viewCreatedAdditionalDocument(
      data.additionalDocumentData,
    );
  }

  async viewCreatedAdditionalDocuments(
    additionalDocuments: IAdditionalDocumentMetaData[],
  ) {
    await this.additionalDoc.viewCreatedAdditionalDocument(additionalDocuments);
  }

  async deleteAddedAdditionalDocuments() {
    await this.additionalDoc.deleteAddedAdditionalDocuments();
  }

  async attachReferences(data: IReferenceDocumentMetaData) {
    await this.reference.openReferenceDocuments();
    await this.reference.deleteReferenceDocument();
    await this.reference.uploadReferenceDocument(
      data.referenceDocumentFilePaths,
    );
    await this.reference.addReferenceLink(data.referenceLinks);
    await this.reference.openReferenceDocumentSection();
    await this.reference.viewReferenceDocument(data);
  }

  async assignUsersAndSubmit(data: IDocumentUsersAssignmentData) {
    await this.users.openUsersSection();
    await Spinner.waitForSpinner(this.page);
    await this.users.deleteUser();
    await this.users.assignUser(data);
  }

  async performAction(data: { action: TWorkflowAction; comment: string }) {
    await this.docCreation.navigateToDocumentCreation();
    await this.approval.performAction(data.action, data.comment);
  }

  async approvalAdditionalDocPreview(adData: IAdditionalDocumentMetaData[]) {
    await this.docCreation.navigateToDocumentCreation();
    await this.additionalDoc.navigate();
    await this.additionalDoc.viewCreatedAdditionalDocument(adData);
  }

  async approvalReferenceDocumentsPreview(refData: IReferenceDocumentMetaData) {
    await this.reference.openReferenceDocuments();
    await this.reference.viewReferenceDocument(refData);
  }

  async reviewSelectedUsers(usersData: Record<string, Employee>) {
    if (typeof usersData !== "object" && usersData === null)
      throw new Error(`Received users data is not an object or it's null`);

    if (Object.values(usersData).length === 0)
      throw new Error(`Received empty users data`);

    await this.users.openUsersSection(2);
    await this.users.verifySelectedUsers(
      Object.values(usersData).filter(
        (user) =>
          user.role !== EmployeeRole.Author &&
          user.role !== EmployeeRole.Controller,
      ),
    );
  }

  async activateDocument(data: {
    action: TWorkflowAction;
    option: "Yes" | "No";
    comment: string;
  }) {
    await this.activate.navigateToTrainingMenu();
    await this.activate.selectTrainingSetup(data.option);
    await this.activate.activate(data.action, data.comment);
  }

  async effectiveDocument(
    remarks: string,
    trainingCopiesFilePath?: string | string[],
  ) {
    await this.effective.makeDocumentEffective({
      effectiveRemarks: remarks,
      sourceFile: trainingCopiesFilePath,
    });
  }

  async initiateWithdraw(users: Employee[], comments: string) {
    await this.withdraw.initiateWithdrawal(users, comments);
  }

  async loginAndNavigateToTransaction(userDetails: Employee) {
    await this.sharedPage.loginPage.loginAndNavigateToDashboard(userDetails);
    await this.navigation.navigateToTransactionList();
  }
}
