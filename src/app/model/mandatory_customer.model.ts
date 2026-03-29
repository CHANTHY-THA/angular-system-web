export class MandatoryCustomerModel {
    ID: number;
    customerID: number;
    name: string;
    module: string;
    description: string;
    requiredItem: boolean = false;
    isActive: boolean = true;
    createDate: Date;
    editing: boolean = false;
}