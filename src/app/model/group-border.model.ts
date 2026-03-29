import { GroupBorderTypeModel } from "./group-border-type.model";

export class GroupBorderModel {
    ID: number;
    name: string;
    isActive: boolean = false;
    created: Date;
    borderType: GroupBorderTypeModel[] = [];
}