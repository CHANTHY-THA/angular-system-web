import { BankAccountModel } from "./bank_account.model"
import { BookingModel } from "./booking.model"
import { CustomerModel } from "./customer.model"
import { PreData } from "./pre.data"
import { RateServiceModel } from "./rate_service.model"
import { SubBookingModel } from "./sub_booking.model"
import { UserModel } from "./user.model"

export class BillingModuleRequest {
    ID: number
    customerID: number
    bookingID: number
    booking?: BookingModel
    CKSNFile: String
    invoiceNumber: string
    isActive: number
    billingStatusID: number
    billingStatus?: PreData
    billingTypeID: number
    billingType?: PreData
    operationID: number
    bkUserID: number
    operation?: UserModel
    bkUser?: UserModel
    rateService?: RateServiceModel[] = []
    invoice_date: Date;
    createdDate: Date;
    submitDate: Date;
    remark: string
    lastmodify_by: String
    modify_date: Date
    isEdit: boolean = false
    approveID: number
    approveby?: UserModel
    approve_date: Date
    completeID: number
    completeby?: UserModel
    complete_date: Date
    totalAmount: number = 0;
    grandTotal: number = 0;
    isLogo: boolean = true;
    isHeader: boolean = false;
    deposit: number = 0
    vat: number = 10
    exchangeRate: number = 0
    quotNo: number = 0
    billing_date: Date
    due_date: Date
    jobNumber: String
    incNumber: String
    isDownload: boolean = false
    numOfReject: number
    container: String = "N/A";
    containerSize: String = "N/A";
    customerName: String = "N/A";
    attention: String = "N/A";
    telephone: string;
    email: string = "N/A";
    vatNo: String
    exchangeRate_remark: number = 0;
    total_remark: number = 0;
    balance_remark: number = 0;
    tax_paid_remark: number = 0;
    isRemark: boolean = false;
    bankAccountID: number;
    isBankAccount: boolean = false;
    bankAccount?: BankAccountModel;
    remarkType: String;
    isFooter: boolean = false;
    reference: String
    billingTo?: CustomerModel
    isConsignee: boolean = false;
    completedNumber: number;
    title: String;
    isNotDeclaration: boolean = false;
    isStamp: boolean = false;
    isServiceContainer: boolean = false;
    subBooking?: SubBookingModel[] = [];
    memo: String;
    clearance_date: Date;
    delivery_date: Date;
    isDeliveryPlace: boolean = false;
    isInvoiceBilling: boolean = false;
    formatTypeID: number;
    formatType?: PreData;
    isRequestReject: boolean = false;
}