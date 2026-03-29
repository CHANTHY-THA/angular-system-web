export class CoaModel {
    ID: number
    Coa_code: string
    Coa_name: string
    Coa_name_import_pro: string
    Description: string
    Type: string
    isActive: boolean = true;
    createDate: Date
    editing:boolean = false
}