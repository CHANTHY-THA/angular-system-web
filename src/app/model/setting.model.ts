export class SettingModel {
    ID: number
    userID: number
    pageID: number
    isViewExpense: boolean = false
    sidebar_image: boolean = false
    sidebar_mini: boolean = true
    isActive: number
    createdDate: Date
    background_color: String = "white";
    background_image: String;
    color: String = "rose";
}