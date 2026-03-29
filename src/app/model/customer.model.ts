import { CustomerType } from './customer.type';
import { MandatoryCustomerModel } from './mandatory_customer.model';
import { UserModel } from './user.model';
export class CustomerModel {
    ID: number
    name: string
    nameKH: String = 'N/A'
    contactName: String = 'N/A'
    contactPhone: String = ''
    isCustomer: boolean = true
    VATNo: string = 'N/A'
    VATNo2: string
    telephone1: string = ''
    telephone2: string = ''
    email1: string = ''
    email2: string = ''
    city: String = ''
    countryCode: String = ''
    country: String = ''
    address1: String = ''
    address2: String = ''
    province: string = ''
    district: string = ''
    commune: string = ''
    village: string = ''
    streetNo: string = ''
    homeNo: string = ''
    createDate: string
    isActive: number
    customerType: CustomerType[] = []
    modifyDate: Date
    modifyBy: String
    duration: number = 0;
    mandatoryData?: MandatoryCustomerModel[] = [];
}
