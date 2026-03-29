import { PreData } from "./pre.data";

export class BusinessPartnerModel {
    ID: number
    businessTypeID: number;
    name: string;
    company: string;
    telephone: string;
    position: string;
    email: string;
    handPhone: string;
    fax: string;
    address: string;
    website: string;
    description: string;
    isActive: number = 1;
    created: Date;
    status: number;
    nationalIDCard: number;
    bankNumber: number;
    bankName: string;
    userServiceID: string;
    groupName: string;
    groupChatID: string;
    businessType?: PreData
}