export class FleetOrderModel {
    id: number
    order_id: string
    chat_id: number
    message_id: number
    user_id: number
    username: string
    status: string
    created_at: Date
    isActive: number = 1
}