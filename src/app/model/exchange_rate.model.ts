import { ExchangeRateHistoryModel } from "./exchange_rate_history.model"
import { UserModel } from "./user.model"

export class ExchangeRateModel {
    ID: number
    amount: number
    description: String
    isActive: boolean = true
    createdDate: Date
    editing: boolean = false
    modify_by: String
    modify_date: Date
    history?: ExchangeRateHistoryModel[] = []
}