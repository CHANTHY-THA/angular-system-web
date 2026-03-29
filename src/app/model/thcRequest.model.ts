import { BookingModel } from "./booking.model"
import { FileUploadModel } from "./file_upload.model"
import { PreData } from "./pre.data"
import { ThcRequestCarrierModel } from "./thcRequestCarrier.model"
import { UserModel } from "./user.model"

export class ThcRequestModuleRequest {
    ID: number
    bookingID: number
    booking: BookingModel
    CKSNFile: string
    isActive: number
    thcStatusID: number
    thcStatus: PreData
    operationID: number
    user?: UserModel
    title: string = "Payment Request Form";
    createdDate: Date;
    datRequest: Date;
    editing: boolean = false
    lastmodify_by: string
    modifyDate: Date
    isEdit: boolean = false
    approveID: number
    approveby?: UserModel
    approveDate: Date
    completeDate: Date
    totalamount: number
    remark: string
    memo: string
    thcRequestcontainer?: ThcRequestCarrierModel[] = []
    thcRequestcarrier?: ThcRequestCarrierModel[] = []
    conNumber: string
    numOfExist: number
    serviceID: string
    fileUpload?: FileUploadModel[];
    isLinkPaymentVoucher: boolean = false;
}