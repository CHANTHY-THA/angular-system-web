import { CoaModel } from "./coa.model"

export class Pre_expenseModel {
    ID: number
    coaID: number
    Coa_code: String
    Kh_name: String
    En_name: String
    Cost: number
    Type: String
    Description: String
    isActive: number
    coa?: CoaModel 
    coacode: String
    createdDate: String
    editing:boolean = false
}