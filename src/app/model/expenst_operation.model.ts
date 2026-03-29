import { BookingModel } from "./booking.model"
import { Pre_expenseModel } from "./expenst_list.model"
import { PreData } from "./pre.data"
import { ServiceOperationModel } from "./service_operation.model"
import { UserModel } from "./user.model"

export class ExpenseOperationModulRequest {
    ID: number
    sopID: number
    bookingID: number
    booking: BookingModel
    CKSNFile: string
    EXFile: string
    memo: string
    consignee: string
    isActive: number
    expenseStatusID: number
    expenseStatus?: PreData
    operationID: number
    ckoperationID: number
    operation?: UserModel
    ckoperation?: UserModel
    expensetemplate?: ServiceOperationModel[] = []
    sop?: Pre_expenseModel
    createdDate: Date;
    submitDate: Date;
    clearanceDate: Date;
    modify_date: Date
    approve_date: Date
    complete_date: Date
    officeID: number
    editing: boolean = false
    feedback: string
    lastmodify_by: string
    savetemplate: string
    istemplate: boolean
    isEdit: boolean = false
    isOtherExpense: boolean = false
    numOfReject: number
    approveID: number
    approveby?: UserModel
    numOfExist: number
    amount: number
    containerSize: string;
    isCustomer: boolean = false
    isShipper: boolean = false
    isClearance: boolean = false
    isCommodity: boolean = false
    isSpecialtemp: boolean = false
    isSaveZeronum: boolean = false
    isDownload: boolean = false
}