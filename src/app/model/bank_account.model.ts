export class BankAccountModel {
    ID: number
    beneficiary_name: String
    acc_number: String
    swift_code: String
    bank_name: String
    bank_address: String
    isActive: number = 1
    createdDate: Date
}