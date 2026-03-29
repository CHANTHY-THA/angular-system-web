import { ContainerModel } from "./container.model";
import { CostServiceModel } from "./cost_service.model";
import { PreData } from "./pre.data";
import { UserModel } from "./user.model";

export class ContainerCostModel {
    ID: number;
    userID: number;
    paidByID: number;
    containerID: number;
    statusID: number;
    totalAmount: number;
    paidDate: Date;
    CKSNFile: string;
    modifyBy: string;
    modifyDate: Date;
    createdDate: Date;
    isActive: boolean = true;
    costServices?: CostServiceModel[] = [];
    status?: PreData;
    user?: UserModel;
    paidBy?: UserModel;
    container?: ContainerModel;
    remark: string;
}
