import { PreData } from './pre.data';
import { GroupBorderModel } from './group-border.model';

export class GroupBorderTypeModel {
   ID:number;
   predataID:number;
   predata:PreData
   groupBorder:GroupBorderModel
   createDate:Date;
   isActive:number
}