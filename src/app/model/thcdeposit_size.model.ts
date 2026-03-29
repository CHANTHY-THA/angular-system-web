import { PreData } from "./pre.data"

export class ThcPreDataDepositSizeModule{
    ID:number
    carrDepoID: number
    conSizeID: number
    amount: number
    createDate:Date
    isActive:number = 1
    editing: boolean = false
    containerSize?: PreData
}