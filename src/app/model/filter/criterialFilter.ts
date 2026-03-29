export class CriterialFilter {
    CKSNFile: String
    invoiceNumber: String
    fromDate: any
    toDate: any
    newDate: any
    pageIndex: number
    userID: number
    groupID: number
    departmentID: number
    operationID: number
    officeID: number
    pageSize: number
    isDepartment: any = false
    isViewAll: any = false
    isRequestReject: boolean = false;
    bookingStatusID: Number
    expenseStatusID: Number
    containerStatusID: number
    thcrequestStatusID: number
    billingStatusID: number
    driver: any
    selectionDate: any
    criterial: string
    customerID: number
    statusID: number
    portalStatusID: number
    groupBorderID: number
    selectedStatuses: number[] = [];
    selectedPortIDs: number[] = [];
    departmentList: number[] = [];
    bizPartnerID: number;
    brokerID: number;
    voucherTypeID: number;
}