export class CostServiceItemModel {
    ID: number;
    serviceKhmer: string;
    serviceEnglish: string;
    price: number;
    remark: string;
    createdDate: Date;
    isActive: boolean = true;
}
