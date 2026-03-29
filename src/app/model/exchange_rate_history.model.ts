import { ExchangeRateModel } from "./exchange_rate.model"
import { UserModel } from "./user.model"

export class ExchangeRateHistoryModel {
    ID: number
    exchangeID: number
    amount: number
    description: String
    isActive: boolean = true
    createdDate: Date
    editing: boolean = false
    modify_by: String
    modify_date: Date
    exchangeRate?: ExchangeRateModel
}