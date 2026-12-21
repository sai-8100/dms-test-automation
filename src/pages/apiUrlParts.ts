export const API_URL_PARTS = {
  authentication: {
    login: "Auth/login",
    profilePicture: "Master/GetProfilePicture",
  },
  shared: {
    validateEsign: "ValidateEsign",
    getDepartmentsForDropdown: "GetDepartmentsForDropdown",
    getRolesForDropdown: "GetRolesForDropdown",
    getHistory: "GetHistory",
  },
  template: {
    //Template Name Url
    templateNameUrl:
      "https://zvdms-api-dev.azurewebsites.net/api/Master/CheckTemplateName?templateName",

    // Template Creation Page
    GetFormJsonForWorkflow: "GetFormJsonForWorkflow",
    GetDocumentTypesForDropDown: "GetDocumentTypesForDropDown",
    GetAllDepartments: "GetAllDepartments",
    GetSharedBusinessUnitsForDropDown: "GetSharedBusinessUnitsForDropDown",
    CheckTemplateName: "CheckTemplateName",

    //
    TemplateNameFullUrl: "",

    // Document Page
    DocumentConsolidated: "Document/consolidated",
    DocumentEditorImport: "documenteditor/Import",

    // Document Upload
    OpenAndMergeDocuments: "OpenAndMergeDocuments",

    // Save As Draft
    DocumentTemplateSubmitWithFile: "DocumentTemplateSubmitWithFile",

    // User Assignment Page
    GetDepartmentsForDropdown: "GetDepartmentsForDropdown",
    GetApprovalDataRows: "GetApprovalDataRows",
    GetRolesForDropdown: "GetRolesForDropdown",

    // Department Selection
    GetEmployeesByRoleAndDepartment: "GetEmployeesByRoleAndDepartment",

    // Add Approver/Reviewer
    AddApprovalDataRow: "AddApprovalDataRow",

    // E-Signature
    ValidateEsign: "ValidateEsign",

    // Post Submission
    GetTemplateMaster: "GetTemplateMaster",

    ReviseTemplate: "ReviseTemplate",
  },
  documents: {
    GetDynamicheaderfieldsbasedDocumenttypeid:
      "GetDynamicheaderfieldsbasedDocumenttypeid",
    ReviseQMSDocument: "ReviseQMSDocument",
    getFormValuesByPublicId: "GetFormValuesByPublicId",
    getFormJsonForWorkflow: "GetFormJsonForWorkflow",
    getUserDefaultDepartments: "GetUserDefaultDepartments",
    getDocumentTypesForDropdown: "GetDocumentTypesForDropDown",
    getTemplatesForDropdown: "GetTemplatesForDropDown",
    initiationSubmit: "DocumentInitiationSubmit",
    getDmsListCommon: "GetDmsListCommon",
    getQmsAdditionalDocuments: "GetQMSAdditionalDocuments",
    consolidated: "Document/consolidated",
    editorImport: "documenteditor/Import",
    openAndMerge: "Document/OpenAndMergeDocuments",
    qmsAdditionalDocumentSubmit: "QMSAdditionalDocSubmitWithFile",
    generatePdf: "Document/GeneratePDF",
    attachments: "Document/attachments",
    deleteAdditionalDocuments: "Document/DeleteAdditionalDocs",
    getBusinessUnitsByOrganizationId: "GetBusinessUnitsByOrganizationId",
    getEmployeesByBusinessUnitRoleAndDepartment:
      "GetEmployeesByBusinessUnitAndRoleAndDepartmentAsync",
    viewReferenceDocument: [
      "Document/attachments",
      "Document/attachments/download",
    ],
    deleteReferenceDocument: "Document/Delete",
    deleteUser: "Transaction/DeleteApprovalDataRow",
    addUser: "Transaction/AddApprovalDataRow",
  },
  documentTypes: {
    getEmployeesByRoleAndDepartment: "GetEmployeesByRoleAndDepartment",
    submit: "DocumentTypeSubmit",
    getDynamicHeadersPreviewPdf: "GetDynamicHeadersPreviewPdf",
    getFormJsonForWorkflow: "Master/GetFormJsonForWorkflow",
    getDynamicHeaderMasters: "Master/GetDynamicHeaderMasters",
    getCoverPageTemplateNames: "Master/GetTemplateNames?type=CoverPage",
    getSubsequentPageTemplateNames:
      "Master/GetTemplateNames?type=SubsequentPage",
    getNumberingFormatTypeMaster: "Master/GetNumberingFormatTypeMaster",
    getTemplateMaster: "MasterList/GetTemplateMaster",
    getDmsListCommon: "MasterList/GetDmsListCommon",
    finalPreview: "GetDynamicHeadersPreviewPdf",
    deleteApprovalRow: "DeleteApprovalDataRow",
  },
  leftNavigation: {
    masters: "GetTemplateMaster",
    transaction: "GetDmsListCommon",
    reports: "GetUsersReportsGenerated",
  },
  masterMenu: {
    documentType: "GetDmsListCommon",
    template: "GetTemplateMaster",
  },

  print: {
    GetPrintRequestList: "GetPrintRequestList",
    GetAllPrintRequestDocumentList: "GetAllPrintRequestDocumentList",
  },
} as const;
